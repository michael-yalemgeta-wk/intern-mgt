import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ChangePasswordForm from './ChangePasswordForm';

export const metadata = {
  title: 'Change Password - DreamMore LMS',
  description: 'First login password change required.',
};

export default async function ChangePasswordPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Fetch profile to see if change password is actually required
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, first_login')
    .eq('id', user.id)
    .single();

  if (!profile) {
    redirect('/login');
  }

  if (!profile.first_login) {
    // If not first login, redirect to dashboard
    if (profile.role === 'admin') {
      redirect('/admin');
    } else {
      redirect('/');
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-radial from-[#1e1e38] to-[#0a0a14] overflow-hidden p-4">
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/10 blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#16162a]/60 backdrop-blur-xl border border-white/5 p-8 rounded-2xl shadow-2xl z-10 animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl shadow-lg mb-4 text-amber-400">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Change Password</h1>
          <p className="text-gray-400 mt-2 text-sm">
            This is your first login. For security reasons, you must update your temporary password before accessing the dashboard.
          </p>
        </div>

        <ChangePasswordForm />
      </div>
    </div>
  );
}
