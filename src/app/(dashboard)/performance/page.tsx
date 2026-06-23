import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Trophy, Award, Calendar, ClipboardList, TrendingUp, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Performance & Leaderboard - DreamMore LMS',
};

export default async function PerformancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // 1. Fetch Student evaluations
  const { data: evaluations } = await supabase
    .from('weekly_evaluations')
    .select('*, profiles!weekly_evaluations_evaluator_id_fkey(name)')
    .eq('student_id', user.id)
    .order('created_at', { ascending: false });

  // Compute average metrics from evaluations
  let technicalAverage = 0;
  let communicationAverage = 0;
  let teamworkAverage = 0;
  let problemSolvingAverage = 0;
  let taskCompletionAverage = 0;
  let overallScore = 0;

  if (evaluations && evaluations.length > 0) {
    const len = evaluations.length;
    technicalAverage = Math.round((evaluations.reduce((acc, ev) => acc + ev.technical_skills, 0) / len) * 10) / 10;
    communicationAverage = Math.round((evaluations.reduce((acc, ev) => acc + ev.communication, 0) / len) * 10) / 10;
    teamworkAverage = Math.round((evaluations.reduce((acc, ev) => acc + ev.teamwork, 0) / len) * 10) / 10;
    problemSolvingAverage = Math.round((evaluations.reduce((acc, ev) => acc + ev.problem_solving, 0) / len) * 10) / 10;
    taskCompletionAverage = Math.round((evaluations.reduce((acc, ev) => acc + ev.task_completion, 0) / len) * 10) / 10;
    
    // Weighted overall score: out of 100
    // Each skill is out of 5, so sum of averages is out of 25. Multiply by 4 to get percentage score.
    const sum = (technicalAverage + communicationAverage + teamworkAverage + problemSolvingAverage + taskCompletionAverage) / 5;
    overallScore = Math.round(sum * 20); // out of 100
  }

  // 2. Fetch Standup attendance data to calculate attendance percentage
  const { data: standups } = await supabase
    .from('daily_standups')
    .select('status')
    .eq('student_id', user.id);

  const totalStandupDays = standups?.length || 0;
  const presentDays = standups?.filter(s => s.status === 'present').length || 0;
  const attendanceRate = totalStandupDays > 0 ? Math.round((presentDays / totalStandupDays) * 100) : 0;

  // 3. Fetch Leaderboard (All students ranked by commit count & completed tasks)
  // Let's load git contributions joined with student names
  const { data: rawLeaderboard } = await supabase
    .from('git_contributions')
    .select('commits_count, prs_count, user_id, profiles(name, email)')
    .order('commits_count', { ascending: false });

  // Map leaderboard to include task counts
  const leaderboard = await Promise.all(
    (rawLeaderboard || []).map(async (item) => {
      const { count } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('assigned_to', item.user_id)
        .eq('status', 'completed');

      const prof = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;

      return {
        name: prof?.name || 'Unknown',
        email: prof?.email || 'N/A',
        commits: item.commits_count,
        prs: item.prs_count,
        completedTasks: count || 0,
      };
    })
  );

  // Sort leaderboard by commits first, then completed tasks
  const sortedLeaderboard = leaderboard.sort((a, b) => {
    if (b.commits !== a.commits) {
      return b.commits - a.commits;
    }
    return b.completedTasks - a.completedTasks;
  });

  const getRankBadge = (index: number) => {
    switch (index) {
      case 0:
        return '🥇 Gold Medal';
      case 1:
        return '🥈 Silver Medal';
      case 2:
        return '🥉 Bronze Medal';
      default:
        return `#${index + 1}`;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Trophy className="w-6 h-6 text-yellow-500" />
          Performance & Leaderboard
        </h1>
        <p className="text-xs text-gray-400 mt-1">Track your internship grades, check-in attendance, and standings.</p>
      </div>

      {/* Overview Cards & Skill Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Overall Rating Box */}
        <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Performance Index</span>
            <div className="flex items-baseline gap-2 mt-2">
              <h2 className="text-3xl font-black text-white">{overallScore}</h2>
              <span className="text-xs text-gray-400 font-semibold">/100 points</span>
            </div>
            <p className="text-xs text-gray-400 mt-2 leading-relaxed font-semibold">
              Computed based on technical reviews, communication, teamwork, and task delivery.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-white/5 space-y-4">
            <div>
              <div className="flex justify-between text-[10px] text-gray-400 font-bold mb-1.5">
                <span className="flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  Daily Attendance
                </span>
                <span>{attendanceRate}% ({presentDays}/{totalStandupDays} days)</span>
              </div>
              <div className="w-full h-1.5 bg-[#0f0f1b] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full"
                  style={{ width: `${attendanceRate}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Skill Rating Breakdown */}
        <div className="lg:col-span-2 bg-[#121222] border border-white/5 p-6 rounded-2xl">
          <h3 className="text-sm font-bold text-white pb-3 border-b border-white/5 mb-5 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-indigo-400" />
            Evaluation Criteria
          </h3>

          {evaluations && evaluations.length === 0 ? (
            <div className="text-center py-12 text-xs text-gray-500 font-medium">
              No weekly evaluations logged yet by admin.
            </div>
          ) : (
            <div className="space-y-4">
              {/* Technical skills bar */}
              <div>
                <div className="flex justify-between text-xs text-gray-300 font-semibold mb-1">
                  <span>Technical Capability</span>
                  <span className="text-white font-bold">{technicalAverage} / 5</span>
                </div>
                <div className="w-full h-2 bg-[#0f0f1b] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                    style={{ width: `${(technicalAverage / 5) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Task completion bar */}
              <div>
                <div className="flex justify-between text-xs text-gray-300 font-semibold mb-1">
                  <span>Task Completion</span>
                  <span className="text-white font-bold">{taskCompletionAverage} / 5</span>
                </div>
                <div className="w-full h-2 bg-[#0f0f1b] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                    style={{ width: `${(taskCompletionAverage / 5) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Problem solving bar */}
              <div>
                <div className="flex justify-between text-xs text-gray-300 font-semibold mb-1">
                  <span>Problem Solving</span>
                  <span className="text-white font-bold">{problemSolvingAverage} / 5</span>
                </div>
                <div className="w-full h-2 bg-[#0f0f1b] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                    style={{ width: `${(problemSolvingAverage / 5) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Communication bar */}
              <div>
                <div className="flex justify-between text-xs text-gray-300 font-semibold mb-1">
                  <span>Communication</span>
                  <span className="text-white font-bold">{communicationAverage} / 5</span>
                </div>
                <div className="w-full h-2 bg-[#0f0f1b] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                    style={{ width: `${(communicationAverage / 5) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Teamwork bar */}
              <div>
                <div className="flex justify-between text-xs text-gray-300 font-semibold mb-1">
                  <span>Team Collaboration</span>
                  <span className="text-white font-bold">{teamworkAverage} / 5</span>
                </div>
                <div className="w-full h-2 bg-[#0f0f1b] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full"
                    style={{ width: `${(teamworkAverage / 5) * 100}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Evaluation Feed & Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Evaluations History List (2/3 width) */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-gray-400" />
            Evaluation Reports
          </h3>

          {evaluations && evaluations.length === 0 ? (
            <div className="bg-[#121222] border border-white/5 p-8 text-center rounded-2xl text-xs text-gray-500 font-medium">
              No weekly evaluations issued yet.
            </div>
          ) : (
            <div className="space-y-4">
              {evaluations?.map((ev) => {
                const totalPoints = ev.technical_skills + ev.communication + ev.teamwork + ev.problem_solving + ev.task_completion;
                const percent = Math.round((totalPoints / 25) * 100);
                return (
                  <div key={ev.id} className="bg-[#121222] border border-white/5 p-5 rounded-2xl space-y-4 hover:border-white/10 transition duration-150">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                      <div>
                        <span className="text-xs font-bold text-white block">Weekly Grade Report</span>
                        <span className="text-[10px] text-gray-500 flex items-center gap-1 mt-1 font-semibold">
                          <Calendar className="w-3.5 h-3.5" />
                          Evaluated on: {new Date(ev.created_at).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                          {percent}% Score
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center bg-[#0d0d1a]/50 p-3 rounded-xl border border-white/5">
                      <div>
                        <span className="text-[9px] text-gray-500 font-bold block">Tech</span>
                        <span className="text-xs font-extrabold text-white block mt-0.5">{ev.technical_skills}/5</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-500 font-bold block">Tasks</span>
                        <span className="text-xs font-extrabold text-white block mt-0.5">{ev.task_completion}/5</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-500 font-bold block">Problem</span>
                        <span className="text-xs font-extrabold text-white block mt-0.5">{ev.problem_solving}/5</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-500 font-bold block">Comm</span>
                        <span className="text-xs font-extrabold text-white block mt-0.5">{ev.communication}/5</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-500 font-bold block">Team</span>
                        <span className="text-xs font-extrabold text-white block mt-0.5">{ev.teamwork}/5</span>
                      </div>
                    </div>

                    {ev.comments && (
                      <div className="space-y-1.5">
                        <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Evaluator Comments</span>
                        <p className="text-xs text-gray-300 leading-relaxed bg-[#0d0d1a]/30 p-3.5 border border-white/5 rounded-xl font-semibold">
                          &ldquo;{ev.comments}&rdquo;
                        </p>
                      </div>
                    )}

                    <div className="text-[10px] text-gray-500 font-medium text-right pt-1">
                      Evaluator: {ev.profiles?.name || 'Administrator'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Full Leaderboard List (1/3 width) */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Award className="w-4 h-4 text-yellow-500" />
            Intern Standings
          </h3>

          <div className="bg-[#121222] border border-white/5 rounded-2xl p-5 space-y-4">
            {sortedLeaderboard.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500 font-medium">
                No rankings available yet.
              </div>
            ) : (
              <div className="space-y-4 divide-y divide-white/5">
                {sortedLeaderboard.map((item, index) => (
                  <div key={item.email} className="flex items-center justify-between gap-3 pt-3.5 first:pt-0">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`text-[10px] font-black w-14 shrink-0 truncate ${
                        index === 0 ? 'text-yellow-400 font-extrabold' : index === 1 ? 'text-zinc-400 font-extrabold' : index === 2 ? 'text-amber-500 font-extrabold' : 'text-gray-500'
                      }`}>
                        {getRankBadge(index)}
                      </span>
                      <div className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white text-[10px] shrink-0">
                        {item.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white truncate block">{item.name}</span>
                        <span className="text-[9px] text-gray-500 block truncate mt-0.5">{item.completedTasks} Tasks Done</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end shrink-0 leading-tight">
                      <span className="text-xs font-black text-white">{item.commits}</span>
                      <span className="text-[8px] text-gray-500 font-bold uppercase mt-0.5">Commits</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
