import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ProfileForm from './ProfileForm';
import { User } from 'lucide-react';

export const metadata = {
  title: 'My Profile - DreamMore LMS',
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Fetch student profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // Fetch student git contributions status
  const { data: gitStats } = await supabase
    .from('git_contributions')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <User className="w-6 h-6 text-blue-400" />
          My Profile
        </h1>
        <p className="text-xs text-gray-400 mt-1">Manage your contact details, academic info, technical skills, and GitHub account.</p>
      </div>

      <ProfileForm profile={profile} gitStats={gitStats} />
    </div>
  );
}
