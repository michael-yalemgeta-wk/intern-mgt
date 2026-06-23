'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { logout } from '../actions/auth';
import {
  LayoutDashboard,
  FolderGit2,
  CheckSquare,
  Users,
  Megaphone,
  Trophy,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  FileBarChart2,
  ClipboardList,
  Award
} from 'lucide-react';

const GithubIcon = (props: { className?: string }) => (
  <svg className={props.className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
);

interface SidebarProps {
  userRole: string;
  userName: string;
  userEmail: string;
}

export default function Sidebar({ userRole, userName, userEmail }: SidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const isAdmin = userRole === 'admin';

  // Navigation configurations
  const studentNav = [
    { label: 'Dashboard', href: '/', icon: LayoutDashboard },
    { label: 'My Projects', href: '/projects', icon: FolderGit2 },
    { label: 'My Tasks', href: '/tasks', icon: CheckSquare },
    { label: 'My Group', href: '/group', icon: Users },
    { label: 'Announcements', href: '/announcements', icon: Megaphone },
    { label: 'Performance', href: '/performance', icon: Trophy },
    { label: 'My Profile', href: '/profile', icon: User },
  ];

  const adminNav = [
    { label: 'Admin Dashboard', href: '/admin', icon: LayoutDashboard },
    { label: 'Students', href: '/admin/students', icon: Users },
    { label: 'Groups', href: '/admin/groups', icon: Award },
    { label: 'Projects', href: '/admin/projects', icon: FolderGit2 },
    { label: 'Tasks', href: '/admin/tasks', icon: CheckSquare },
    { label: 'GitHub Management', href: '/admin/github', icon: GithubIcon },
    { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
    { label: 'Reports', href: '/admin/reports', icon: FileBarChart2 },
    { label: 'Evaluations', href: '/admin/evaluations', icon: ClipboardList },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  const isActive = (href: string) => {
    if (href === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-[#16162a]/90 text-white border border-white/10 shadow-lg cursor-pointer"
      >
        {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Backdrop for mobile drawer */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="md:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 w-64 h-screen bg-[#0f0f1b] border-r border-white/5 flex flex-col transition-transform duration-300 md:transform-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Logo and Brand */}
        <div className="h-16 flex items-center px-6 border-b border-white/5">
          <Link href={isAdmin ? '/admin' : '/'} className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-tr from-blue-500 to-indigo-600 rounded-lg shadow-md shadow-indigo-500/10">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-bold text-white text-lg tracking-wide bg-clip-text">DreamMore</span>
          </Link>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1.5 custom-scrollbar">
          {navItems.map((item) => {
            const Active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  Active
                    ? 'bg-gradient-to-r from-blue-500/15 to-indigo-600/15 text-blue-400 border-l-2 border-blue-500'
                    : 'text-gray-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <item.icon
                  className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${
                    Active ? 'text-blue-400' : 'text-gray-400 group-hover:text-white'
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User Footer Profile & Signout */}
        <div className="p-4 border-t border-white/5 bg-[#0b0b14]/50">
          <div className="flex items-center gap-3 px-2 py-1.5 mb-3.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white text-sm shadow-md">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate leading-tight">{userName}</p>
              <p className="text-[10px] text-gray-500 truncate mt-0.5">{userEmail}</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Link
              href="/settings"
              className="flex-1 flex items-center justify-center p-2.5 rounded-xl border border-white/5 bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </Link>
            <button
              onClick={() => logout()}
              className="flex-1 flex items-center justify-center p-2.5 rounded-xl border border-red-500/10 bg-red-500/5 text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all duration-200 cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
