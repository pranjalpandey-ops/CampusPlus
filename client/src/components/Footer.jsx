import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import CampusLogo from './CampusLogo';
import { PhoneCall, ShieldAlert, Lock } from 'lucide-react';

const Footer = () => {
  const { user } = useAuth();

  return (
    <footer className="relative z-10 bg-[var(--hero-base)]/85 backdrop-blur-xl border-t border-[var(--glass-border)] mt-16 pt-14 pb-10 text-[var(--heading)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-10 border-b border-[var(--glass-border)]">
          {/* Brand Col */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5 text-[var(--on-media)]">
              <CampusLogo className="w-8 h-8" />
              <span className="text-xl font-medium tracking-tight text-[var(--heading)]">
                Campus+
              </span>
            </div>

            <p className="text-sm text-[var(--body-muted)] max-w-sm leading-relaxed">
              Your Campus. Connected. Smarter. Unified digital university operating system with role-isolated dashboards.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)]">
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs font-mono text-[var(--body-muted)]">
                  {user ? `session: ${user.role}` : 'public portal · dashboards locked'}
                </span>
              </div>
              <ThemeToggle />
            </div>
          </div>

          {/* Portal Links */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--heading)] mb-4">
              {user ? 'Campus Modules' : 'Public Portal'}
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--body-muted)]">
              <li>
                <Link to="/" className="hover:text-[var(--heading)] transition">Home</Link>
              </li>
              <li>
                <Link to="/updates" className="hover:text-[var(--heading)] transition">Campus Updates</Link>
              </li>
              <li>
                <Link to="/clubs" className="hover:text-[var(--heading)] transition">Student Clubs</Link>
              </li>
              {user && ['student', 'teacher'].includes(user.role) && (
                <>
                  <li>
                    <Link to="/library" className="hover:text-[var(--heading)] transition">Smart Library</Link>
                  </li>
                  {user.role === 'student' && (
                    <li>
                      <Link to="/canteen" className="hover:text-[var(--heading)] transition">Campus Dining</Link>
                    </li>
                  )}
                  <li>
                    <Link to="/events" className="hover:text-[var(--heading)] transition">Campus Events</Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Access & Dashboards */}
          <div>
            <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--heading)] mb-4">
              Access & Portals
            </h4>
            <ul className="space-y-2.5 text-sm text-[var(--body-muted)]">
              {user ? (
                <>
                  <li>
                    <Link to="/profile" className="hover:text-[var(--heading)] transition">Digital Campus ID</Link>
                  </li>
                  <li>
                    <Link to="/dashboard" className="hover:text-[var(--accent-highlight)] transition font-medium">
                      Open My Dashboard →
                    </Link>
                  </li>
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="hover:underline transition font-medium text-[var(--accent-highlight)]">
                      Explore Dashboards →
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="hover:text-[var(--heading)] transition">
                      Create Account
                    </Link>
                  </li>
                  <li className="flex items-center gap-1.5 text-xs text-[var(--body-muted)] opacity-80">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>6 Role Portals Protected</span>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Campus Safety SOS */}
          <div>
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-rose-500/25 space-y-2.5">
              <div className="flex items-center gap-2 text-rose-400 font-semibold text-xs uppercase tracking-wider">
                <ShieldAlert className="w-4 h-4" />
                <span>Campus Safety SOS</span>
              </div>
              <p className="text-xs text-[var(--body-muted)] leading-relaxed">
                24/7 Rapid Incident Command & Health Dispatch.
              </p>
              <a
                href="tel:4499"
                className="flex items-center justify-between px-3 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold transition"
              >
                <span className="flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Helpline</span>
                </span>
                <span className="font-mono bg-black/25 px-1.5 py-0.5 rounded text-[11px]">
                  4499
                </span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--body-muted)]">
          <p>© 2026 Campus+ Ecosystem. Built for modern connected campuses.</p>
          <div className="flex items-center gap-6">
            <a href="#core-features" className="hover:text-[var(--heading)] transition">Features</a>
            <a href="#about-campus" className="hover:text-[var(--heading)] transition">About</a>
            <Link to="/login" className="hover:text-[var(--heading)] transition">Portal</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
