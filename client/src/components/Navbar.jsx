import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationContext';
import { useDrawer } from '../context/DrawerContext';
import ThemeToggle from './ThemeToggle';
import LanguageToggle from './LanguageToggle';
import CampusLogo from './CampusLogo';
import GlobalSearchModal from './GlobalSearchModal';
import {
  Search,
  Bell,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  User,
  Shield,
  LogOut,
  SlidersHorizontal,
  CheckCircle,
  ExternalLink,
  BookOpen,
  Utensils,
  Calendar,
  Users,
  Compass,
  Sparkles,
  GraduationCap,
  Store,
  Award,
  KeyRound,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { totalItemsCount, setIsCartOpen } = useCart();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { toggleControlDrawer } = useDrawer();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const profileRef = useRef();
  const notifRef = useRef();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Strict Role-Based Navbar Menus
  const getRoleNavLinks = () => {
    if (!user) {
      return [
        { name: 'Home', path: '/' },
        { name: 'Updates', path: '/updates' },
        { name: 'Clubs', path: '/clubs' },
      ];
    }

    switch (user.role) {
      case 'librarian':
        return [
          { name: 'Dashboard', path: '/librarian' },
          { name: 'Issued Books', path: '/librarian/issued' },
          { name: 'Overdue Records', path: '/librarian/overdue' },
          { name: 'Book Inventory', path: '/librarian/inventory' },
          { name: 'Sections & Shelves', path: '/librarian/sections' },
          { name: 'Library Timings', path: '/librarian/timings' },
        ];

      case 'canteen_owner':
        return [
          { name: 'Canteen Dashboard', path: '/canteen' },
          { name: 'Live Orders', path: '/canteen/orders' },
          { name: 'Transactions', path: '/canteen/transactions' },
          { name: "Today's Special", path: '/canteen/special' },
          { name: 'Item In-Stock', path: '/canteen/availability' },
          { name: 'Verify Code (6-Digit)', path: '/canteen/verify' },
        ];

      case 'club_admin':
        return [
          { name: 'Club Dashboard', path: '/club' },
          { name: 'Club Members', path: '/club/members' },
          { name: 'Sub-Admins', path: '/club/sub-admins' },
          { name: 'Club Updates', path: '/club/updates' },
          { name: 'Club Details', path: '/club/details' },
        ];

      case 'club_sub_admin':
        return [
          { name: 'Sub-Admin Workspace', path: '/club-sub-admin' },
          { name: 'Assigned Permissions', path: '/club-sub-admin' },
        ];

      case 'super_admin':
        return [
          { name: 'Super Admin HQ', path: '/super-admin' },
          { name: 'Users & Roles', path: '/super-admin/users' },
          { name: 'Librarians', path: '/super-admin/librarians' },
          { name: 'Canteens', path: '/super-admin/canteens' },
          { name: 'Clubs', path: '/super-admin/clubs' },
          { name: 'Updates Broadcast', path: '/super-admin/updates' },
          { name: 'Audit Logs', path: '/super-admin/audit-logs' },
        ];

      case 'teacher':
        return [
          { name: 'Dashboard', path: '/teacher/dashboard' },
          { name: 'Upload Notes', path: '/teacher/notes' },
          { name: 'Library', path: '/library' },
          { name: 'Canteen', path: '/canteen' },
          { name: 'Updates', path: '/updates' },
          { name: 'Events', path: '/events' },
          { name: 'Clubs', path: '/clubs' },
          { name: 'Calendar', path: '/calendar' },
        ];

      case 'student':
        return [
          { name: 'Dashboard', path: '/student/dashboard' },
          { name: 'Library', path: '/library' },
          { name: 'Study Notes', path: '/notes' },
          { name: 'Canteen', path: '/canteen' },
          { name: 'Updates', path: '/updates' },
          { name: 'Events', path: '/events' },
          { name: 'Clubs', path: '/clubs' },
          { name: 'Calendar', path: '/calendar' },
        ];

      default:
        return [
          { name: 'Home', path: '/' },
          { name: 'Updates', path: '/updates' },
          { name: 'Clubs', path: '/clubs' },
        ];
    }
  };

  const navLinks = getRoleNavLinks();

  const getPortalHome = () => {
    if (!user) return '/';
    if (user.role === 'student') return '/student/dashboard';
    if (user.role === 'teacher') return '/teacher/dashboard';
    if (user.role === 'librarian') return '/librarian/dashboard';
    if (user.role === 'canteen_owner') return '/canteen/dashboard';
    if (user.role === 'club_admin') return '/club/dashboard';
    if (user.role === 'super_admin') return '/super-admin/dashboard';
    return '/';
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--hero-base)]/65 backdrop-blur-xl border-b border-[var(--glass-border)] transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-3 relative">
            
            {/* Brand Link (C+ squircle logo + Campus+) */}
            <Link to={getPortalHome()} className="notranslate flex items-center gap-2.5 shrink-0 group text-[var(--on-media)]">
              <CampusLogo className="w-8 h-8 transition-transform group-hover:scale-105" />
              <div className="flex flex-col">
                <span className="text-xl sm:text-2xl font-medium tracking-[-0.01em] text-[var(--on-media)] flex items-center">
                  Campus+
                </span>
                {user?.role && (
                  <span className="text-[10px] font-mono tracking-wider text-[var(--body-muted)] uppercase -mt-1 hidden sm:block">
                    {user.role.replace('_', ' ')}
                  </span>
                )}
              </div>
            </Link>

            {/* Center Glass Link Pill (Flowstate nav style) */}
            <nav className="hidden lg:flex items-center gap-1 h-12 rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] backdrop-blur-md px-2 overflow-x-auto max-w-3xl">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path || (link.path !== '/' && location.pathname.startsWith(link.path));
                return (
                  <Link
                    key={link.name}
                    to={link.path}
                    className={`px-4 py-1.5 rounded-full text-sm sm:text-[15px] font-medium whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] shadow-2xs'
                        : 'text-[var(--body-muted)] hover:text-[var(--heading)]'
                    }`}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>

            {/* Right Action Icons, Theme Switch & Profile */}
            <div className="flex items-center gap-2">
              {user && (
                <button
                  onClick={() => setSearchModalOpen(true)}
                  className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-hairline)] transition"
                  title="Global Search (Ctrl+K)"
                >
                  <Search className="w-4.5 h-4.5" />
                </button>
              )}
              <LanguageToggle />
              <ThemeToggle compact />

              {/* Show cart only when logged in as student/teacher */}
              {user && ['student', 'teacher'].includes(user.role) && (
                <button
                  onClick={() => setIsCartOpen(true)}
                  className="relative p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-hairline)] transition"
                  title="Your Campus Cart"
                >
                  <ShoppingBag className="w-4.5 h-4.5" />
                  {totalItemsCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] text-[10px] font-bold rounded-full flex items-center justify-center">
                      {totalItemsCount}
                    </span>
                  )}
                </button>
              )}

              {/* Notifications Dropdown (Signed-in users only) */}
              {user && (
                <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setNotifDropdownOpen((prev) => !prev)}
                  className="relative p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] border border-transparent hover:border-[var(--border-hairline)] transition"
                  title="Campus Notifications"
                >
                  <Bell className="w-4.5 h-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-80 sm:w-96 bg-[var(--bg-surface)] rounded-2xl shadow-2xl border border-[var(--border-hairline)] overflow-hidden z-50 overlay-themed"
                    >
                      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-brand-400" />
                          <span className="text-sm font-bold">Campus Push Notifications</span>
                        </div>
                        {unreadCount > 0 && (
                          <button
                            onClick={markAllAsRead}
                            className="text-xs text-brand-300 hover:text-white underline transition"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-slate-400 text-sm">
                            No notifications right now. You're all caught up!
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n._id}
                              onClick={() => {
                                markAsRead(n._id);
                                if (n.link) navigate(n.link);
                                setNotifDropdownOpen(false);
                              }}
                              className={`p-3.5 hover:bg-slate-50 cursor-pointer transition flex items-start gap-3 ${
                                !n.isRead ? 'bg-indigo-50/40' : ''
                              }`}
                            >
                              <div className="w-2 h-2 rounded-full bg-brand-600 mt-1.5 shrink-0" />
                              <div className="flex-1">
                                <h4 className="text-xs font-bold text-slate-900">{n.title}</h4>
                                <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              )}

              {/* User Profile Pill & Dropdown */}
              {user ? (
                <div className="relative" ref={profileRef}>
                  <button
                    onClick={() => setProfileDropdownOpen((prev) => !prev)}
                    className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full bg-[var(--bg-elevated)] hover:opacity-90 border border-[var(--border-hairline)] transition"
                  >
                    <div className="w-7 h-7 rounded-full bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] flex items-center justify-center font-bold text-xs">
                      {user.name.charAt(0)}
                    </div>
                    <div className="text-left hidden md:block">
                      <p className="text-xs font-bold text-[var(--text-primary)] leading-tight truncate max-w-[90px]">
                        {user.name.split(' ')[0]}
                      </p>
                      <p className="text-[10px] font-mono text-[var(--text-muted)] uppercase leading-none">
                        {user.role.replace('_', ' ')}
                      </p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] ml-0.5" />
                  </button>

                  <AnimatePresence>
                    {profileDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-2 w-80 bg-[var(--bg-surface)] rounded-2xl shadow-2xl border border-[var(--border-hairline)] overflow-hidden z-50 p-2.5 overlay-themed"
                      >
                        <div className="p-3 bg-slate-900 text-white rounded-xl mb-2">
                          <p className="text-xs font-bold">{user.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                          <div className="mt-2 flex items-center justify-between">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white uppercase tracking-wider">
                              {user.role.replace('_', ' ')}
                            </span>
                            {user.canteenId && (
                              <span className="text-[10px] font-mono text-amber-300">
                                {user.canteenId}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Direct Role Portal Shortcut */}
                        <div className="space-y-0.5 text-xs font-medium text-slate-700">
                          <Link
                            to={getPortalHome()}
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 transition text-slate-900 font-semibold"
                          >
                            <Shield className="w-4 h-4 text-brand-600" />
                            <span>Go to Role Dashboard</span>
                          </Link>
                          <Link
                            to="/profile"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 transition"
                          >
                            <User className="w-4 h-4 text-slate-500" />
                            <span>User Profile & ID</span>
                          </Link>
                        </div>

                        {/* Role Switch Link (Password Protected) */}
                        <div className="mt-2 pt-2 border-t border-slate-100">
                          <Link
                            to="/login"
                            onClick={() => setProfileDropdownOpen(false)}
                            className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/5 hover:bg-slate-900/10 text-xs font-semibold text-slate-700 transition"
                          >
                            <span>🔒 Switch Role Dashboard</span>
                            <span className="text-indigo-600 font-bold">Sign In →</span>
                          </Link>
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-100">
                          <button
                            onClick={() => {
                              logout();
                              setProfileDropdownOpen(false);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 text-xs font-semibold transition"
                          >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center px-4 sm:px-5 h-9 sm:h-10 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap bg-[var(--action-inverse)] hover:opacity-85 text-[var(--action-inverse-fg)] transition shadow-xs"
                  >
                    Sign In
                  </Link>
                </div>
              )}

              {/* Mobile Hamburger Toggle */}
              <button
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="lg:hidden p-2 rounded-full text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-4 pt-2 pb-4 space-y-1 overflow-hidden"
            >
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-3 py-2 rounded-xl text-sm font-semibold ${
                    location.pathname === link.path
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  {link.name}
                </Link>
              ))}
              {!user && (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-xl text-sm font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)]"
                >
                  🔒 Admin / Password Login
                </Link>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <GlobalSearchModal isOpen={searchModalOpen} onClose={() => setSearchModalOpen(false)} />
    </>
  );
};

export default Navbar;
