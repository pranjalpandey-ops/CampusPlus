import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle';
import LanguageToggle from '../LanguageToggle';
import { Award, ChevronDown, LogOut, CheckCircle } from 'lucide-react';

export default function ClubAdminNavbar() {
  const { user, logout, switchDemoRole } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const clubTitle = user?.clubName || 'Robotics & Automation Society';

  const demoRoles = [
    { label: 'Club Lead (Priya)', role: 'club_admin', color: 'bg-purple-600', path: '/club' },
    { label: 'Club Sub-Admin (Rohan)', role: 'club_sub_admin', color: 'bg-pink-600', path: '/club-sub-admin' },
    { label: 'Student (Aarav)', role: 'student', color: 'bg-blue-600', path: '/' },
    { label: 'Faculty (Prof. Verma)', role: 'teacher', color: 'bg-indigo-600', path: '/' },
    { label: 'Librarian (Sumantha)', role: 'librarian', color: 'bg-cyan-600', path: '/librarian' },
    { label: 'Main Canteen (Jagdish)', role: 'canteen_main', color: 'bg-amber-600', path: '/canteen/dashboard' },
    { label: 'Super Admin (HQ)', role: 'super_admin', color: 'bg-red-600', path: '/super-admin' },
  ];

  const handleRoleSwitch = async (r) => {
    await switchDemoRole(r.role);
    setProfileOpen(false);
    navigate(r.path);
  };

  return (
    <header
      className="sticky top-0 z-40 backdrop-blur-md border-b text-white shadow-xl"
      style={{ backgroundColor: 'var(--role-sidebar, #500724)', borderColor: 'var(--role-sidebar-border, rgba(214,185,140,0.22))' }}
    >
      {/* Top Brand & Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand & Club Identifier */}
          <div className="flex items-center gap-3">
            <Link to="/club" className="flex items-center gap-2.5 group">
              <div
                className="w-10 h-10 rounded-2xl p-0.5 shadow-md group-hover:scale-105 transition-transform flex items-center justify-center"
                style={{ backgroundColor: 'var(--role-primary, #9F1239)', color: 'var(--role-primary-fg, #FFFFFF)' }}
              >
                <Award className="w-5 h-5" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-white block leading-tight">
                  Campus<span style={{ color: 'var(--role-accent, #D6B98C)' }}>+</span>
                </span>
                <p className="text-[11px] font-medium truncate max-w-[200px] sm:max-w-none" style={{ color: 'var(--role-accent, #D6B98C)' }}>
                  {clubTitle}
                </p>
              </div>
            </Link>
          </div>

          {/* Right Tools & Lead Profile */}
          <div className="flex items-center gap-2.5">
            <LanguageToggle />
            <ThemeToggle compact />

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-2xl border transition text-left hover:opacity-90 cursor-pointer"
                style={{ backgroundColor: 'var(--role-sidebar-surface, #6B0E34)', borderColor: 'var(--role-sidebar-border, rgba(214,185,140,0.22))' }}
              >
                <div
                  className="w-7 h-7 rounded-xl flex items-center justify-center font-bold text-xs"
                  style={{ backgroundColor: 'var(--role-primary, #9F1239)', color: 'var(--role-primary-fg, #FFFFFF)' }}
                >
                  {user?.name?.charAt(0) || 'C'}
                </div>
                <div className="hidden lg:block">
                  <p className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                    {user?.name?.split(' ')[0] || 'Lead'}
                  </p>
                  <p className="text-[10px] font-semibold leading-none" style={{ color: 'var(--role-accent, #D6B98C)' }}>
                    Club Admin
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300 ml-0.5" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3 z-50 animate-fade-in">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 mb-2.5">
                    <p className="text-xs font-bold text-white">{user?.name || 'Club Lead'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email || 'priya.sharma@campusplus.edu'}</p>
                  </div>

                  {/* Role Switcher */}
                  <div className="pt-2 border-t border-slate-800">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Switch Demo Role
                    </p>
                    <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-1">
                      {demoRoles.map((r) => (
                        <button
                          key={r.role}
                          onClick={() => handleRoleSwitch(r)}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition flex items-center justify-between ${
                            user?.role === r.role ? 'bg-purple-600 text-white' : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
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
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold transition"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
