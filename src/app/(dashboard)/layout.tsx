import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';
import { calculateStreak } from '@/lib/streak';
import { getSessionUser, getSessionProfile } from '@/lib/auth';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Get authenticated user and profile using request-memoized cache
  const user = await getSessionUser();
  if (!user) {
    redirect('/login');
  }

  const profile = await getSessionProfile();
  if (!profile) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect('/login');
  }

  // Enforce password change on first login
  if (profile.first_login) {
    redirect('/change-password');
  }

  // Fetch student check-in status, streak data, and unread notifications concurrently
  const today = new Date().toISOString().split('T')[0];
  const supabase = await createClient();

  const [todayStandupRes, allStandupsRes, notificationsRes] = await Promise.all([
    supabase
      .from('daily_standups')
      .select('*')
      .eq('student_id', user.id)
      .gte('check_in_time', `${today}T00:00:00Z`)
      .lte('check_in_time', `${today}T23:59:59Z`)
      .maybeSingle(),
    supabase
      .from('daily_standups')
      .select('check_in_time')
      .eq('student_id', user.id)
      .order('check_in_time', { ascending: false }),
    supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false)
  ]);

  const todayStandup = todayStandupRes.data;
  const allStandups = allStandupsRes.data;
  const unreadNotifications = notificationsRes.count;
  const streak = calculateStreak(allStandups || []);

  return (
    <div className="flex h-screen bg-[#09090e] text-gray-100 overflow-hidden">
      {/* Sidebar - responsive client component */}
      <Sidebar userRole={profile.role} userName={profile.name} userEmail={profile.email} />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Header - client component */}
        <Header 
          profile={profile} 
          initialCheckIn={todayStandup} 
          initialUnreadCount={unreadNotifications || 0} 
          initialStreak={streak}
        />

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8 bg-[#0a0a0f] relative">
          <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-blue-600/5 blur-[120px] pointer-events-none"></div>
          <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-purple-600/5 blur-[120px] pointer-events-none"></div>
          <div className="max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
