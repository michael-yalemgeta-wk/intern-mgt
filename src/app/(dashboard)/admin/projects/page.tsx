import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ProjectsManager from './ProjectsManager';
import { FolderGit2 } from 'lucide-react';

export const metadata = {
  title: 'Project Management - DreamMore LMS',
};

export default async function AdminProjectsPage() {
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

  // Fetch projects, students, and memberships in parallel
  const [projectsRes, studentsRes, membersRes] = await Promise.all([
    supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .order('name', { ascending: true }),
    supabase
      .from('project_members')
      .select('*')
  ]);

  const projects = projectsRes.data;
  const students = studentsRes.data;
  const projectMembers = membersRes.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <FolderGit2 className="w-6 h-6 text-blue-400" />
          Project Management
        </h1>
        <p className="text-xs text-gray-400 mt-1">Add new projects, design technical requirements, and assign developer teams.</p>
      </div>

      {/* Interactive Projects Manager */}
      <ProjectsManager
        projects={projects || []}
        students={students || []}
        memberships={projectMembers || []}
      />
    </div>
  );
}
