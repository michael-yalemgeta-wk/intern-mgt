import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import TasksKanban from './TasksKanban';
import { CheckSquare } from 'lucide-react';

export const metadata = {
  title: 'My Tasks - DreamMore LMS',
};

export default async function TasksPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Fetch tasks and project memberships in parallel
  const [tasksRes, projectMembersRes] = await Promise.all([
    supabase
      .from('tasks')
      .select('*, projects(name)')
      .eq('assigned_to', user.id)
      .order('deadline', { ascending: true }),
    supabase
      .from('project_members')
      .select('project_id')
      .eq('student_id', user.id)
  ]);

  const tasks = tasksRes.data;
  const projectMembers = projectMembersRes.data;
  const projectIds = projectMembers?.map(pm => pm.project_id) || [];
  
  let projects: { id: string; name: string }[] = [];
  if (projectIds.length > 0) {
    const { data: prjs } = await supabase
      .from('projects')
      .select('id, name')
      .in('id', projectIds);
    projects = prjs || [];
  }

  return (
    <div className="space-y-6 h-full flex flex-col">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <CheckSquare className="w-6 h-6 text-amber-400" />
          My Tasks Kanban
        </h1>
        <p className="text-xs text-gray-400 mt-1">Manage your active tasks, track priorities, and update task progress.</p>
      </div>

      {/* Kanban Board Container */}
      <div className="flex-1 min-h-0">
        <TasksKanban initialTasks={tasks || []} projects={projects} />
      </div>
    </div>
  );
}
