import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle';
import LanguageToggle from '../LanguageToggle';
import {
  ShieldAlert,
  ChevronDown,
  LogOut,
  CheckCircle,
  Send,
} from 'lucide-react';

export default function SuperAdminNavbar() {
  const { user, logout, switchDemoRole } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const demoRoles = [
    { label: 'Super Admin (HQ)', role: 'super_admin', path: '/super-admin' },
    { label: 'Student (Aarav)', role: 'student', path: '/student/dashboard' },
    { label: 'Faculty (Prof. Verma)', role: 'teacher', path: '/teacher/dashboard' },
    { label: 'Librarian (Sumantha)', role: 'librarian', path: '/librarian' },
    { label: 'Main Canteen (Jagdish)', role: 'canteen_main', path: '/canteen/dashboard' },
    { label: 'CCD Lounge (Kavita)', role: 'canteen_ccd', path: '/canteen/dashboard' },
    { label: 'Club Lead (Priya)', role: 'club_admin', path: '/club' },
  ];

  const handleRoleSwitch = async (r) => {
    await switchDemoRole(r.role);
    setProfileOpen(false);
    navigate(r.path);
  };

  return (
    <header
      className="sticky top-0 z-40 h-14 backdrop-blur-md border-b text-white px-4 sm:px-6 flex items-center justify-between gap-3"
      style={{ backgroundColor: 'var(--role-sidebar, #09090B)', borderColor: 'var(--role-sidebar-border, #27272A)' }}
    >
      {/* Compact Portal Identifier */}
      <Link to="/super-admin" className="flex items-center gap-2.5 group min-w-0">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shadow-sm"
          style={{ backgroundColor: 'var(--role-primary, #A855F7)', color: 'var(--role-primary-fg, #FFFFFF)' }}
        >
          <ShieldAlert className="w-4 h-4" />
        </div>
        <span className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
          Campus<span style={{ color: 'var(--role-accent, #22D3EE)' }}>+</span> Admin
        </span>
      </Link>

      {/* Right Tools & Super Admin Profile */}
      <div className="flex items-center gap-2.5">
        <Link
          to="/super-admin/updates"
          className="hidden md:inline-flex px-3 py-1.5 rounded-xl text-xs font-semibold transition items-center gap-1.5 hover:opacity-90"
          style={{ backgroundColor: 'var(--role-primary, #A855F7)', color: 'var(--role-primary-fg, #FFFFFF)' }}
        >
          <Send className="w-3.5 h-3.5" />
          <span>Broadcast Update</span>
        </Link>

        <LanguageToggle />
        <ThemeToggle compact />

        {/* Profile Dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border transition text-left cursor-pointer hover:opacity-90"
            style={{ backgroundColor: 'var(--role-sidebar-surface, #18181B)', borderColor: 'var(--role-sidebar-border, #27272A)' }}
          >
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs"
              style={{ backgroundColor: 'var(--role-primary, #A855F7)', color: 'var(--role-primary-fg, #FFFFFF)' }}
            >
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                {user?.name?.split(' ')[0] || 'Super Admin'}
              </p>
              <p className="text-[10px] font-medium leading-none" style={{ color: 'var(--role-accent, #22D3EE)' }}>
                Super Admin
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-300 ml-0.5" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3 z-50">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 mb-2.5">
                <p className="text-xs font-bold text-white">{user?.name || 'System Super Admin'}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email || 'admin@campusplus.edu'}</p>
              </div>

              <div className="pt-2 border-t border-slate-800">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Switch Demo Role
                </p>
                <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-1">
                  {demoRoles.map((r) => (
                    <button
                      key={r.role}
                      onClick={() => handleRoleSwitch(r)}
                      className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition flex items-center justify-between cursor-pointer ${
                        user?.role === r.role ? 'bg-red-600 text-white' : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span>{r.label}</span>
                      {user?.role === r.role && <CheckCircle className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-slate-800">
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
