import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CampusLogo from '../components/CampusLogo';
import {
  LogOut,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Repeat,
} from 'lucide-react';

const AdminSidebar = ({ title, subtitle, badge, navItems }) => {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  return (
    <aside
      style={{
        backgroundColor: 'var(--role-sidebar)',
        borderColor: 'var(--role-sidebar-border)',
      }}
      className={`admin-sidebar-dark sticky top-14 h-[calc(100vh-56px)] backdrop-blur-xl text-slate-100 border-r transition-all duration-300 flex flex-col justify-between shrink-0 select-none overflow-hidden ${
        collapsed ? 'w-20' : 'w-68'
      }`}
    >
      {/* Top & Scrollable Nav Section */}
      <div className="p-3.5 space-y-3.5 flex-1 overflow-y-auto">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <Link to="/" className="flex items-center gap-2.5 group text-white min-w-0">
              <CampusLogo className="w-7 h-7 shrink-0" />
              <span className="text-sm font-semibold tracking-tight text-white truncate">
                Campus+
              </span>
            </Link>
          )}

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white/80 hover:text-white border border-white/10 transition cursor-pointer mx-auto"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {!collapsed && (
          <div
            className="rounded-2xl p-3 border bg-black/20 space-y-1"
            style={{ borderColor: 'var(--role-sidebar-border)' }}
          >
            <div
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
              style={{
                backgroundColor: 'rgba(255,255,255,0.10)',
                color: 'var(--role-accent)',
                borderColor: 'var(--role-sidebar-border)',
              }}
            >
              <ShieldCheck className="w-3 h-3" />
              {badge}
            </div>
            <h3 className="text-sm font-bold text-white truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-white/70 truncate">{subtitle}</p>}
          </div>
        )}

        <nav className="space-y-1">
          {navItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={idx}
                to={item.path}
                end={item.exact}
                style={({ isActive }) =>
                  isActive
                    ? {
                        backgroundColor: 'rgba(255, 255, 255, 0.14)',
                        borderColor: 'var(--role-accent)',
                        color: '#FFFFFF',
                      }
                    : undefined
                }
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all border ${
                    isActive
                      ? 'shadow-sm'
                      : 'text-white/75 hover:text-white hover:bg-white/[0.08] border-transparent'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    {isActive && !collapsed && (
                      <span
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r"
                        style={{ backgroundColor: 'var(--role-accent)' }}
                      />
                    )}
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={isActive ? { color: 'var(--role-accent)' } : undefined}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                    {!collapsed && item.badge && (
                      <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/10 text-white">
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Pinned Bottom User Profile & Logout Footer */}
      <div
        className="p-3 border-t space-y-2.5 shrink-0"
        style={{
          backgroundColor: 'var(--role-sidebar-surface)',
          borderColor: 'var(--role-sidebar-border)',
        }}
      >
        {!collapsed && user && (
          <div
            className="flex items-center gap-2.5 bg-black/20 p-2 rounded-xl border"
            style={{ borderColor: 'var(--role-sidebar-border)' }}
          >
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
              alt={user.name}
              className="w-8 h-8 rounded-lg object-cover ring-1 ring-white/20 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-white truncate">{user.name}</h4>
              <p
                className="text-[10px] font-mono truncate uppercase"
                style={{ color: 'var(--role-accent)' }}
              >
                {user.role?.replace('_', ' ')}
              </p>
            </div>
          </div>
        )}

        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <Link
            to="/login"
            className="flex-1 py-2 px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 border border-white/10"
            title="Switch Role Dashboard"
          >
            <Repeat className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Switch</span>}
          </Link>

          <button
            type="button"
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex-1 py-2 px-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 border border-rose-400/30 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
