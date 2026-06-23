'use client';

import {
  Download,
  Users,
  GitCommit,
  CheckSquare,
  Award,
  TrendingUp
} from 'lucide-react';

interface Student {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface GitStat {
  user_id: string;
  commits_count: number;
  prs_count: number;
}

interface Task {
  assigned_to: string | null;
  status: string;
}

interface Evaluation {
  student_id: string;
  technical_skills: number;
  communication: number;
  teamwork: number;
  problem_solving: number;
  task_completion: number;
}

interface ReportsPanelProps {
  students: Student[];
  gitStats: GitStat[];
  tasks: Task[];
  evaluations: Evaluation[];
}

export default function ReportsPanel({ students, gitStats, tasks, evaluations }: ReportsPanelProps) {
  // Aggregate details for each student
  const studentMetrics = students.map((student) => {
    const git = gitStats.find((g) => g.user_id === student.id);
    const studentTasks = tasks.filter((t) => t.assigned_to === student.id);
    const completedTasks = studentTasks.filter((t) => t.status === 'completed').length;

    const studentEvals = evaluations.filter((ev) => ev.student_id === student.id);
    let avgScore = 0;
    if (studentEvals.length > 0) {
      const sum = studentEvals.reduce((acc, ev) => {
        return acc + ev.technical_skills + ev.communication + ev.teamwork + ev.problem_solving + ev.task_completion;
      }, 0);
      avgScore = Math.round((sum / (studentEvals.length * 5)) * 10) / 10;
    }

    return {
      id: student.id,
      name: student.name,
      email: student.email,
      role: student.role,
      commits: git?.commits_count || 0,
      prs: git?.prs_count || 0,
      completedTasks,
      totalTasks: studentTasks.length,
      avgScore: avgScore || null,
    };
  });

  // Calculate platform averages
  const totalCommits = gitStats.reduce((acc, g) => acc + g.commits_count, 0);
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  
  const allEvalsSum = evaluations.reduce((acc, ev) => {
    return acc + ev.technical_skills + ev.communication + ev.teamwork + ev.problem_solving + ev.task_completion;
  }, 0);
  const avgEvalScore = evaluations.length > 0
    ? Math.round((allEvalsSum / (evaluations.length * 5)) * 10) / 10
    : 0;

  // Handle Export CSV
  const handleExportCSV = () => {
    const headers = ['Name', 'Email', 'Role', 'GitHub Commits', 'GitHub PRs', 'Completed Tasks', 'Total Tasks', 'Avg Evaluation Score'];
    const rows = studentMetrics.map((sm) => [
      sm.name,
      sm.email,
      sm.role,
      sm.commits,
      sm.prs,
      sm.completedTasks,
      sm.totalTasks,
      sm.avgScore || 'No evaluations',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `dream_more_interns_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      {/* Metrics Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Total Commits */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl">
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl w-fit mb-4">
            <GitCommit className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Aggregate Commits</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{totalCommits}</h3>
        </div>

        {/* Task Completion Rate */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl w-fit mb-4">
            <CheckSquare className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Tasks Completion Rate</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">
            {totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%
          </h3>
        </div>

        {/* Avg Eval Score */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl">
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl w-fit mb-4">
            <Award className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Avg Evaluation Curve</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{avgEvalScore}/5</h3>
        </div>

        {/* Total Interns */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl w-fit mb-4">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Cohort</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{students.length}</h3>
        </div>
      </div>

      {/* detailed metrics table */}
      <div className="bg-[#121222] border border-white/5 rounded-2xl overflow-hidden">
        {/* Table header with action button */}
        <div className="p-5 border-b border-white/5 flex items-center justify-between gap-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            Intern Performance Roster
          </h3>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#1b1b36] hover:bg-[#232347] border border-white/10 text-white text-xs font-semibold rounded-xl transition duration-150 cursor-pointer"
          >
            <Download className="w-4 h-4 text-gray-400" />
            Export CSV Report
          </button>
        </div>

        {studentMetrics.length === 0 ? (
          <div className="text-center py-12 text-xs text-gray-500 font-medium">
            No student metrics aggregated yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[10px] text-gray-500 font-bold uppercase tracking-wider bg-white/[0.01]">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">GitHub Commits</th>
                  <th className="px-6 py-4">Tasks Completed</th>
                  <th className="px-6 py-4 text-right">Avg Eval Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-gray-300 font-semibold">
                {studentMetrics.map((sm) => (
                  <tr key={sm.id} className="hover:bg-white/[0.01] transition duration-150">
                    <td className="px-6 py-4">
                      <div>
                        <span className="text-white block font-bold">{sm.name}</span>
                        <span className="text-[10px] text-gray-500 block font-medium mt-0.5">{sm.email}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${
                        sm.role === 'team_leader'
                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                          : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                      }`}>
                        {sm.role.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span className="text-white font-black">{sm.commits} commits</span>
                      <span className="text-[10px] text-gray-500 block mt-0.5 font-semibold">{sm.prs} pull requests</span>
                    </td>

                    <td className="px-6 py-4 max-w-[160px]">
                      <div className="flex items-center gap-3">
                        <span className="text-white font-black shrink-0">
                          {sm.completedTasks}/{sm.totalTasks}
                        </span>
                        {sm.totalTasks > 0 && (
                          <div className="w-full bg-[#0d0d1a] h-1.5 rounded-full overflow-hidden border border-white/5">
                            <div
                              className="bg-indigo-500 h-full rounded-full"
                              style={{ width: `${Math.round((sm.completedTasks / sm.totalTasks) * 100)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-right">
                      {sm.avgScore ? (
                        <span className="px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-extrabold rounded-lg">
                          {sm.avgScore} / 5
                        </span>
                      ) : (
                        <span className="text-gray-600 italic">Unrated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
