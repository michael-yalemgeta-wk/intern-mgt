import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import StudentsRoster from './StudentsRoster';
import { Users } from 'lucide-react';

export const metadata = {
  title: 'Intern Management - DreamMore LMS',
};

export default async function AdminStudentsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get current user profile to assert admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    redirect('/');
  }

  // Fetch all students (role = 'student' or 'team_leader')
  const { data: students } = await supabase
    .from('profiles')
    .select('*')
    .neq('role', 'admin')
    .order('name', { ascending: true });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-400" />
          Intern Roster
        </h1>
        <p className="text-xs text-gray-400 mt-1">Manage student accounts, allocate roles, and oversee credentials.</p>
      </div>

      {/* Interactive Roster */}
      <StudentsRoster students={students || []} />
    </div>
  );
}
