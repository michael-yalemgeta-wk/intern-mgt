import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import ReportsPanel from './ReportsPanel';
import { BarChart3 } from 'lucide-react';

export const metadata = {
  title: 'Reports & Analytics - DreamMore LMS',
};

export default async function AdminReportsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Assert admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    redirect('/');
  }

  // Fetch all students
  const { data: students } = await supabase
    .from('profiles')
    .select('*')
    .neq('role', 'admin')
    .order('name', { ascending: true });

  // Fetch git contributions
  const { data: gitStats } = await supabase
    .from('git_contributions')
    .select('*');

  // Fetch all tasks
  const { data: tasks } = await supabase
    .from('tasks')
    .select('assigned_to, status');

  // Fetch evaluations
  const { data: evaluations } = await supabase
    .from('weekly_evaluations')
    .select('student_id, technical_skills, communication, teamwork, problem_solving, task_completion');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-indigo-400" />
          Reports & Analytics
        </h1>
        <p className="text-xs text-gray-400 mt-1">Review statistical highlights, average performance curves, and download raw platform data.</p>
      </div>

      {/* Analytics Reports Panel */}
      <ReportsPanel
        students={students || []}
        gitStats={gitStats || []}
        tasks={tasks || []}
        evaluations={evaluations || []}
      />
    </div>
  );
}
