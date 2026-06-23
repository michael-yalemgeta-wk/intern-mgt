'use client';

import { useState } from 'react';
import { markAnnouncementAsRead } from '@/app/actions/dashboard';
import {
  Megaphone,
  Search,
  Filter,
  ChevronDown,
  ChevronUp,
  User,
  Calendar,
  CheckCircle,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  project_id: string | null;
  created_by: string | null;
  created_at: string;
  isRead?: boolean;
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

interface AnnouncementsListProps {
  initialAnnouncements: Announcement[];
  projects: Project[];
}

export default function AnnouncementsList({ initialAnnouncements, projects }: AnnouncementsListProps) {
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Filter
  const filteredAnnouncements = announcements.filter((ann) => {
    const matchesSearch = ann.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          ann.content.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesProject = selectedProject === 'all' || 
                           (selectedProject === 'general' && !ann.project_id) ||
                           ann.project_id === selectedProject;
    const matchesPriority = selectedPriority === 'all' || ann.priority === selectedPriority;
    return matchesSearch && matchesProject && matchesPriority;
  });

  // Handle expand & mark read
  const handleExpand = async (id: string, isRead: boolean) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }

    setExpandedId(id);

    if (!isRead) {
      // Optimistic update
      setAnnouncements((prev) =>
        prev.map((ann) => (ann.id === id ? { ...ann, isRead: true } : ann))
      );

      const result = await markAnnouncementAsRead(id);
      if (result.error) {
        // Rollback
        setAnnouncements((prev) =>
          prev.map((ann) => (ann.id === id ? { ...ann, isRead: false } : ann))
        );
      }
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-500/10 border-red-500/20 text-red-400';
      case 'project_specific':
        return 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400';
      default:
        return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Bar */}
      <div className="bg-[#121222] border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search announcements..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          {/* Project filter */}
          <div className="flex items-center gap-2 bg-[#0d0d1a]/80 border border-white/10 px-3 py-1.5 rounded-xl min-w-[140px]">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="bg-transparent text-xs text-gray-300 focus:outline-none cursor-pointer w-full font-medium"
            >
              <option value="all" className="bg-[#121222] text-white">All Channels</option>
              <option value="general" className="bg-[#121222] text-white">General Info</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#121222] text-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Priority filter */}
          <div className="flex items-center gap-2 bg-[#0d0d1a]/80 border border-white/10 px-3 py-1.5 rounded-xl min-w-[120px]">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="bg-transparent text-xs text-gray-300 focus:outline-none cursor-pointer w-full font-medium"
            >
              <option value="all" className="bg-[#121222] text-white">All Priorities</option>
              <option value="urgent" className="bg-[#121222] text-white">Urgent</option>
              <option value="project_specific" className="bg-[#121222] text-white">Project-Specific</option>
              <option value="general" className="bg-[#121222] text-white">General</option>
            </select>
          </div>
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {filteredAnnouncements.length === 0 ? (
          <div className="bg-[#121222] border border-white/5 p-12 text-center rounded-2xl">
            <div className="p-4 bg-white/5 border border-white/5 text-gray-400 rounded-full w-fit mx-auto mb-4">
              <Megaphone className="w-8 h-8" />
            </div>
            <h3 className="text-sm font-bold text-white">No Announcements Found</h3>
            <p className="text-xs text-gray-500 mt-1">Try resetting your search query or filters.</p>
          </div>
        ) : (
          filteredAnnouncements.map((ann) => {
            const isExpanded = expandedId === ann.id;
            return (
              <div
                key={ann.id}
                onClick={() => handleExpand(ann.id, !!ann.isRead)}
                className={`bg-[#121222] border rounded-2xl p-5 hover:border-white/10 hover:shadow-lg transition-all duration-200 cursor-pointer text-left relative overflow-hidden ${
                  ann.isRead ? 'border-white/5 opacity-80' : 'border-blue-500/20 bg-blue-500/[0.01]'
                }`}
              >
                {/* Unread Glow Line */}
                {!ann.isRead && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-blue-500 to-indigo-600"></div>
                )}

                {/* Top Badges */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase border ${getPriorityColor(ann.priority)}`}>
                      {ann.priority.replace('_', ' ')}
                    </span>

                    {ann.projects && (
                      <span className="text-[10px] text-indigo-400 font-bold bg-indigo-500/5 px-2 py-0.5 rounded border border-indigo-500/10 flex items-center gap-1">
                        <FolderOpen className="w-3 h-3 shrink-0" />
                        {ann.projects.name}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-gray-500 font-medium">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(ann.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-sm md:text-base font-bold text-white mb-2 pr-6 flex items-center gap-2">
                  {ann.title}
                  {!ann.isRead && (
                    <span className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></span>
                  )}
                </h3>

                {/* Publisher */}
                <div className="flex items-center gap-2 text-[10px] text-gray-400 mb-3.5 font-medium">
                  <User className="w-3.5 h-3.5 text-gray-500" />
                  <span>Published by: {ann.profiles?.name || 'Administrator'}</span>
                </div>

                {/* Content */}
                <div className="text-xs text-gray-300 leading-relaxed font-semibold">
                  {isExpanded ? (
                    <p className="whitespace-pre-wrap bg-[#0d0d1a]/50 p-4 border border-white/5 rounded-xl">
                      {ann.content}
                    </p>
                  ) : (
                    <p className="line-clamp-2">{ann.content}</p>
                  )}
                </div>

                {/* Read indicator & Expand Arrow */}
                <div className="flex justify-between items-center border-t border-white/5 pt-3.5 mt-4 text-[10px] text-gray-500 font-bold">
                  <div className="flex items-center gap-1">
                    {ann.isRead ? (
                      <span className="text-emerald-400 flex items-center gap-1 font-semibold">
                        <CheckCircle className="w-3.5 h-3.5" />
                        Read
                      </span>
                    ) : (
                      <span className="text-blue-400 flex items-center gap-1 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Unread
                      </span>
                    )}
                  </div>

                  <button className="flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer">
                    {isExpanded ? (
                      <>
                        Collapse
                        <ChevronUp className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        Expand Detail
                        <ChevronDown className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
