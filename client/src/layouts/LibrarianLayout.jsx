import React, { useState } from 'react';
import { Outlet, Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LibrarianNavbar from '../components/admin-navbars/LibrarianNavbar';
import CampusLogo from '../components/CampusLogo';
import Ambient3DBackground from '../components/Ambient3DBackground';
import {
  LayoutDashboard,
  BookUp,
  RotateCcw,
  BookOpen,
  Library,
  Layers,
  FileText,
  AlertTriangle,
  History,
  Clock,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Repeat,
  X,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: null,
    items: [
      { label: 'Dashboard', path: '/librarian', exact: true, icon: LayoutDashboard },
    ],
  },
  {
    label: 'Circulation',
    items: [
      { label: 'Issue Books', path: '/librarian/issue-return?mode=ISSUE', matchPath: '/librarian/issue-return', matchMode: 'ISSUE', icon: BookUp },
      { label: 'Return Books', path: '/librarian/issue-return?mode=RETURN', matchPath: '/librarian/issue-return', matchMode: 'RETURN', icon: RotateCcw },
      { label: 'Issued Records', path: '/librarian/issued', icon: BookOpen },
    ],
  },
  {
    label: 'Library Management',
    items: [
      { label: 'Book Inventory', path: '/librarian/inventory', icon: Library },
      { label: 'Sections & Shelves', path: '/librarian/sections', icon: Layers },
      { label: 'College Journals', path: '/librarian/journals', icon: FileText },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { label: 'Overdue & Fines', path: '/librarian/overdue', icon: AlertTriangle },
      { label: 'Circulation Records', path: '/librarian/records', icon: History },
    ],
  },
  {
    label: 'Settings',
    items: [
      { label: 'Library Timings', path: '/librarian/timings', icon: Clock },
      { label: 'Librarian Profile', path: '/librarian/profile', icon: BookOpen },
    ],
  },
];

const LibrarianLayout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const checkIsActive = (item) => {
    if (item.matchPath) {
      if (location.pathname !== item.matchPath) return false;
      const currentMode = (searchParams.get('mode') || 'ISSUE').toUpperCase();
      return currentMode === item.matchMode;
    }
    if (item.exact) {
      return location.pathname === '/librarian' || location.pathname === '/librarian/dashboard';
    }
    return location.pathname === item.path;
  };

  const renderSidebarBody = (isMobile = false) => {
    const isSlim = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full min-h-0">
        {/* Top Brand + Nav Groups */}
        <div className="flex-1 min-h-0 p-3.5 space-y-5 overflow-y-auto">
          {/* Brand Row */}
          <div className="flex items-center justify-between gap-2 px-1">
            {!isSlim && (
              <Link
                to="/librarian"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 text-white min-w-0"
              >
                <CampusLogo className="w-8 h-8 shrink-0" />
                <span className="text-sm font-bold tracking-tight text-white truncate">
                  Campus+ Library
                </span>
              </Link>
            )}

            {isMobile ? (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white border border-slate-800 cursor-pointer"
                aria-label="Close Sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                className={`p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer ${
                  isSlim ? 'mx-auto' : ''
                }`}
                title={isSlim ? 'Expand Sidebar' : 'Collapse Sidebar'}
                aria-label={isSlim ? 'Expand Sidebar' : 'Collapse Sidebar'}
              >
                {isSlim ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
          </div>

          {/* Grouped Navigation */}
          <nav className="space-y-4">
            {NAV_GROUPS.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1">
                {group.label && !isSlim && (
                  <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </p>
                )}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = checkIsActive(item);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      title={isSlim ? item.label : undefined}
                      style={
                        active
                          ? {
                              backgroundColor: 'rgba(255, 255, 255, 0.14)',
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
                          className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r"
                          style={{ backgroundColor: 'var(--role-accent)' }}
                        />
                      )}
                      <Icon
                        style={active ? { color: 'var(--role-accent)' } : undefined}
                        className={`w-4 h-4 shrink-0 transition-colors ${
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

        {/* Bottom Librarian Profile + Controls */}
        <div
          className="shrink-0 p-3.5 border-t space-y-2.5"
          style={{
            backgroundColor: 'var(--role-sidebar-surface)',
            borderColor: 'var(--role-sidebar-border)',
          }}
        >
          {!isSlim && (
            <div
              className="flex items-center gap-2.5 p-2 rounded-lg bg-black/20 border"
              style={{ borderColor: 'var(--role-sidebar-border)' }}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0"
                style={{
                  backgroundColor: 'var(--role-primary)',
                  color: 'var(--role-primary-fg)',
                }}
              >
                {user?.name?.charAt(0) || 'L'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{user?.name || 'Librarian'}</p>
                <p
                  className="text-[10px] font-mono uppercase tracking-wider truncate"
                  style={{ color: 'var(--role-accent)' }}
                >
                  {user?.role || 'librarian'}
                </p>
              </div>
            </div>
          )}

          <div className={`flex items-center gap-2 ${isSlim ? 'flex-col' : ''}`}>
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="flex-1 w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-white border border-white/10 text-xs font-medium transition"
              title="Switch Role"
            >
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              {!isSlim && <span>Switch Role</span>}
            </Link>

            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 border border-rose-400/30 text-xs font-medium transition cursor-pointer ${
                isSlim ? 'w-full' : ''
              }`}
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="librarian-saas-shell relative min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Ambient3DBackground accent="purple" />
      {/* Desktop Fixed / Sticky Left Role-Themed Sidebar */}
      <aside
        style={{
          backgroundColor: 'var(--role-sidebar)',
          borderColor: 'var(--role-sidebar-border)',
        }}
        className={`librarian-sidebar relative z-20 hidden lg:block sticky top-0 h-screen shrink-0 backdrop-blur-xl border-r transition-all duration-200 select-none ${
          collapsed ? 'w-20' : 'w-72'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Drawer Overlay Sidebar */}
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
            className="librarian-sidebar w-64 h-full border-r shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {/* Right Column: Compact Top Header + Workspace */}
      <div className="relative z-10 flex-1 min-w-0 flex flex-col">
        <LibrarianNavbar onOpenMobileSidebar={() => setMobileOpen(true)} />
        <main className="librarian-workspace flex-1 p-4 sm:p-6 lg:p-8 bg-transparent">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default LibrarianLayout;
