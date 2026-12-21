import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, ArrowLeft, Lock, Home } from 'lucide-react';

const UnauthorizedPage = () => {
  const { user } = useAuth();

  const getHomeRoute = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'librarian':
        return '/librarian/dashboard';
      case 'canteen_owner':
        return '/canteen/dashboard';
      case 'club_admin':
        return '/club/dashboard';
      case 'club_sub_admin':
        return '/club-sub-admin/dashboard';
      case 'super_admin':
      case 'admin':
        return '/super-admin/dashboard';
      default:
        return '/';
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 flowstate-ambient-bg">
      <div className="max-w-md w-full text-center space-y-6 flowstate-card p-8 sm:p-10">
        <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 text-xs font-mono font-medium uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            403 • Access Denied
          </div>
          <h1 className="text-2xl font-medium text-[var(--heading)] tracking-tight">
            Access Restricted
          </h1>
          <p className="text-[var(--body-muted)] text-xs sm:text-sm leading-relaxed">
            Your current account role (<strong className="text-[var(--heading)] font-medium capitalize">{user?.role || 'Guest'}</strong>) doesn't have permission to open this page.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-left text-xs space-y-1.5 font-mono text-[var(--body-muted)]">
          <div><strong className="text-[var(--heading)]">User:</strong> {user?.name || 'Not signed in'}</div>
          <div><strong className="text-[var(--heading)]">Role:</strong> {user?.role || 'None'}</div>
          <div><strong className="text-[var(--heading)]">Access:</strong> Protected by account role</div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            to={getHomeRoute()}
            className="flowstate-pill-btn flex-1 px-4 py-2.5 text-xs gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Go to My Dashboard</span>
          </Link>
          <Link
            to="/"
            className="flowstate-glass-btn px-4 py-2.5 text-xs gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Campus Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default UnauthorizedPage;
