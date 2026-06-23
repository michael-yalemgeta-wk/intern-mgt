import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import LoginForm from './LoginForm';

export const metadata = {
  title: 'Login - DreamMore LMS',
  description: 'Log in to the DreamMore Internship Management Platform.',
};

export default async function LoginPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (user) {
    // Fetch profile to see where to redirect
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, first_login')
      .eq('id', user.id)
      .single();

    if (profile) {
      if (profile.first_login) {
        redirect('/change-password');
      } else if (profile.role === 'admin') {
        redirect('/admin');
      } else {
        redirect('/');
      }
    }
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-radial from-[#1e1e38] to-[#0a0a14] overflow-hidden p-4">
      {/* Background Decorative Blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-600/10 blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-600/10 blur-[120px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#16162a]/60 backdrop-blur-xl border border-white/5 p-8 rounded-2xl shadow-2xl z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-3 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-xl shadow-lg shadow-indigo-500/20 mb-4">
            <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">DreamMore</h1>
          <p className="text-gray-400 mt-1 text-sm font-medium">Internship Management Platform</p>
        </div>

        <LoginForm />
      </div>
    </div>
  );
}
