import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  Users,
  Award,
  FolderGit2,
  CheckSquare,
  Clock,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  ClipboardList
} from 'lucide-react';

export const metadata = {
  title: 'Admin Dashboard - DreamMore LMS',
};

export default async function AdminDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get user profile to assert admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    redirect('/');
  }

  // 1. Fetch Aggregated Metrics & Details in Parallel
  const today = new Date().toISOString().split('T')[0];

  const [
    studentsRes,
    groupsRes,
    projectsRes,
    tasksRes,
    todayStandupsRes,
    tasksInReviewRes
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true })
      .eq('role', 'student'),
    supabase
      .from('groups')
      .select('*', { count: 'exact', head: true }),
    supabase
      .from('projects')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active'),
    supabase
      .from('tasks')
      .select('status'),
    supabase
      .from('daily_standups')
      .select('*, profiles(name, email)')
      .gte('check_in_time', `${today}T00:00:00Z`)
      .lte('check_in_time', `${today}T23:59:59Z`)
      .order('check_in_time', { ascending: false }),
    supabase
      .from('tasks')
      .select('*, projects(name), profiles!tasks_assigned_to_fkey(name)')
      .eq('status', 'review')
      .order('deadline', { ascending: true })
      .limit(5)
  ]);

  const studentsCount = studentsRes.count;
  const groupsCount = groupsRes.count;
  const projectsCount = projectsRes.count;

  const tasks = tasksRes.data;
  const totalTasks = tasks?.length || 0;
  const completedTasks = tasks?.filter((t) => t.status === 'completed').length || 0;
  const reviewTasks = tasks?.filter((t) => t.status === 'review').length || 0;

  const todayStandups = todayStandupsRes.data;
  const tasksInReview = tasksInReviewRes.data;

  const formatTime = (isoString: string) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600/10 to-indigo-600/10 border border-blue-500/15 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-white">Administrator Panel</h1>
          <p className="text-xs text-gray-400 mt-1">Review active interns, manage projects, and oversee daily check-ins.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/students"
            className="px-3.5 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-xs font-semibold rounded-xl transition duration-150"
          >
            Create Intern
          </Link>
          <Link
            href="/admin/tasks"
            className="px-3.5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150"
          >
            Assign Task
          </Link>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Total Students */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl w-fit mb-4">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Interns</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{studentsCount || 0}</h3>
        </div>

        {/* Total Groups */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl w-fit mb-4">
            <Award className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Teams</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{groupsCount || 0}</h3>
        </div>

        {/* Active Projects */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl w-fit mb-4">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Projects</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{projectsCount || 0}</h3>
        </div>

        {/* Task completion */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl w-fit mb-4">
            <CheckSquare className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Tasks Complete</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">
            {completedTasks}/{totalTasks}
          </h3>
        </div>
      </div>

      {/* Main Grid: Attendance & Review Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Today's Standups Attendance (2/3 width) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Today&apos;s Standups & Attendance
              </h3>
              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold px-2 py-0.5 rounded">
                Active Registry
              </span>
            </div>

            {todayStandups && todayStandups.length === 0 ? (
              <div className="text-center py-12 text-xs text-gray-500 font-medium">
                No standup entries submitted yet today.
              </div>
            ) : (
              <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                {todayStandups?.map((standup) => (
                  <div key={standup.id} className="p-4 bg-[#16162a]/40 border border-white/5 rounded-xl space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-white/5 pb-2.5">
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white block truncate">{standup.profiles?.name}</span>
                        <span className="text-[9px] text-gray-500 block truncate mt-0.5">{standup.profiles?.email}</span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-emerald-400 font-bold bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10">
                          Checked In {formatTime(standup.check_in_time)}
                        </span>
                        {standup.check_out_time && (
                          <span className="text-[9px] text-gray-400 block mt-1">
                            Checked Out {formatTime(standup.check_out_time)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] leading-relaxed">
                      <div>
                        <span className="text-[9.5px] text-gray-500 font-bold uppercase tracking-wider block mb-0.5">Yesterday</span>
                        <p className="text-gray-300 font-medium">{standup.yesterday_work}</p>
                      </div>
                      <div>
                        <span className="text-[9.5px] text-gray-500 font-bold uppercase tracking-wider block mb-0.5">Today</span>
                        <p className="text-gray-300 font-medium">{standup.today_plan}</p>
                      </div>
                    </div>

                    {standup.blockers && (
                      <div className="pt-2 border-t border-white/5 flex gap-1.5 items-start text-[11px] text-red-400 bg-red-500/5 p-2 rounded-lg border border-red-500/10 font-medium">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <span className="text-[9.5px] text-red-400 font-bold uppercase tracking-wider block">Blocker:</span>
                          {standup.blockers}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Tasks Pending Review & Quick navigation */}
        <div className="space-y-6">
          {/* Tasks in review */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-500" />
                Tasks In Review
              </h3>
              <span className="px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[10px] font-bold rounded">
                {reviewTasks}
              </span>
            </div>

            {tasksInReview && tasksInReview.length === 0 ? (
              <div className="text-center py-8 text-xs text-gray-500 font-medium">
                No tasks pending review. Good job!
              </div>
            ) : (
              <div className="space-y-3.5">
                {tasksInReview?.map((task) => (
                  <div key={task.id} className="p-3 bg-[#16162a]/40 border border-white/5 rounded-xl space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-xs font-bold text-white line-clamp-1">{task.title}</span>
                      <span className="text-[8px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 bg-amber-500/10 border border-amber-500/20 text-amber-400">
                        Review
                      </span>
                    </div>
                    <p className="text-[10px] text-gray-400 line-clamp-2 leading-relaxed">
                      Assigned to: <span className="text-gray-300 font-semibold">{task.profiles?.name}</span>
                    </p>
                    <span className="text-[9px] text-gray-500 block truncate">
                      📁 Project: {task.projects?.name}
                    </span>
                  </div>
                ))}

                <Link
                  href="/admin/tasks"
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 border border-white/5 bg-white/5 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition duration-150"
                >
                  Manage All Tasks
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}
          </div>

          {/* Quick links panel */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl space-y-3.5">
            <h3 className="text-sm font-bold text-white pb-3 border-b border-white/5 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              Quick Links
            </h3>

            <div className="grid grid-cols-1 gap-2.5">
              <Link
                href="/admin/students"
                className="flex items-center justify-between p-3 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition text-xs font-bold text-gray-300 hover:text-white"
              >
                <span>Student Roster</span>
                <Users className="w-4 h-4 text-gray-500" />
              </Link>
              <Link
                href="/admin/groups"
                className="flex items-center justify-between p-3 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition text-xs font-bold text-gray-300 hover:text-white"
              >
                <span>Team Assignments</span>
                <Award className="w-4 h-4 text-gray-500" />
              </Link>
              <Link
                href="/admin/projects"
                className="flex items-center justify-between p-3 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition text-xs font-bold text-gray-300 hover:text-white"
              >
                <span>Project Scope</span>
                <FolderGit2 className="w-4 h-4 text-gray-500" />
              </Link>
              <Link
                href="/admin/evaluations"
                className="flex items-center justify-between p-3 bg-white/5 border border-white/5 hover:bg-white/10 rounded-xl transition text-xs font-bold text-gray-300 hover:text-white"
              >
                <span>Performance Review</span>
                <ClipboardList className="w-4 h-4 text-gray-500" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
