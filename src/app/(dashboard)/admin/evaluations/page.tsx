import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import EvaluationsManager from './EvaluationsManager';
import { ClipboardList } from 'lucide-react';

export const metadata = {
  title: 'Weekly Evaluations - DreamMore LMS',
};

export default async function AdminEvaluationsPage() {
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

  // Fetch students and evaluations in parallel
  const [studentsRes, evaluationsRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('*')
      .neq('role', 'admin')
      .order('name', { ascending: true }),
    supabase
      .from('weekly_evaluations')
      .select('*, profiles!weekly_evaluations_student_id_fkey(name, email), evaluator:profiles!weekly_evaluations_evaluator_id_fkey(name)')
      .order('created_at', { ascending: false })
  ]);

  const students = studentsRes.data;
  const evaluations = evaluationsRes.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-gray-400" />
          Weekly Evaluations
        </h1>
        <p className="text-xs text-gray-400 mt-1">Grade student capabilities across core criteria and provide qualitative coaching remarks.</p>
      </div>

      {/* Interactive Evaluations Manager */}
      <EvaluationsManager
        students={students || []}
        evaluations={evaluations || []}
      />
    </div>
  );
}
