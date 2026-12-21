import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ThemeToggle from '../ThemeToggle';
import LanguageToggle from '../LanguageToggle';
import { 
  UtensilsCrossed, ChevronDown, LogOut, CheckCircle, KeyRound 
} from 'lucide-react';

export default function CanteenNavbar() {
  const { user, logout, switchDemoRole } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const canteenDisplayName = user?.canteenName || 
    (user?.canteenId === 'ccd-lounge' ? 'CCD Student Lounge' :
     user?.canteenId === 'juice-corner' ? 'Pure Juice & Health Bar' :
     user?.canteenId === 'food-court' ? 'Global Food Court Pavilion' :
     'Main Campus Canteen');

  const demoRoles = [
    { label: 'Main Canteen (Jagdish)', role: 'canteen_main', color: 'bg-amber-600', path: '/canteen/dashboard' },
    { label: 'CCD Lounge (Kavita)', role: 'canteen_ccd', color: 'bg-orange-600', path: '/canteen/dashboard' },
    { label: 'Juice Bar (Ramesh)', role: 'canteen_juice', color: 'bg-lime-600', path: '/canteen/dashboard' },
    { label: 'Food Court (Vikram)', role: 'canteen_foodcourt', color: 'bg-yellow-600', path: '/canteen/dashboard' },
    { label: 'Student (Aarav)', role: 'student', color: 'bg-blue-600', path: '/' },
    { label: 'Faculty (Prof. Verma)', role: 'teacher', color: 'bg-indigo-600', path: '/' },
    { label: 'Librarian (Sumantha)', role: 'librarian', color: 'bg-cyan-600', path: '/librarian' },
    { label: 'Club Lead (Priya)', role: 'club_admin', color: 'bg-purple-600', path: '/club' },
    { label: 'Super Admin (HQ)', role: 'super_admin', color: 'bg-red-600', path: '/super-admin' },
  ];

  const handleRoleSwitch = async (r) => {
    await switchDemoRole(r.role);
    setProfileOpen(false);
    navigate(r.path);
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-amber-500/20 text-white shadow-xl">
      {/* Top Brand & Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          
          {/* Brand & Outlet Identifier */}
          <div className="flex items-center gap-3">
            <Link to="/canteen/dashboard" className="flex items-center gap-2.5 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 p-0.5 shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="notranslate text-base font-extrabold tracking-tight text-white block leading-tight">
                  Campus<span className="text-amber-400">+</span> Dining
                </span>
                <p className="text-[11px] text-amber-300/80 font-medium truncate max-w-[200px] sm:max-w-none">
                  {canteenDisplayName}
                </p>
              </div>
            </Link>
          </div>

          {/* Right Tools & Vendor Profile */}
          <div className="flex items-center gap-2.5">
            <Link
              to="/canteen/verify"
              className="hidden md:flex px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition items-center gap-1.5 shadow-md shadow-amber-500/20"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Verify 6-Digit Code</span>
            </Link>
            <LanguageToggle />
            <ThemeToggle compact />

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-amber-500/30 transition text-left"
              >
                <div className="w-7 h-7 rounded-xl bg-amber-600 flex items-center justify-center font-bold text-white text-xs">
                  {user?.name?.charAt(0) || 'C'}
                </div>
                <div className="hidden lg:block">
                  <p className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                    {user?.name?.split(' ')[0] || 'Vendor'}
                  </p>
                  <p className="text-[10px] text-amber-400 font-semibold leading-none">
                    Canteen Owner
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-3 z-50 animate-fade-in">
                  <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 mb-2.5">
                    <p className="text-xs font-bold text-white">{user?.name || 'Canteen Vendor'}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user?.email || 'canteen.main@campusplus.edu'}</p>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-mono">
                      <span className="px-2 py-0.5 rounded-full font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        {user?.canteenId || 'main-canteen'}
                      </span>
                      <span className="text-emerald-400 font-bold">SETTLEMENT OK</span>
                    </div>
                  </div>

                  {/* 1-Click Role Switcher */}
                  <div className="pt-2 border-t border-slate-800">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center justify-between">
                      <span>Switch Demo Role</span>
                      <span className="text-[9px] text-amber-400">All 4 Outlets</span>
                    </p>
                    <div className="grid grid-cols-1 gap-1 max-h-48 overflow-y-auto pr-1">
                      {demoRoles.map((r) => (
                        <button
                          key={r.role}
                          onClick={() => handleRoleSwitch(r)}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-xs font-semibold text-left transition flex items-center justify-between ${
                            user?.role === r.role ? 'bg-amber-600 text-white' : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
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
