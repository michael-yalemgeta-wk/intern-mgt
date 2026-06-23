import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import GroupsManager from './GroupsManager';
import { Users } from 'lucide-react';

export const metadata = {
  title: 'Group Management - DreamMore LMS',
};

export default async function AdminGroupsPage() {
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

  // Fetch groups, students, and memberships in parallel
  const [groupsRes, studentsRes, membershipsRes] = await Promise.all([
    supabase
      .from('groups')
      .select('*, profiles(name, email)')
      .order('name', { ascending: true }),
    supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .order('name', { ascending: true }),
    supabase
      .from('group_members')
      .select('*')
  ]);

  const groups = groupsRes.data;
  const students = studentsRes.data;
  const memberships = membershipsRes.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-purple-400" />
          Team Assignments
        </h1>
        <p className="text-xs text-gray-400 mt-1">Create groups, designate team leaders, and assemble team rosters.</p>
      </div>

      {/* Interactive Manager */}
      <GroupsManager
        groups={groups || []}
        students={students || []}
        memberships={memberships || []}
      />
    </div>
  );
}
