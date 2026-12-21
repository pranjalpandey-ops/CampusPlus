import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationContext';
import { useDrawer } from '../context/DrawerContext';
import CampusLogo from '../components/CampusLogo';
import ThemeToggle from '../components/ThemeToggle';
import LanguageToggle from '../components/LanguageToggle';
import GlobalSearchModal from '../components/GlobalSearchModal';
import {
  LayoutDashboard,
  BookOpen,
  Utensils,
  Newspaper,
  Calendar,
  CalendarDays,
  Users,
  FileUp,
  FileText,
  UserCheck,
  Search,
  Bell,
  ShoppingBag,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  Repeat,
  LogOut,
  User,
  CheckCircle2,
} from 'lucide-react';

const ACCENT_CLASSES = {
  blue: {
    activeRow: 'bg-blue-500/15 text-blue-300 border-blue-400/30 shadow-sm',
    bar: 'bg-blue-400',
    iconActive: 'text-blue-400',
  },
  cyan: {
    activeRow: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30 shadow-sm',
    bar: 'bg-cyan-400',
    iconActive: 'text-cyan-400',
  },
  orange: {
    activeRow: 'bg-orange-500/15 text-orange-300 border-orange-400/30 shadow-sm',
    bar: 'bg-orange-400',
    iconActive: 'text-orange-400',
  },
  violet: {
    activeRow: 'bg-violet-500/15 text-violet-300 border-violet-400/30 shadow-sm',
    bar: 'bg-violet-400',
    iconActive: 'text-violet-400',
  },
  emerald: {
    activeRow: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30 shadow-sm',
    bar: 'bg-emerald-400',
    iconActive: 'text-emerald-400',
  },
};

const STUDENT_NAV_GROUPS = [
  {
    label: null,
    items: [{ label: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard, accent: 'blue' }],
  },
  {
    label: 'Campus Services',
    items: [
      { label: 'Library & Books', path: '/library', icon: BookOpen, accent: 'cyan' },
      { label: 'Campus Canteen', path: '/canteen', icon: Utensils, accent: 'orange' },
      { label: 'Campus Events', path: '/events', icon: Calendar, accent: 'violet' },
      { label: 'Study Notes', path: '/notes', icon: FileText, accent: 'emerald' },
    ],
  },
  {
    label: 'Community & Schedule',
    items: [
      { label: 'Clubs & Societies', path: '/clubs', icon: Users, accent: 'violet' },
      { label: 'Daily Updates', path: '/updates', icon: Newspaper, accent: 'blue' },
      { label: 'Academic Calendar', path: '/calendar', icon: CalendarDays, accent: 'cyan' },
    ],
  },
  {
    label: 'Identity',
    items: [{ label: 'Digital Campus ID', path: '/profile', icon: UserCheck, accent: 'blue' }],
  },
];

const TEACHER_NAV_GROUPS = [
  {
    label: null,
    items: [{ label: 'Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard, accent: 'blue' }],
  },
  {
    label: 'Teaching & Services',
    items: [
      { label: 'Upload Study Notes', path: '/teacher/notes', icon: FileUp, accent: 'emerald' },
      { label: 'Study Notes Hub', path: '/notes', icon: FileText, accent: 'emerald' },
      { label: 'Library & Journals', path: '/library', icon: BookOpen, accent: 'cyan' },
      { label: 'Campus Canteen', path: '/canteen', icon: Utensils, accent: 'orange' },
      { label: 'Academic Calendar', path: '/calendar', icon: CalendarDays, accent: 'cyan' },
    ],
  },
  {
    label: 'Campus & Clubs',
    items: [
      { label: 'Campus Events', path: '/events', icon: Calendar, accent: 'violet' },
      { label: 'Clubs & Members', path: '/clubs', icon: Users, accent: 'violet' },
      { label: 'Daily Updates', path: '/updates', icon: Newspaper, accent: 'blue' },
    ],
  },
  {
    label: 'Identity',
    items: [{ label: 'Faculty Profile', path: '/profile', icon: UserCheck, accent: 'blue' }],
  },
];

const ROUTE_LABELS = {
  '/student/dashboard': 'Student Overview',
  '/teacher/dashboard': 'Faculty Overview',
  '/teacher/notes': 'Upload Study Notes',
  '/notes': 'Study Notes Repository',
  '/library': 'Smart Library & Catalog',
  '/canteen': 'Campus Dining Hub',
  '/checkout': 'Secure Checkout',
  '/events': 'Events & Venues',
  '/updates': 'Campus Announcements',
  '/clubs': 'Clubs & Communities',
  '/calendar': 'Academic Calendar',
  '/profile': 'Digital Campus ID',
};

export default function MemberSidebarLayout({ children }) {
  const { user, logout } = useAuth();
  const { totalItemsCount, totalCount, setIsCartOpen, setCartOpen } = useCart();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const isTeacher = user?.role === 'teacher';
  const navGroups = isTeacher ? TEACHER_NAV_GROUPS : STUDENT_NAV_GROUPS;
  const homePath = isTeacher ? '/teacher/dashboard' : '/student/dashboard';
  const activeCartCount = totalItemsCount ?? totalCount ?? 0;

  const openCart = () => {
    if (typeof setIsCartOpen === 'function') setIsCartOpen(true);
    else if (typeof setCartOpen === 'function') setCartOpen(true);
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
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

  const checkIsActive = (itemPath) => {
    if (location.pathname === itemPath) return true;
    if (itemPath === '/clubs' && location.pathname.startsWith('/clubs/')) return true;
    return false;
  };

  const currentSectionTitle = (() => {
    if (location.pathname.startsWith('/clubs/')) return 'Club Details & Members';
    if (location.pathname.startsWith('/payment-success')) return 'Order Confirmed';
    return ROUTE_LABELS[location.pathname] || 'Campus Workspace';
  })();

  const renderSidebarBody = (isMobile = false) => {
    const isSlim = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full min-h-0">
        <div className="flex-1 min-h-0 p-4 space-y-5 overflow-y-auto">
          {/* Brand Row */}
          <div className="flex items-center justify-between gap-2 px-1">
            {!isSlim && (
              <Link
                to={homePath}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 text-white min-w-0"
              >
                <CampusLogo className="w-9 h-9 shrink-0" />
                <div className="min-w-0">
                  <span className="text-base font-bold tracking-tight text-white block truncate">
                    Campus+
                  </span>
                  <span
                    className="text-xs font-mono uppercase tracking-wider block truncate"
                    style={{ color: 'var(--role-accent)' }}
                  >
                    {isTeacher ? 'Faculty Portal' : 'Student Portal'}
                  </span>
                </div>
              </Link>
            )}

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white border border-slate-800 cursor-pointer"
                aria-label="Close Sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                className={`p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition cursor-pointer ${
                  isSlim ? 'mx-auto' : ''
                }`}
                title={isSlim ? 'Expand Sidebar' : 'Collapse Sidebar'}
                aria-label={isSlim ? 'Expand Sidebar' : 'Collapse Sidebar'}
              >
                {isSlim ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Nav Groups */}
          <nav className="space-y-5">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1.5">
                {group.label && !isSlim && (
                  <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = checkIsActive(item.path);
                  const style = ACCENT_CLASSES[item.accent] || ACCENT_CLASSES.blue;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      title={isSlim ? item.label : undefined}
                      style={
                        active
                          ? {
                              backgroundColor: 'rgba(255, 255, 255, 0.12)',
                              borderColor: 'var(--role-accent)',
                              color: '#FFFFFF',
                            }
                          : undefined
                      }
                      className={`group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all border ${
                        active
                          ? 'shadow-sm'
                          : 'text-white/75 hover:text-white hover:bg-white/[0.08] border-transparent'
                      } ${isSlim ? 'justify-center px-0' : ''}`}
                    >
                      {active && !isSlim && (
                        <span
                          className="absolute left-0 top-2 bottom-2 w-1 rounded-r"
                          style={{ backgroundColor: 'var(--role-accent)' }}
                        />
                      )}
                      <Icon
                        style={active ? { color: 'var(--role-accent)' } : undefined}
                        className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                          active ? '' : 'text-white/60 group-hover:text-white'
                        }`}
                      />
                      {!isSlim && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom User Profile + Actions */}
        <div
          className="shrink-0 p-4 border-t space-y-3"
          style={{
            backgroundColor: 'var(--role-sidebar-surface)',
            borderColor: 'var(--role-sidebar-border)',
          }}
        >
          {!isSlim && (
            <div
              className="flex items-center gap-3 p-2.5 rounded-xl border bg-black/20"
              style={{ borderColor: 'var(--role-sidebar-border)' }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0"
                style={{
                  backgroundColor: 'var(--role-primary)',
                  color: 'var(--role-primary-fg)',
                }}
              >
                {user?.name?.charAt(0) || (isTeacher ? 'T' : 'S')}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{user?.name || 'Member'}</p>
                <p
                  className="text-xs font-mono uppercase tracking-wider truncate"
                  style={{ color: 'var(--role-accent)' }}
                >
                  {user?.enrollmentNo || user?.role || 'student'}
                </p>
              </div>
            </div>
          )}

          <div className={`flex items-center gap-2 ${isSlim ? 'flex-col' : ''}`}>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/10 text-xs sm:text-sm font-medium transition"
              title="Switch Role"
            >
              <Repeat className="w-4 h-4 shrink-0" />
              {!isSlim && <span>Switch Role</span>}
            </Link>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/30 text-xs sm:text-sm font-medium transition cursor-pointer ${
                isSlim ? 'w-full' : ''
              }`}
              title="Sign Out"
            >
              <LogOut className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-transparent text-[var(--text-primary)]">
      {/* Desktop Sticky Left Sidebar */}
      <aside
        style={{
          backgroundColor: 'var(--role-sidebar)',
          borderColor: 'var(--role-sidebar-border)',
        }}
        className={`member-sidebar-dark hidden lg:block sticky top-0 h-screen shrink-0 backdrop-blur-xl border-r transition-all duration-200 select-none z-20 ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 backdrop-blur-xs flex"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            style={{
              backgroundColor: 'var(--role-sidebar)',
              borderColor: 'var(--role-sidebar-border)',
            }}
            className="member-sidebar-dark w-72 h-full border-r shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Right Column: Clean SaaS Top Bar + Spacious Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[var(--bg-surface)]/92 backdrop-blur-xl border-b border-[var(--border-hairline)] px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left: Mobile Trigger + Breadcrumb */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--heading)] cursor-pointer shrink-0"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-2 text-sm whitespace-nowrap">
              <span className="text-[var(--body-muted)] font-medium">
                {isTeacher ? 'Faculty' : 'Student'}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--body-muted)] shrink-0" />
              <span className="font-semibold text-[var(--heading)]">
                {currentSectionTitle}
              </span>
            </nav>
          </div>

          {/* Right: Search, Cart, Notifications, Language, Theme, Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="hidden md:flex items-center gap-2.5 w-48 xl:w-64 px-3.5 py-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-sm text-[var(--body-muted)] hover:text-[var(--heading)] hover:border-[var(--border-strong)] transition cursor-pointer"
              title="Global Search (Ctrl+K)"
            >
              <Search className="w-4 h-4 shrink-0 text-cyan-500" />
              <span className="truncate flex-1 text-left">Search campus...</span>
              <kbd className="text-xs font-mono opacity-75">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="md:hidden p-2 rounded-xl border border-[var(--border-hairline)] text-[var(--body-muted)] hover:text-[var(--heading)] cursor-pointer shrink-0"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative p-2.5 rounded-xl border border-[var(--border-hairline)] text-orange-400 hover:bg-orange-500/10 hover:border-orange-400/40 transition cursor-pointer"
              aria-label="Open Cart"
              title="Canteen Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              {activeCartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center justify-center">
                  {activeCartCount}
                </span>
              )}
            </button>

            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2.5 rounded-xl border border-[var(--border-hairline)] text-[var(--body-muted)] hover:text-[var(--heading)] hover:bg-[var(--glass-fill)] transition cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-500 text-white text-xs font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between">
                    <span className="text-sm font-semibold text-[var(--heading)]">
                      Notifications {unreadCount > 0 ? `(${unreadCount})` : ''}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-xs font-medium text-cyan-400 hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-hairline)]">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-[var(--body-muted)]">
                        <CheckCircle2 className="w-7 h-7 mx-auto mb-2 text-emerald-400 opacity-80" />
                        You're all caught up.
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <button
                          key={n._id}
                          type="button"
                          onClick={() => {
                            if (!n.isRead) markAsRead(n._id);
                            setNotifOpen(false);
                            if (n.link) navigate(n.link);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-[var(--bg-elevated)] transition cursor-pointer ${
                            n.isRead ? 'opacity-65' : ''
                          }`}
                        >
                          <p className="text-sm font-semibold text-[var(--heading)] truncate">{n.title}</p>
                          <p className="text-xs text-[var(--body-muted)] line-clamp-2 mt-0.5">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <LanguageToggle />
            <ThemeToggle />

            {/* Profile Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition cursor-pointer"
              >
                <div
                  className="w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center"
                  style={{
                    backgroundColor: 'var(--role-primary)',
                    color: 'var(--role-primary-fg)',
                  }}
                >
                  {user?.name?.charAt(0) || (isTeacher ? 'T' : 'S')}
                </div>
                <span className="hidden md:block text-sm font-medium text-[var(--heading)] max-w-[110px] truncate">
                  {user?.name?.split(' ')[0] || 'Account'}
                </span>
                <ChevronDown className="w-4 h-4 text-[var(--body-muted)]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl p-2 z-50">
                  <div className="px-3 py-2.5 border-b border-[var(--border-hairline)]">
                    <p className="text-sm font-semibold text-[var(--heading)] truncate">{user?.name}</p>
                    <p className="text-xs font-mono text-cyan-400 uppercase mt-0.5">
                      {user?.role}
                    </p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[var(--heading)] hover:bg-[var(--bg-elevated)] transition mt-1"
                  >
                    <User className="w-4 h-4 text-blue-400" />
                    <span>Digital Campus ID</span>
                  </Link>
                  <Link
                    to="/login"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-[var(--heading)] hover:bg-[var(--bg-elevated)] transition"
                  >
                    <Repeat className="w-4 h-4 text-violet-400" />
                    <span>Switch Role</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10 transition cursor-pointer mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0">{children}</main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
