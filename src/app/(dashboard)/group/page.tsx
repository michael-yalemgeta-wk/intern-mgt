import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Users, Mail, GraduationCap, Building2, Trophy, BarChart2, Star } from 'lucide-react';

export const metadata = {
  title: 'My Group - DreamMore LMS',
};

export default async function GroupPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get current user's group membership
  const { data: groupMember } = await supabase
    .from('group_members')
    .select('group_id')
    .eq('student_id', user.id)
    .maybeSingle();

  if (!groupMember?.group_id) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-purple-400" />
          My Group
        </h1>
        <div className="bg-[#121222] border border-white/5 p-12 text-center rounded-2xl">
          <div className="p-4 bg-white/5 border border-white/5 text-gray-400 rounded-full w-fit mx-auto mb-4">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-sm font-bold text-white">No Group Assigned</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1.5 leading-relaxed">
            You are not currently assigned to any group. Please contact your administrator to join a team!
          </p>
        </div>
      </div>
    );
  }

  // Fetch group details
  const { data: group } = await supabase
    .from('groups')
    .select('*, profiles(name, email)')
    .eq('id', groupMember.group_id)
    .single();

  // Fetch group members details
  const { data: members } = await supabase
    .from('group_members')
    .select('profiles(*)')
    .eq('group_id', groupMember.group_id);

  const membersList = members?.map((m) => {
    const p = m.profiles;
    return Array.isArray(p) ? p[0] : p;
  }).filter(Boolean) || [];
  const memberIds = membersList.map((m) => m.id);

  // Fetch group tasks statistics
  let totalTasks = 0;
  let completedTasks = 0;
  let totalCommits = 0;

  if (memberIds.length > 0) {
    // Tasks
    const { data: tasks } = await supabase
      .from('tasks')
      .select('status')
      .in('assigned_to', memberIds);
    totalTasks = tasks?.length || 0;
    completedTasks = tasks?.filter((t) => t.status === 'completed').length || 0;

    // Commits
    const { data: commits } = await supabase
      .from('git_contributions')
      .select('commits_count')
      .in('user_id', memberIds);
    totalCommits = commits?.reduce((acc, c) => acc + c.commits_count, 0) || 0;
  }

  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Users className="w-6 h-6 text-purple-400" />
          My Group
        </h1>
        <p className="text-xs text-gray-400 mt-1">Colleagues and leadership in your assigned team.</p>
      </div>

      {/* Group Info & Productivity Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Name and Leader details */}
        <div className="md:col-span-2 bg-[#121222] border border-white/5 p-6 rounded-2xl flex flex-col justify-between">
          <div>
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Assigned Team</span>
            <h2 className="text-lg md:text-xl font-bold text-white mt-1">{group.name}</h2>
          </div>

          <div className="mt-6 flex items-center gap-3.5 bg-[#16162a]/40 border border-white/5 p-4 rounded-xl">
            <div className="p-2 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-lg">
              <Star className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[9px] text-purple-400 font-bold uppercase tracking-wider block">Team Leader</span>
              <h4 className="text-sm font-bold text-white mt-0.5">{group.profiles?.name || 'Unassigned'}</h4>
              <p className="text-[10px] text-gray-400">{group.profiles?.email || 'N/A'}</p>
            </div>
          </div>
        </div>

        {/* Group Stats Card */}
        <div className="bg-gradient-to-tr from-purple-950/20 to-[#121222] border border-white/5 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-2 flex items-center gap-1.5">
            <BarChart2 className="w-4 h-4 text-purple-400" />
            Group Statistics
          </h3>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-[9px] text-gray-500 font-bold block">Tasks Done</span>
              <span className="text-lg font-black text-white block mt-0.5">
                {completedTasks}/{totalTasks}
              </span>
            </div>
            <div>
              <span className="text-[9px] text-gray-500 font-bold block">GitHub Commits</span>
              <span className="text-lg font-black text-white block mt-0.5">{totalCommits}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-[9.5px] text-gray-400 font-bold mb-1">
              <span>Task Completion Rate</span>
              <span>{completionRate}%</span>
            </div>
            <div className="w-full h-1.5 bg-[#0f0f1b] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-indigo-600 rounded-full"
                style={{ width: `${completionRate}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Team Members List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400" />
          Team Members ({membersList.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {membersList.map((member) => {
            const isLeader = member.id === group.leader_id;
            return (
              <div
                key={member.id}
                className={`bg-[#121222] border p-5 rounded-2xl flex flex-col justify-between hover:border-white/10 transition-all duration-200 ${
                  isLeader ? 'border-purple-500/20 shadow-md shadow-purple-500/[0.02]' : 'border-white/5'
                }`}
              >
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500/20 to-indigo-600/20 border border-white/10 flex items-center justify-center font-bold text-white text-sm">
                      {member.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-white truncate block">{member.name}</span>
                      <span className="text-[10px] text-gray-500 capitalize">{member.role}</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs text-gray-300 font-semibold pt-1">
                    {member.email && (
                      <div className="flex items-center gap-2 text-gray-400">
                        <Mail className="w-4 h-4 text-gray-500 shrink-0" />
                        <span className="truncate">{member.email}</span>
                      </div>
                    )}
                    {member.department && (
                      <div className="flex items-center gap-2 text-gray-400">
                        <Building2 className="w-4 h-4 text-gray-500 shrink-0" />
                        <span className="truncate">{member.department}</span>
                      </div>
                    )}
                    {member.university && (
                      <div className="flex items-center gap-2 text-gray-400">
                        <GraduationCap className="w-4 h-4 text-gray-500 shrink-0" />
                        <span className="truncate">{member.university}</span>
                      </div>
                    )}
                  </div>
                </div>

                {isLeader && (
                  <span className="mt-4 flex items-center gap-1 text-[9px] font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20 w-fit uppercase">
                    <Trophy className="w-3.5 h-3.5" /> Group Leader
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
