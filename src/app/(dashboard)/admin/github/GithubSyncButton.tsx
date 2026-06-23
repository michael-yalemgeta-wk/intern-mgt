'use client';

import { useTransition } from 'react';
import { syncGithubCommits } from '@/app/actions/admin';
import { RefreshCw, Loader2 } from 'lucide-react';

export default function GithubSyncButton() {
  const [isPending, startTransition] = useTransition();

  const handleSync = () => {
    startTransition(async () => {
      const result = await syncGithubCommits();
      if (result.error) {
        alert(result.error);
      } else {
        alert(result.message || 'GitHub contributions synced successfully!');
      }
    });
  };

  return (
    <button
      onClick={handleSync}
      disabled={isPending}
      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/25 transition duration-200 cursor-pointer disabled:opacity-50"
    >
      {isPending ? (
        <>
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
          Syncing Repositories...
        </>
      ) : (
        <>
          <RefreshCw className="w-3.5 h-3.5" />
          Sync Commits Feed
        </>
      )}
    </button>
  );
}
