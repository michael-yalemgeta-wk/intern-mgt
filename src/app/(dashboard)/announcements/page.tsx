import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import AnnouncementsList from './AnnouncementsList';
import { Megaphone } from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: string;
  project_id: string | null;
  created_by: string | null;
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

export const metadata = {
  title: 'Announcements - DreamMore LMS',
};

export default async function AnnouncementsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get user profile to determine their group/projects
  const { data: projectMembers } = await supabase
    .from('project_members')
    .select('project_id')
    .eq('student_id', user.id);

  const projectIds = projectMembers?.map((pm) => pm.project_id) || [];

  // Fetch announcements (project specific + general)
  let announcements: Announcement[] = [];
  if (projectIds.length > 0) {
    const { data: anns } = await supabase
      .from('announcements')
      .select('*, projects(name), profiles(name)')
      .or(`project_id.in.(${projectIds.join(',')}),project_id.is.null`)
      .order('created_at', { ascending: false });
    announcements = anns || [];
  } else {
    const { data: anns } = await supabase
      .from('announcements')
      .select('*, projects(name), profiles(name)')
      .is('project_id', null)
      .order('created_at', { ascending: false });
    announcements = anns || [];
  }

  // Fetch read list for this user
  const { data: readList } = await supabase
    .from('announcement_reads')
    .select('announcement_id')
    .eq('user_id', user.id);

  const readAnnouncementIds = new Set(readList?.map((r) => r.announcement_id) || []);

  // Map read status onto announcements
  const announcementsWithStatus = announcements.map((ann) => ({
    ...ann,
    isRead: readAnnouncementIds.has(ann.id),
  }));

  // Fetch projects list for filter
  let projects: Project[] = [];
  if (projectIds.length > 0) {
    const { data: prjs } = await supabase
      .from('projects')
      .select('id, name')
      .in('id', projectIds);
    projects = prjs || [];
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-emerald-400" />
          Announcements
        </h1>
        <p className="text-xs text-gray-400 mt-1">Official updates and communications from administrators.</p>
      </div>

      {/* Announcements Interactivity List */}
      <AnnouncementsList initialAnnouncements={announcementsWithStatus} projects={projects} />
    </div>
  );
}
