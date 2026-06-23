import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import {
  FolderGit2,
  CheckSquare,
  Trophy,
  Megaphone,
  Users,
  Calendar,
  ArrowRight
} from 'lucide-react';
import { calculateStreak } from '@/lib/streak';

export const metadata = {
  title: 'Dashboard - DreamMore LMS',
};

export default async function StudentDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Fetch phase 1: Initial profile & user metrics in parallel
  const [
    profileRes,
    projectMembersRes,
    studentTasksRes,
    gitStatsRes,
    groupMemberRes,
    leaderboardRes,
    allStandupsRes
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('project_members').select('project_id').eq('student_id', user.id),
    supabase.from('tasks').select('*').eq('assigned_to', user.id).order('deadline', { ascending: true }),
    supabase.from('git_contributions').select('*').eq('user_id', user.id).maybeSingle(),
    supabase.from('group_members').select('group_id').eq('student_id', user.id).maybeSingle(),
    supabase.from('git_contributions').select('commits_count, prs_count, profiles(name, email, avatar_url)').order('commits_count', { ascending: false }).limit(3),
    supabase.from('daily_standups').select('check_in_time').eq('student_id', user.id).order('check_in_time', { ascending: false })
  ]);

  const profile = profileRes.data;
  if (profile?.role === 'admin') {
    redirect('/admin');
  }

  const projectMembers = projectMembersRes.data;
  const projectIds = projectMembers?.map(pm => pm.project_id) || [];
  
  const studentTasks = studentTasksRes.data;
  const pendingTasks = studentTasks?.filter(t => t.status !== 'completed' && t.status !== 'blocked') || [];
  const completedTasksCount = studentTasks?.filter(t => t.status === 'completed').length || 0;

  const gitStats = gitStatsRes.data;
  const groupMember = groupMemberRes.data;
  const leaderboard = leaderboardRes.data;
  const allStandups = allStandupsRes.data;

  // Fetch phase 2: Conditional relational queries in parallel
  interface GroupMemberProfile {
    id: string;
    name: string;
    role: string;
    email: string;
    avatar_url: string | null;
  }

  let activeProjects: any[] = [];
  let announcements: any[] = [];
  let myGroup: any = null;
  let groupMembersList: GroupMemberProfile[] = [];

  const [projectsRes, announcementsRes, groupRes, groupMembersRes] = await Promise.all([
    projectIds.length > 0
      ? supabase.from('projects').select('*').in('id', projectIds).eq('status', 'active')
      : Promise.resolve({ data: [] }),
    projectIds.length > 0
      ? supabase.from('announcements').select('*, profiles(name)').or(`project_id.in.(${projectIds.join(',')}),project_id.is.null`).order('created_at', { ascending: false }).limit(3)
      : supabase.from('announcements').select('*, profiles(name)').is('project_id', null).order('created_at', { ascending: false }).limit(3),
    groupMember?.group_id
      ? supabase.from('groups').select('*, profiles(name)').eq('id', groupMember.group_id).single()
      : Promise.resolve({ data: null }),
    groupMember?.group_id
      ? supabase.from('group_members').select('profiles(*)').eq('group_id', groupMember.group_id)
      : Promise.resolve({ data: [] })
  ]);

  activeProjects = projectsRes.data || [];
  announcements = announcementsRes.data || [];
  myGroup = groupRes.data;
  const members = groupMembersRes.data;
  groupMembersList = (members?.map(m => (m as any).profiles).filter(Boolean) as unknown as GroupMemberProfile[]) || [];

  const streak = calculateStreak(allStandups || []);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600/10 to-indigo-600/10 border border-blue-500/15 p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-white">Hello, {profile?.name || 'Intern'}! 👋</h1>
          <p className="text-xs text-gray-400 mt-1">Ready to tackle your tasks? Here is your internship overview for today.</p>
        </div>
        <div className="flex items-center gap-3">
          {streak > 0 && (
            <div className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold rounded-xl animate-pulse">
              <span>🔥</span>
              <span>{streak} Day Streak</span>
            </div>
          )}
          <Link
            href="/tasks"
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
          >
            Go to Tasks
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {/* Active Projects */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl relative overflow-hidden group hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl w-fit mb-4">
            <FolderGit2 className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Active Projects</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{activeProjects.length}</h3>
        </div>

        {/* Pending Tasks */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl relative overflow-hidden group hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl w-fit mb-4">
            <CheckSquare className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Pending Tasks</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{pendingTasks.length}</h3>
        </div>

        {/* Completed Tasks */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl relative overflow-hidden group hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl w-fit mb-4">
            <CheckSquare className="w-5 h-5" />
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Completed Tasks</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{completedTasksCount}</h3>
        </div>

        {/* GitHub Commits */}
        <div className="bg-[#121222] border border-white/5 p-5 rounded-2xl relative overflow-hidden group hover:border-white/10 transition-all duration-200">
          <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl w-fit mb-4">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
          </div>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">GitHub Commits</span>
          <h3 className="text-2xl font-extrabold text-white mt-1">{gitStats?.commits_count || 0}</h3>
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (2/3 width on large screens) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Projects Status */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderGit2 className="w-4 h-4 text-blue-400" />
                Assigned Projects
              </h3>
              <Link href="/projects" className="text-xs text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-1">
                View All
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {activeProjects.length === 0 ? (
              <div className="text-center py-8 text-xs text-gray-500 font-medium">
                No active projects assigned to you.
              </div>
            ) : (
              <div className="space-y-4">
                {activeProjects.map((project) => (
                  <div key={project.id} className="p-4 bg-[#16162a]/40 border border-white/5 hover:border-white/10 rounded-xl transition duration-150">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-white">{project.name}</h4>
                        <p className="text-xs text-gray-400 mt-1 line-clamp-1">{project.description}</p>
                      </div>
                      <div className="flex items-center gap-2 mt-1 sm:mt-0">
                        {project.repo_url && (
                          <a
                            href={project.repo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-semibold rounded-lg w-fit transition duration-150"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                            {project.backend_repo_url ? 'Frontend' : 'Repo'}
                          </a>
                        )}
                        {project.backend_repo_url && (
                          <a
                            href={project.backend_repo_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-[10px] font-semibold rounded-lg w-fit transition duration-150"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                            Backend
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar (Mocked task progress) */}
                    <div className="mt-4">
                      <div className="flex justify-between text-[10px] text-gray-400 font-bold mb-1.5">
                        <span>Project Status</span>
                        <span className="text-blue-400 capitalize">{project.status}</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#0f0f1b] rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 w-[60%] rounded-full"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Today's Tasks */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-white/5 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-amber-400" />
                Pending Tasks
              </h3>
              <Link href="/tasks" className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1">
                View Kanban Board
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {pendingTasks.length === 0 ? (
              <div className="text-center py-8 text-xs text-gray-500 font-medium">
                No pending tasks. You are all caught up! 🎉
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {pendingTasks.slice(0, 3).map((task) => (
                  <div key={task.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-xs text-white font-bold block truncate">{task.title}</span>
                      <div className="flex items-center gap-2.5 mt-1.5">
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border ${
                          task.priority === 'high'
                            ? 'bg-red-500/10 border-red-500/20 text-red-400'
                            : task.priority === 'medium'
                            ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                            : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                        }`}>
                          {task.priority}
                        </span>
                        <span className="text-[10px] text-gray-500 flex items-center gap-1 font-medium">
                          <Calendar className="w-3 h-3" />
                          Due: {task.deadline ? new Date(task.deadline).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-gray-400 bg-white/5 border border-white/5 px-2.5 py-1 rounded-lg capitalize shrink-0">
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column (1/3 width on large screens) */}
        <div className="space-y-6">
          {/* My Group Card */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <h3 className="text-sm font-bold text-white pb-4 border-b border-white/5 mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-purple-400" />
              My Group
            </h3>

            {!myGroup ? (
              <div className="text-center py-6 text-xs text-gray-500 font-medium">
                You have not been assigned to a group yet.
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Group Name</span>
                  <span className="text-sm font-bold text-white block mt-0.5">{myGroup.name}</span>
                </div>

                {/* Leader */}
                <div className="p-3 bg-[#16162a]/40 border border-white/5 rounded-xl">
                  <span className="text-[9px] text-purple-400 font-bold uppercase tracking-wider block">Group Leader</span>
                  <span className="text-xs font-bold text-white block mt-0.5">{myGroup.profiles?.name || 'Unassigned'}</span>
                </div>

                {/* Team Members List */}
                <div>
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block mb-2">Team Members ({groupMembersList.length})</span>
                  <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                    {groupMembersList.map((member) => (
                      <div key={member.id} className="flex items-center gap-2.5 py-1">
                        <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white text-[10px]">
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="text-xs font-semibold text-white truncate block">{member.name}</span>
                          <span className="text-[9px] text-gray-500 capitalize">{member.role}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Announcements Panel */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <h3 className="text-sm font-bold text-white pb-4 border-b border-white/5 mb-4 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-emerald-400" />
              Announcements
            </h3>

            {announcements.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500 font-medium">
                No recent announcements.
              </div>
            ) : (
              <div className="space-y-4">
                {announcements.map((ann) => (
                  <div key={ann.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase ${
                        ann.priority === 'urgent'
                          ? 'bg-red-500/10 text-red-400'
                          : ann.priority === 'project_specific'
                          ? 'bg-indigo-500/10 text-indigo-400'
                          : 'bg-blue-500/10 text-blue-400'
                      }`}>
                        {ann.priority.replace('_', ' ')}
                      </span>
                      <span className="text-[9px] text-gray-500 font-medium">
                        {new Date(ann.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-white block truncate">{ann.title}</span>
                    <p className="text-[10px] text-gray-400 line-clamp-2 leading-relaxed">{ann.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top Committers Leaderboard Snippet */}
          <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl">
            <h3 className="text-sm font-bold text-white pb-4 border-b border-white/5 mb-4 flex items-center gap-2 font-bold">
              <Trophy className="w-4 h-4 text-yellow-500" />
              Top Committers
            </h3>

            {leaderboard?.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500 font-medium">
                No commits tracked yet.
              </div>
            ) : (
              <div className="space-y-3.5">
                {leaderboard?.map((item, index) => {
                  const prof = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles;
                  if (!prof) return null;
                  return (
                    <div key={prof.email} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`text-xs font-black w-4 ${
                          index === 0 ? 'text-yellow-500' : index === 1 ? 'text-zinc-400' : 'text-amber-600'
                        }`}>
                          {index + 1}
                        </span>
                        <div className="w-7.5 h-7.5 rounded-full bg-gradient-to-tr from-blue-500/20 to-indigo-600/20 border border-white/10 flex items-center justify-center font-bold text-white text-xs shrink-0">
                          {prof.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="text-xs font-bold text-white truncate block">{prof.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-right shrink-0">
                        <span className="text-xs font-black text-white">{item.commits_count}</span>
                        <span className="text-[9px] text-gray-500 font-bold uppercase">commits</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
