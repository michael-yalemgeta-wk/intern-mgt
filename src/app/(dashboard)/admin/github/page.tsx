import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import GithubSyncButton from './GithubSyncButton';
import { GitCommit, GitPullRequest, GitMerge, CheckCircle, Clock } from 'lucide-react';

export const metadata = {
  title: 'GitHub Management - DreamMore LMS',
};

export default async function AdminGithubPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Check admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    redirect('/');
  }

  // Fetch all students' GitHub connections
  const { data: gitConnections } = await supabase
    .from('git_contributions')
    .select('*, profiles(name, email, github_username)')
    .order('commits_count', { ascending: false });

  // Fetch recent GitHub events (commit/PR/issues logs)
  const { data: gitEvents } = await supabase
    .from('git_events')
    .select('*, profiles(name), projects(name)')
    .order('created_at', { ascending: false })
    .limit(10);

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'pull_request':
        return <GitPullRequest className="w-4 h-4 text-purple-400" />;
      case 'merge':
        return <GitMerge className="w-4 h-4 text-emerald-400" />;
      default:
        return <GitCommit className="w-4 h-4 text-blue-400" />;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
            <svg className="w-6 h-6 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
            GitHub Integrations & Tracking
          </h1>
          <p className="text-xs text-gray-400 mt-1">Manage Linked repos, monitor commits, and review PR submissions.</p>
        </div>
        <GithubSyncButton />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column (2/3 width) - Live Commit Logs Feed */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            Live Repository Stream
          </h3>

          <div className="bg-[#121222] border border-white/5 rounded-2xl p-6">
            {gitEvents && gitEvents.length === 0 ? (
              <div className="text-center py-12 text-xs text-gray-500 font-medium">
                No repository events logged yet. Connect a GitHub username to start tracking!
              </div>
            ) : (
              <div className="space-y-6">
                {gitEvents?.map((event) => (
                  <div key={event.id} className="flex gap-4 items-start relative group">
                    <div className="p-2 bg-[#16162a] border border-white/5 rounded-xl text-gray-400 z-10">
                      {getEventIcon(event.event_type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                        <span className="text-white font-bold block">{event.profiles?.name}</span>
                        <span className="text-gray-500 font-medium">
                          {new Date(event.created_at).toLocaleString()}
                        </span>
                      </div>
                      
                      <p className="text-xs text-gray-300 font-semibold mt-1 leading-normal">
                        {event.message}
                      </p>
                      
                      <div className="flex items-center gap-2.5 mt-2 text-[9px] text-gray-500 font-bold uppercase">
                        <span>Project: {event.projects?.name || 'General Org'}</span>
                        <span>•</span>
                        <span className="bg-white/5 border border-white/5 px-1.5 py-0.5 rounded font-mono text-[9px]">
                          sha: {event.ref_id}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column (1/3 width) - Linked Interns Status */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-gray-400" />
            Connection Registry
          </h3>

          <div className="bg-[#121222] border border-white/5 rounded-2xl p-5 space-y-4">
            {gitConnections && gitConnections.length === 0 ? (
              <div className="text-center py-6 text-xs text-gray-500 font-medium">
                No connected student repositories.
              </div>
            ) : (
              <div className="space-y-4 divide-y divide-white/5">
                {gitConnections?.map((git) => (
                  <div key={git.id} className="pt-3.5 first:pt-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-white block truncate">{git.profiles?.name}</span>
                      <span className="text-[10px] text-indigo-400 font-semibold block truncate mt-0.5">
                        @{git.profiles?.github_username || 'unlinked'}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-xs font-black text-white block">{git.commits_count} commits</span>
                      <span className="text-[9px] text-gray-500 font-bold uppercase block mt-0.5">
                        {git.prs_count} pull requests
                      </span>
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
