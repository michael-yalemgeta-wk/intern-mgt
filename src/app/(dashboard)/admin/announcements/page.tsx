import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import AnnouncementsManager from './AnnouncementsManager';
import { Megaphone } from 'lucide-react';

export const metadata = {
  title: 'Announcements Board - DreamMore LMS',
};

export default async function AdminAnnouncementsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get current user profile to assert admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    redirect('/');
  }

  // Fetch announcements and active projects in parallel
  const [announcementsRes, projectsRes] = await Promise.all([
    supabase
      .from('announcements')
      .select('*, projects(name), profiles(name)')
      .order('created_at', { ascending: false }),
    supabase
      .from('projects')
      .select('id, name')
      .eq('status', 'active')
      .order('name', { ascending: true })
  ]);

  const announcements = announcementsRes.data;
  const projects = projectsRes.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-emerald-400" />
          Announcements Board
        </h1>
        <p className="text-xs text-gray-400 mt-1">Broadcast official updates, project guidelines, and urgent notifications to interns.</p>
      </div>

      {/* Interactive Announcements Manager */}
      <AnnouncementsManager
        announcements={announcements || []}
        projects={projects || []}
      />
    </div>
  );
}
