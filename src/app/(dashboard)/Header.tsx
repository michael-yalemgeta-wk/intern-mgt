'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { checkIn, checkOut, markNotificationRead, markAllNotificationsRead } from '../actions/dashboard';
import { Bell, Clock, LogOut, CheckCircle2, User, X, Loader2, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { logout } from '../actions/auth';

interface Profile {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Standup {
  id: string;
  check_in_time: string;
  check_out_time: string | null;
  yesterday_work: string;
  today_plan: string;
  blockers: string | null;
}

interface Notification {
  id: string;
  title: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface HeaderProps {
  profile: Profile;
  initialCheckIn: Standup | null;
  initialUnreadCount: number;
  initialStreak: number;
}

export default function Header({ profile, initialCheckIn, initialUnreadCount, initialStreak }: HeaderProps) {
  const router = useRouter();
  const supabase = createClient();
  const [checkInStatus, setCheckInStatus] = useState<Standup | null>(initialCheckIn);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [streak, setStreak] = useState(initialStreak);
  const [showStreakCelebration, setShowStreakCelebration] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCheckInModal, setShowCheckInModal] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [isPending, setIsPending] = useState(false);
  
  // Form fields
  const [yesterdayWork, setYesterdayWork] = useState('');
  const [todayPlan, setTodayPlan] = useState('');
  const [blockers, setBlockers] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isStudent = profile.role !== 'admin';

  // Automatically show the streak celebration daily upon logging in if checked in
  useEffect(() => {
    if (isStudent && checkInStatus && streak > 0) {
      const todayDate = new Date().toISOString().split('T')[0];
      const storageKey = `streak_shown_${profile.id}_${todayDate}`;
      const alreadyShown = sessionStorage.getItem(storageKey);
      
      if (!alreadyShown) {
        setShowStreakCelebration(true);
        sessionStorage.setItem(storageKey, 'true');
      }
    }
  }, [checkInStatus, streak, profile.id, isStudent]);

  // Fetch recent notifications
  useEffect(() => {
    async function loadNotifications() {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(5);
      if (data) setNotifications(data);
    }

    if (showNotifications) {
      loadNotifications();
    }
  }, [showNotifications, unreadCount, supabase, profile.id]);

  // Subscribe to real-time notifications
  useEffect(() => {
    const channel = supabase
      .channel(`notifications-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          setUnreadCount((prev) => prev + 1);
          setNotifications((prev) => [payload.new as unknown as Notification, ...prev.slice(0, 4)]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, profile.id]);

  // Handle Check-in Submit
  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPending(true);
    setErrorMsg('');

    const formData = new FormData();
    formData.append('yesterdayWork', yesterdayWork);
    formData.append('todayPlan', todayPlan);
    formData.append('blockers', blockers);

    const result = await checkIn(formData);

    setIsPending(false);
    if (result.error) {
      setErrorMsg(result.error);
    } else {
      setCheckInStatus(result.standup);
      setStreak((prev) => prev + 1);
      setShowCheckInModal(false);
      setYesterdayWork('');
      setTodayPlan('');
      setBlockers('');
      router.refresh();
    }
  };

  // Handle Check-out Submit
  const handleCheckOut = async () => {
    if (!checkInStatus?.id) return;
    setIsPending(true);
    const result = await checkOut(checkInStatus.id);
    setIsPending(false);
    if (result.success) {
      setCheckInStatus(result.standup);
      router.refresh();
    }
  };

  // Handle Mark Read
  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setUnreadCount((prev) => Math.max(0, prev - 1));
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  // Handle Mark All Read
  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const formatTime = (isoString: string) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <header className="h-16 border-b border-white/5 bg-[#0f0f1b]/70 backdrop-blur-md flex items-center justify-between px-6 z-30 sticky top-0">
      {/* Greetings */}
      <div>
        <h2 className="text-sm font-semibold text-white">
          Welcome back, <span className="text-blue-400">{profile.name}</span>
        </h2>
        <p className="text-[10px] text-gray-400 capitalize font-medium">{profile.role} dashboard</p>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-4">
        {/* Attendance Button (Students Only) */}
        {isStudent && (
          <div className="flex items-center gap-2">
            {streak > 0 && (
              <span className="flex items-center gap-1 text-[11px] text-amber-500 font-bold bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 mr-1">
                🔥 {streak} Day Streak
              </span>
            )}
            {!checkInStatus ? (
              <button
                onClick={() => setShowCheckInModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 hover:from-emerald-500/30 hover:to-teal-500/30 border border-emerald-500/30 text-emerald-400 text-xs font-semibold rounded-lg shadow-sm shadow-emerald-500/5 transition duration-200 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                Check In
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1 text-[11px] text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Checked In ({formatTime(checkInStatus.check_in_time)})
                </span>
                {!checkInStatus.check_out_time ? (
                  <button
                    onClick={handleCheckOut}
                    disabled={isPending}
                    className="px-2.5 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-[11px] font-semibold rounded-lg transition duration-200 cursor-pointer"
                  >
                    Check Out
                  </button>
                ) : (
                  <span className="text-[11px] text-gray-400 bg-white/5 px-2 py-1 rounded-lg border border-white/5">
                    Checked Out ({formatTime(checkInStatus.check_out_time)})
                  </span>
                )}
              </div>
            )}
          </div>
        )}

        {/* Notifications Panel */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfileDropdown(false);
            }}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer relative"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-500 rounded-full ring-2 ring-[#0f0f1b]"></span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 rounded-xl bg-[#121222] border border-white/10 shadow-2xl p-2 z-50 animate-fade-in">
              <div className="flex items-center justify-between px-3 py-2 border-b border-white/5 mb-1.5">
                <span className="text-xs font-bold text-white">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="space-y-1 max-h-60 overflow-y-auto custom-scrollbar">
                {notifications.length === 0 ? (
                  <p className="text-center py-6 text-xs text-gray-500 font-medium">No recent notifications</p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => !n.is_read && handleMarkRead(n.id)}
                      className={`p-2.5 rounded-lg text-left transition duration-150 cursor-pointer ${
                        n.is_read ? 'hover:bg-white/5 opacity-60' : 'bg-blue-500/5 border border-blue-500/10 hover:bg-blue-500/10'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-xs font-semibold text-white block">{n.title}</span>
                        {!n.is_read && (
                          <span className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1 shrink-0"></span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-400 mt-1 leading-normal">{n.content}</p>
                      <span className="text-[8px] text-gray-500 mt-1.5 block">
                        {new Date(n.created_at).toLocaleDateString()} at {formatTime(n.created_at)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfileDropdown(!showProfileDropdown);
              setShowNotifications(false);
            }}
            className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-white/5 transition duration-150 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white text-xs shadow-md">
              {profile.name.charAt(0).toUpperCase()}
            </div>
          </button>

          {showProfileDropdown && (
            <div className="absolute right-0 mt-3 w-48 rounded-xl bg-[#121222] border border-white/10 shadow-2xl p-1.5 z-50 animate-fade-in">
              <div className="px-3 py-2 border-b border-white/5 mb-1">
                <p className="text-xs font-bold text-white truncate">{profile.name}</p>
                <p className="text-[9px] text-gray-400 truncate mt-0.5">{profile.email}</p>
              </div>
              <button
                onClick={() => {
                  setShowProfileDropdown(false);
                  router.push('/profile');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:text-white hover:bg-white/5 rounded-lg transition duration-150 text-left cursor-pointer"
              >
                <User className="w-4 h-4" />
                My Profile
              </button>
              <button
                onClick={() => {
                  setShowProfileDropdown(false);
                  logout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10 rounded-lg transition duration-150 text-left cursor-pointer mt-1"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Check-In Standup Modal */}
      {showCheckInModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowCheckInModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Daily Standup Check-In</h3>
                <p className="text-[11px] text-gray-400 font-medium">Log your progress, plans, and blockers for today.</p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-semibold mb-4">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCheckInSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">
                  What did you work on yesterday? *
                </label>
                <textarea
                  required
                  rows={3}
                  value={yesterdayWork}
                  onChange={(e) => setYesterdayWork(e.target.value)}
                  placeholder="Completed user authentication logic and created Supabase schemas..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">
                  What are you planning to do today? *
                </label>
                <textarea
                  required
                  rows={3}
                  value={todayPlan}
                  onChange={(e) => setTodayPlan(e.target.value)}
                  placeholder="Build student dashboard UI cards, charts, and link navigation..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">
                  Current Blockers (Optional)
                </label>
                <textarea
                  rows={2}
                  value={blockers}
                  onChange={(e) => setBlockers(e.target.value)}
                  placeholder="Waiting for GitHub invitation webhook keys..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/5 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCheckInModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center gap-1.5 px-5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/25 transition duration-200 cursor-pointer disabled:opacity-50"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Checking in...
                    </>
                  ) : (
                    <>
                      Submit Standup
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Daily Streak Celebration Modal */}
      {showStreakCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-gradient-to-b from-[#1c1c38] to-[#121224] border border-amber-500/20 rounded-3xl p-8 shadow-2xl relative text-center overflow-hidden animate-scale-up">
            {/* Background glowing sphere */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-amber-500/10 rounded-full blur-[50px] pointer-events-none"></div>
            
            {/* Pulsing flame icon */}
            <div className="relative inline-flex items-center justify-center w-24 h-24 rounded-full bg-amber-500/10 border border-amber-500/20 mb-6 animate-pulse">
              <span className="text-5xl">🔥</span>
            </div>

            <h3 className="text-xl font-extrabold text-white mb-2 tracking-tight">Daily Standup Streak!</h3>
            
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/15 border border-amber-500/30 rounded-full text-amber-400 text-sm font-bold mb-4">
              <span>{streak} Day Streak</span>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed mb-6 px-2">
              Awesome work, <span className="text-white font-bold">{profile.name}</span>! You have successfully submitted your daily standup. Keep the momentum going!
            </p>

            <button
              onClick={() => setShowStreakCelebration(false)}
              className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-amber-500/10 hover:shadow-amber-500/25 transition duration-200 cursor-pointer"
            >
              Let's Go!
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
