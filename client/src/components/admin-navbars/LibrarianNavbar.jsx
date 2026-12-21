import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import api from '../../services/api';
import ThemeToggle from '../ThemeToggle';
import LanguageToggle from '../LanguageToggle';
import GlobalSearchModal from '../GlobalSearchModal';
import {
  Search,
  Bell,
  ChevronRight,
  ChevronDown,
  LogOut,
  CheckCircle2,
  Menu,
  Clock,
  User,
  Home,
  Repeat,
} from 'lucide-react';

const BREADCRUMB_MAP = {
  '/librarian': ['Library', 'Overview'],
  '/librarian/dashboard': ['Library', 'Overview'],
  '/librarian/issued': ['Library', 'Circulation', 'Issued Records'],
  '/librarian/inventory': ['Library', 'Management', 'Book Inventory'],
  '/librarian/sections': ['Library', 'Management', 'Sections & Shelves'],
  '/librarian/journals': ['Library', 'Management', 'College Journals'],
  '/librarian/overdue': ['Library', 'Monitoring', 'Overdue & Fines'],
  '/librarian/records': ['Library', 'Monitoring', 'Circulation Records'],
  '/librarian/timings': ['Library', 'Settings', 'Library Timings'],
  '/librarian/calendar': ['Library', 'Settings', 'Academic Calendar'],
};

export default function LibrarianNavbar({ onOpenMobileSidebar }) {
  const { user, logout, switchDemoRole } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [libraryStatus, setLibraryStatus] = useState({
    isOpen: true,
    hours: '08:00 AM - 10:00 PM',
  });

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchStatus = async () => {
      try {
        const res = await api.get('/library/admin/records');
        if (mounted && res.data?.success && res.data.librarySettings) {
          const s = res.data.librarySettings;
          setLibraryStatus({
            isOpen: s.isOpen !== false,
            hours: `${s.openTime || '08:00 AM'} – ${s.closeTime || '10:00 PM'}`,
          });
        }
      } catch {
        // Silent fallback if unmounted or transitioning role
      }
    };
    fetchStatus();
    return () => {
      mounted = false;
    };
  }, []);

  // Compute clean breadcrumb path
  const getBreadcrumbs = () => {
    if (location.pathname === '/librarian/issue-return') {
      const m = searchParams.get('mode')?.toUpperCase();
      return ['Library', 'Circulation', m === 'RETURN' ? 'Return Books' : 'Issue Books'];
    }
    return BREADCRUMB_MAP[location.pathname] || ['Library', 'Workspace'];
  };

  const breadcrumbs = getBreadcrumbs();

  const demoRoles = [
    { label: 'Librarian', role: 'librarian', path: '/librarian' },
    { label: 'Student', role: 'student', path: '/student/dashboard' },
    { label: 'Teacher', role: 'teacher', path: '/teacher/dashboard' },
    { label: 'Canteen Owner', role: 'canteen_owner', path: '/canteen/dashboard' },
    { label: 'Club Admin', role: 'club_admin', path: '/club' },
    { label: 'Super Admin', role: 'super_admin', path: '/super-admin' },
  ];

  const handleRoleSwitch = async (r) => {
    await switchDemoRole(r.role);
    setProfileOpen(false);
    navigate(r.path);
  };

  return (
    <>
      <header
        className="sticky top-0 z-30 h-14 backdrop-blur-md border-b px-4 sm:px-6 flex items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-hairline)' }}
      >
        {/* Left: Mobile Drawer Trigger + Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileSidebar}
            className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Open Library Navigation"
          >
            <Menu className="w-4 h-4" />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={crumb}>
                  {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  {idx === 0 ? (
                    <Link
                      to="/librarian"
                      className="text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-cyan-400 font-medium truncate transition"
                    >
                      {crumb}
                    </Link>
                  ) : (
                    <span
                      className={`truncate ${
                        isLast
                          ? 'font-semibold text-slate-900 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400 font-medium'
                      }`}
                    >
                      {crumb}
                    </span>
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        </div>

        {/* Center/Right: Global Search + Status + Bell + Theme + Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Compact Global Search Trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 h-8 px-2.5 sm:px-3 rounded-lg bg-slate-100 dark:bg-slate-900 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 text-xs transition cursor-pointer"
            title="Global Search (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
            <span className="hidden md:inline text-slate-600 dark:text-slate-300">Search catalog, students...</span>
            <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-500 dark:text-slate-400">
              Ctrl K
            </kbd>
          </button>

          {/* Compact Library Operational Status */}
          <Link
            to="/librarian/timings"
            className="hidden md:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-sky-300 dark:hover:border-cyan-500/40"
            title="Configure Library Hours"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                libraryStatus.isOpen ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            />
            <span className="font-semibold">{libraryStatus.isOpen ? 'Open' : 'Closed'}</span>
            <span className="hidden xl:inline text-slate-400">• {libraryStatus.hours}</span>
          </Link>

          {/* Notification Bell Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl overflow-hidden z-50">
                <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-white">
                    Notifications ({unreadCount} unread)
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllAsRead}
                      className="text-[11px] font-semibold text-sky-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      No library alerts right now.
                    </div>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <button
                        key={n._id}
                        type="button"
                        onClick={() => {
                          if (!n.isRead) markAsRead(n._id);
                          setNotifOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={`w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition ${
                          !n.isRead ? 'bg-sky-50/50 dark:bg-cyan-500/5' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-1">
                            {n.title || 'Library Alert'}
                          </p>
                          {!n.isRead && <span className="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {n.message}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Language & Theme Toggles */}
          <LanguageToggle />
          <ThemeToggle compact />

          {/* Librarian Profile Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2 h-8 pl-1.5 pr-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-left cursor-pointer"
            >
              <div className="w-6 h-6 rounded-md bg-sky-600 dark:bg-cyan-600 flex items-center justify-center font-bold text-white text-[11px]">
                {user?.name?.charAt(0) || 'L'}
              </div>
              <span className="hidden sm:inline text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[110px] truncate">
                {user?.name?.split(' ')[0] || 'Librarian'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl p-2 z-50 space-y-1.5">
                <div className="px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {user?.name || 'Chief Librarian'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {user?.email || 'library.admin@campusplus.edu'}
                  </p>
                </div>

                <Link
                  to="/librarian/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  Librarian Profile
                </Link>
                <Link
                  to="/librarian/timings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  Library Timings
                </Link>
                <Link
                  to="/"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Home className="w-3.5 h-3.5 text-slate-400" />
                  Public Campus Hub
                </Link>

                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Repeat className="w-3 h-3" /> Switch Demo Role
                  </p>
                  <div className="grid grid-cols-2 gap-1 px-1">
                    {demoRoles.map((r) => (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => handleRoleSwitch(r)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium text-left truncate transition cursor-pointer flex items-center justify-between ${
                          user?.role === r.role
                            ? 'bg-sky-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{r.label}</span>
                        {user?.role === r.role && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
