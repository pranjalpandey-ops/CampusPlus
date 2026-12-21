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

const AdminSidebar = ({ title, subtitle, badge, badgeColor = 'indigo', navItems }) => {
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();

  const getBadgeStyle = () => {
    switch (badgeColor) {
      case 'rose':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      case 'orange':
        return 'bg-orange-500/20 text-orange-300 border-orange-500/30';
      case 'violet':
        return 'bg-violet-500/20 text-violet-300 border-violet-500/30';
      case 'purple':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'emerald':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'blue':
      default:
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    }
  };

  return (
    <aside
      className={`admin-sidebar-dark sticky top-14 h-[calc(100vh-56px)] bg-[#070C1B]/95 backdrop-blur-xl text-slate-100 border-r border-slate-800/80 transition-all duration-300 flex flex-col justify-between shrink-0 select-none overflow-hidden ${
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
            className="p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition cursor-pointer mx-auto"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {!collapsed && (
          <div className="bg-slate-900/80 rounded-2xl p-3 border border-slate-800/80 space-y-1">
            <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${getBadgeStyle()}`}>
              <ShieldCheck className="w-3 h-3" />
              {badge}
            </div>
            <h3 className="text-sm font-bold text-white truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-slate-400 truncate">{subtitle}</p>}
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
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-500/15 text-cyan-300 border border-blue-400/30 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
                  } ${collapsed ? 'justify-center px-0' : ''}`
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
                {!collapsed && item.badge && (
                  <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Pinned Bottom User Profile & Logout Footer (Always Visible Without Scrolling) */}
      <div className="p-3 border-t border-slate-800/90 space-y-2.5 bg-slate-950/95 shrink-0">
        {!collapsed && user && (
          <div className="flex items-center gap-2.5 bg-slate-900/60 p-2 rounded-xl border border-slate-800">
            <img
              src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
              alt={user.name}
              className="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-700 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-white truncate">{user.name}</h4>
              <p className="text-[10px] font-mono text-slate-400 truncate uppercase">{user.role?.replace('_', ' ')}</p>
            </div>
          </div>
        )}

        <div className={`flex items-center gap-2 ${collapsed ? 'flex-col' : ''}`}>
          <Link
            to="/login"
            className="flex-1 py-2 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 border border-slate-800"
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
            className="flex-1 py-2 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer"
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
