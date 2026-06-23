import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import TasksManager from './TasksManager';
import { CheckSquare } from 'lucide-react';

export const metadata = {
  title: 'Task Management - DreamMore LMS',
};

export default async function AdminTasksPage() {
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

  // Fetch tasks, students, and active projects in parallel
  const [tasksRes, studentsRes, projectsRes] = await Promise.all([
    supabase
      .from('tasks')
      .select('*, projects(name), profiles!tasks_assigned_to_fkey(name, email)')
      .order('deadline', { ascending: true }),
    supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .order('name', { ascending: true }),
    supabase
      .from('projects')
      .select('id, name')
      .eq('status', 'active')
      .order('name', { ascending: true })
  ]);

  const tasks = tasksRes.data;
  const students = studentsRes.data;
  const projects = projectsRes.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <CheckSquare className="w-6 h-6 text-amber-400" />
          Task Management
        </h1>
        <p className="text-xs text-gray-400 mt-1">Assign tasks to students, configure deadlines, and review progress status.</p>
      </div>

      {/* Interactive Manager */}
      <TasksManager
        tasks={tasks || []}
        students={students || []}
        projects={projects || []}
      />
    </div>
  );
}
