'use client';

import { useState, useTransition } from 'react';
import { createAnnouncement, deleteAnnouncement } from '@/app/actions/admin';
import {
  Megaphone,
  Plus,
  Trash2,
  X,
  Loader2,
  Calendar,
  Search,
  FolderOpen,
  User
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ErrorAlert from '@/components/ErrorAlert';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  project_id: string | null;
  created_at: string;
  projects?: {
    name: string;
  } | null;
  profiles?: {
    name: string;
  } | null;
}

interface Project {
  id: string;
  name: string;
}

interface AnnouncementsManagerProps {
  announcements: Announcement[];
  projects: Project[];
}

export default function AnnouncementsManager({ announcements, projects }: AnnouncementsManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');
  const [creationTechnicalError, setCreationTechnicalError] = useState('');
  const [announcementToDelete, setAnnouncementToDelete] = useState<{ id: string; title: string } | null>(null);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');
  const [deleteTechnicalError, setDeleteTechnicalError] = useState('');

  // Create Announcement Form
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState('general');
  const [projectId, setProjectId] = useState('');

  const filteredAnnouncements = announcements.filter((ann) =>
    ann.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    ann.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPriorityColor = (pr: string) => {
    switch (pr) {
      case 'urgent':
        return 'bg-red-500/10 border-red-500/20 text-red-400';
      case 'project_specific':
        return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400';
      default:
        return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    }
  };

  // Handle Post
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreationTechnicalError('');

    const formData = new FormData();
    formData.append('title', title);
    formData.append('content', content);
    formData.append('priority', priority);
    formData.append('projectId', projectId);

    startTransition(async () => {
      const result = await createAnnouncement(formData);
      if (result.error) {
        setErrorMsg(result.error);
        if (result.technicalError) {
          setCreationTechnicalError(result.technicalError);
        }
      } else {
        setShowCreateModal(false);
        setTitle('');
        setContent('');
        setPriority('general');
        setProjectId('');
        router.refresh();
      }
    });
  };

  // Handle Delete
  const confirmDelete = () => {
    if (!announcementToDelete) return;
    setDeleteErrorMsg('');
    setDeleteTechnicalError('');

    startTransition(async () => {
      const result = await deleteAnnouncement(announcementToDelete.id);
      if (result.error) {
        setDeleteErrorMsg(result.error);
        if (result.technicalError) {
          setDeleteTechnicalError(result.technicalError);
        }
      } else {
        setAnnouncementToDelete(null);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Search & Actions */}
      <div className="bg-[#121222] border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search past broadcasts..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Post announcement button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Broadcast Announcement
        </button>
      </div>

      {/* Broadcasts feed */}
      <div className="space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <div className="bg-[#121222] border border-white/5 p-12 text-center rounded-2xl text-xs text-gray-500 font-medium">
            No announcements posted.
          </div>
        ) : (
          filteredAnnouncements.map((ann) => (
            <div
              key={ann.id}
              className="bg-[#121222] border border-white/5 p-5 rounded-2xl relative hover:border-white/10 transition duration-150"
            >
              {/* Badges & Dates */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase border ${getPriorityColor(ann.priority)}`}>
                    {ann.priority.replace('_', ' ')}
                  </span>
                  {ann.projects && (
                    <span className="text-[10px] text-indigo-400 font-bold bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/10 flex items-center gap-1">
                      <FolderOpen className="w-3.5 h-3.5" />
                      Scope: {ann.projects.name}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 text-gray-500 font-medium">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(ann.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>

              {/* Title & Delete button */}
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-white mb-1.5">{ann.title}</h3>
                  <div className="flex items-center gap-2 text-[10px] text-gray-400 mb-3 font-semibold">
                    <User className="w-3.5 h-3.5 text-gray-500" />
                    <span>Publisher: {ann.profiles?.name || 'Administrator'}</span>
                  </div>
                </div>
                
                <button
                  onClick={() => setAnnouncementToDelete({ id: ann.id, title: ann.title })}
                  className="p-2 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/20 text-red-400 hover:text-red-300 rounded-xl transition duration-150 cursor-pointer"
                  title="Remove Announcement"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Content */}
              <p className="text-xs text-gray-300 leading-relaxed font-semibold whitespace-pre-wrap bg-[#0d0d1a]/50 p-4 border border-white/5 rounded-xl">
                {ann.content}
              </p>
            </div>
          ))
        )}
      </div>

      {/* Create Announcement Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Broadcast Announcement</h3>
                <p className="text-[10px] text-gray-400 font-medium">Post updates to the student announcements dashboard.</p>
              </div>
            </div>

            {errorMsg && (
              <ErrorAlert error={errorMsg} technicalError={creationTechnicalError} />
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Announcement Title</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Mid-term evaluations release"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
              </div>

              {/* Content */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Announcement Content</label>
                <textarea
                  required
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Draft details and instructions for the students..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              {/* Priority select */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Priority / Category</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="general">General</option>
                  <option value="urgent">Urgent Broadcast</option>
                  <option value="project_specific">Project Scope Specific</option>
                </select>
              </div>

              {/* Project select - only matters/shown if project_specific or optional scope */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Target Project (Optional)</label>
                <select
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="">All Projects Scope</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/5 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center gap-1.5 px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/25 transition duration-200 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Posting...
                    </>
                  ) : (
                    'Broadcast Post'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {announcementToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <h3 className="text-base font-bold text-white mb-2">Delete Announcement</h3>
            <p className="text-xs text-gray-400 font-medium leading-relaxed mb-6">
              Are you absolutely sure you want to delete the announcement <span className="text-white font-bold">"{announcementToDelete.title}"</span>? This action is permanent.
            </p>

            {deleteErrorMsg && (
              <ErrorAlert error={deleteErrorMsg} technicalError={deleteTechnicalError} />
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setAnnouncementToDelete(null);
                  setDeleteErrorMsg('');
                  setDeleteTechnicalError('');
                }}
                className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isPending}
                className="flex items-center gap-1.5 px-5 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-500/10 hover:shadow-red-500/25 transition duration-200 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
