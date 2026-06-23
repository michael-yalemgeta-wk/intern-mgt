const SUPABASE_URL = 'https://eztqmtldgoxcxawtqaoe.supabase.co';
const SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6dHFtdGxkZ294Y3hhd3RxYW9lIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjIwMDQyNywiZXhwIjoyMDk3Nzc2NDI3fQ.tx-o5o7KBj8EYEHz3ukcQby1xFm7ySPSGDzIJWaFlyM';

const ADMIN_EMAIL = 'admin@dreammore.com';
const ADMIN_PASSWORD = 'Admin@DreamMore2025';

async function fixAdmin() {
  // Step 1: List all users to find the existing admin
  console.log('Fetching existing users...');
  const listRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users?per_page=50`, {
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
  });

  const listData = await listRes.json();
  const users = listData.users || [];
  const existing = users.find(u => u.email === ADMIN_EMAIL);

  if (!existing) {
    console.error('Could not find user with email:', ADMIN_EMAIL);
    process.exit(1);
  }

  const userId = existing.id;
  console.log(`Found existing auth user: ${userId}`);

  // Step 2: Reset password via admin API
  console.log('Resetting password...');
  const updateRes = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
    },
    body: JSON.stringify({ password: ADMIN_PASSWORD, email_confirm: true }),
  });

  if (!updateRes.ok) {
    const err = await updateRes.text();
    console.error('Password reset failed:', err);
    process.exit(1);
  }
  console.log('Password reset successfully!');

  // Step 3: Upsert profile row as admin
  console.log('Upserting admin profile...');
  const profileRes = await fetch(`${SUPABASE_URL}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Prefer': 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      id: userId,
      name: 'Admin',
      email: ADMIN_EMAIL,
      role: 'admin',
      first_login: false,
    }),
  });

  if (!profileRes.ok) {
    const profileErr = await profileRes.text();
    console.error('Profile upsert failed:', profileErr);
    process.exit(1);
  }

  console.log('\n✅ Admin account is ready!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`  Email    : ${ADMIN_EMAIL}`);
  console.log(`  Password : ${ADMIN_PASSWORD}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\nLogin at: http://localhost:3000/login');
}

fixAdmin().catch(console.error);
