import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UnauthorizedPage from '../pages/UnauthorizedPage';
import { Lock, LogIn, ArrowLeft } from 'lucide-react';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[var(--bg-canvas)]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[var(--accent-highlight)] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-[var(--text-muted)] font-mono font-medium">Verifying Campus+ Credentials...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 flowstate-ambient-bg">
        <div className="max-w-md w-full text-center space-y-6 flowstate-card p-8 sm:p-10">
          <div className="w-16 h-16 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--accent-highlight)] flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--body-muted)] text-[11px] font-medium">
              <Lock className="w-3 h-3 text-[var(--accent-highlight)]" />
              Dashboard Locked
            </div>
            <h1 className="text-2xl sm:text-3xl font-medium text-[var(--heading)] tracking-tight">
              Sign In to Unlock
            </h1>
            <p className="text-[var(--body-muted)] text-sm sm:text-base leading-relaxed">
              Campus dashboards and portal tools are locked in public view. Sign in with your Campus+ credentials to unlock this dashboard.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Link
              to="/login"
              state={{ from: location }}
              className="flowstate-pill-btn flex-1 px-5 py-2.5 text-xs gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In to Unlock</span>
            </Link>
            <Link
              to="/"
              className="flowstate-glass-btn px-5 py-2.5 text-xs gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const userRole = user.role === 'admin' ? 'super_admin' : user.role;
    const normalized = allowedRoles.map((r) => (r === 'admin' ? 'super_admin' : r));

    if (!normalized.includes(userRole)) {
      return <UnauthorizedPage />;
    }
  }

  return children;
};

export default ProtectedRoute;
