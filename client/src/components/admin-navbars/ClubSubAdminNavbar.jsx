import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle';
import LanguageToggle from '../LanguageToggle';
import {
  ShieldCheck,
  ChevronDown,
  LogOut,
  CheckCircle,
} from 'lucide-react';

export default function ClubSubAdminNavbar() {
  const { user, logout, switchDemoRole } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const clubTitle = user?.clubName || 'Robotics & Automation Society';

  const demoRoles = [
    { label: 'Club Sub-Admin (Rohan)', role: 'club_sub_admin', path: '/club-sub-admin' },
    { label: 'Club Lead (Priya)', role: 'club_admin', path: '/club' },
    { label: 'Student (Aarav)', role: 'student', path: '/student/dashboard' },
    { label: 'Faculty (Prof. Verma)', role: 'teacher', path: '/teacher/dashboard' },
    { label: 'Librarian (Sumantha)', role: 'librarian', path: '/librarian' },
    { label: 'Main Canteen (Jagdish)', role: 'canteen_main', path: '/canteen/dashboard' },
    { label: 'Super Admin (HQ)', role: 'super_admin', path: '/super-admin' },
  ];

  const handleRoleSwitch = async (r) => {
    await switchDemoRole(r.role);
    setProfileOpen(false);
    navigate(r.path);
  };

  return (
    <header className="sticky top-0 z-40 h-14 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 text-white px-4 sm:px-6 flex items-center justify-between gap-3">
      <Link to="/club-sub-admin" className="flex items-center gap-2.5 group min-w-0">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-indigo-600 flex items-center justify-center shadow-sm">
          <ShieldCheck className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm sm:text-base font-bold tracking-tight text-white truncate">
          {clubTitle}
        </span>
      </Link>

      <div className="flex items-center gap-2.5">
        <LanguageToggle />
        <ThemeToggle compact />

        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 transition text-left cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-pink-600 flex items-center justify-center font-bold text-white text-xs">
              {user?.name?.charAt(0) || 'S'}
            </div>
            <div className="hidden lg:block">
              <p className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                {user?.name?.split(' ')[0] || 'Sub-Admin'}
              </p>
              <p className="text-[10px] text-slate-400 font-medium leading-none">
                Club Sub-Admin
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3 z-50">
              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 mb-2.5">
                <p className="text-xs font-bold text-white">{user?.name || 'Rohan Deshmukh'}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email || 'rohan.sub@campusplus.edu'}</p>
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
                        user?.role === r.role ? 'bg-pink-600 text-white' : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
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
