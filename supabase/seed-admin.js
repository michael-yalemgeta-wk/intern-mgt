const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = 'https://eztqmtldgoxcxawtqaoe.supabase.co';
const SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV6dHFtdGxkZ294Y3hhd3RxYW9lIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MjIwMDQyNywiZXhwIjoyMDk3Nzc2NDI3fQ.tx-o5o7KBj8EYEHz3ukcQby1xFm7ySPSGDzIJWaFlyM';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function seedAdmin() {
  const adminEmail = 'admin@dreammore.com';
  const adminPassword = 'AdminPass123!';
  const adminName = 'Platform Admin';

  console.log(`Seeding admin user: ${adminEmail}...`);

  // Check if admin profile already exists
  const { data: existingProfile, error: profileCheckErr } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', adminEmail)
    .maybeSingle();

  if (profileCheckErr) {
    console.error('Error checking existing profile:', profileCheckErr.message);
    process.exit(1);
  }

  if (existingProfile) {
    console.log('Admin user already exists in profiles table. Skipping user creation.');
    process.exit(0);
  }

  // Create user in auth.users
  const { data: userData, error: userError } = await supabase.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: { name: adminName }
  });

  if (userError) {
    console.error('Error creating admin auth user:', userError.message);
    process.exit(1);
  }

  const userId = userData.user.id;
  console.log(`Auth user created successfully! ID: ${userId}`);

  // Create user in profiles table
  const { error: profileError } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      name: adminName,
      email: adminEmail,
      role: 'admin',
      first_login: false // Admin doesn't need to change password on first login
    });

  if (profileError) {
    console.error('Error creating admin profile:', profileError.message);
    // Cleanup auth user if profile insertion failed
    await supabase.auth.admin.deleteUser(userId);
    process.exit(1);
  }

  console.log(`Admin profile created successfully!`);
  console.log(`\n========================================`);
  console.log(`ADMIN CREDENTIALS:`);
  console.log(`Email: ${adminEmail}`);
  console.log(`Password: ${adminPassword}`);
  console.log(`========================================\n`);
}

seedAdmin();
