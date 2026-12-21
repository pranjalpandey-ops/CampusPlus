import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import FluidBackground from '../components/FluidBackground';
import Tilt3DCard from '../components/Tilt3DCard';
import {
  BookOpen,
  Utensils,
  Ticket,
  Rocket,
  CreditCard,
  Megaphone,
  BarChart3,
  ArrowRight,
  ArrowUpRight,
  ArrowDown,
  Clock,
  Users,
  Activity,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'framer-motion';

const FALLBACK_SCHEDULE = [
  { title: 'Technical Workshop', venue: 'Auditorium', clubName: 'IGNITE Club', startTime: '4:30 PM' },
  { title: 'DSA Problem Solving', venue: 'Seminar Hall', clubName: 'Coding Club', startTime: '5:30 PM' },
  { title: 'Football Practice', venue: 'Sports Ground', clubName: 'Sports Club', startTime: '7:00 PM' },
];

const FALLBACK_UPDATES = [
  { title: 'Campus Innovation Hackathon registrations open', category: 'Announcements', createdAt: null },
  { title: 'Central Library extended exam hours active', category: 'Notices', createdAt: null },
];

const FALLBACK_CLUBS = [
  { name: 'IGNITE Technical Club', category: 'Technical', membersCount: 420 },
  { name: 'ACM Student Chapter', category: 'Technical', membersCount: 315 },
];

const SIMPLE_FLOW_ROLES = [
  {
    id: 'student',
    name: 'Student',
    summary: 'View issued library books, download study notes, preorder food with pickup codes, and register for events.',
  },
  {
    id: 'teacher',
    name: 'Teacher',
    summary: 'Upload study notes for students, order from campus canteens, inspect club details & members, and browse journals.',
  },
  {
    id: 'canteen_owner',
    name: 'Canteen Owner',
    summary: 'Manage your outlet menu, today’s specials, live orders, and verify 6-digit student pickup codes.',
  },
  {
    id: 'librarian',
    name: 'Librarian',
    summary: 'Issue and return books, manage overdue fines, shelves and journals, and broadcast library hours.',
  },
  {
    id: 'club_admin',
    name: 'Club Admin',
    summary: 'Govern your club profile, manage member rosters and sub-admins, and post club updates.',
  },
  {
    id: 'super_admin',
    name: 'Super Admin',
    summary: 'Oversee users, libraries, canteens, clubs, audit logs, and broadcast campus-wide official updates.',
  },
];

function WordReveal({ text, baseDelay = 0.25, stagger = 0.075, duration = 0.65, yFrom = 22, className = '' }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <motion.span
            initial={{ opacity: 0, y: yFrom }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: baseDelay + idx * stagger,
              duration,
              ease: [0.33, 1, 0.68, 1],
            }}
            className={`inline-block ${className}`}
          >
            {word}
          </motion.span>
          {idx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </>
  );
}

export default function HomeDashboard() {
  const { user } = useAuth();
  const [selectedRole, setSelectedRole] = useState(SIMPLE_FLOW_ROLES[0].id);

  const [stats, setStats] = useState({
    booksCount: 2,
    activeOrders: 1,
    upcomingEventsCount: 2,
    clubsCount: 2,
    updatesCount: 2,
  });
  const [schedule, setSchedule] = useState(FALLBACK_SCHEDULE);
  const [updates, setUpdates] = useState(FALLBACK_UPDATES);
  const [clubs, setClubs] = useState(FALLBACK_CLUBS);

  const canViewEvents = user && ['student', 'teacher'].includes(user.role);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        const requests = [
          api.get('/updates').catch(() => null),
          api.get('/clubs').catch(() => null),
        ];

        if (user) {
          requests.push(api.get('/venues/schedule').catch(() => null));
          if (['student', 'teacher'].includes(user.role)) {
            requests.push(api.get('/library/my-books').catch(() => null));
            requests.push(api.get('/orders/my').catch(() => null));
            requests.push(api.get('/events').catch(() => null));
          }
        }

        const [updatesRes, clubsRes, venuesRes, booksRes, ordersRes, eventsRes] = await Promise.all(requests);
        if (!active) return;

        if (updatesRes?.data?.success && Array.isArray(updatesRes.data.updates)) {
          setUpdates(updatesRes.data.updates.slice(0, 3));
        }
        if (clubsRes?.data?.success && Array.isArray(clubsRes.data.clubs)) {
          setClubs(clubsRes.data.clubs.slice(0, 3));
        }
        if (venuesRes?.data?.success && Array.isArray(venuesRes.data.schedule) && venuesRes.data.schedule.length > 0) {
          setSchedule(venuesRes.data.schedule.slice(0, 3));
        }

        setStats((prev) => ({
          booksCount: booksRes?.data?.stats?.booksIssued ?? booksRes?.data?.activeBooks?.length ?? prev.booksCount,
          activeOrders: ordersRes?.data?.orders?.filter((o) => o.status !== 'COLLECTED' && o.status !== 'CANCELLED').length ?? prev.activeOrders,
          upcomingEventsCount: eventsRes?.data?.events?.length ?? prev.upcomingEventsCount,
          clubsCount: clubsRes?.data?.clubs?.length ?? prev.clubsCount,
          updatesCount: updatesRes?.data?.updates?.length ?? prev.updatesCount,
        }));
      } catch (err) {
        console.warn('Home load notice:', err.message);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, [user]);

  const getDashboardRoute = () => {
    if (!user) return '/login';
    switch (user.role) {
      case 'student':
        return '/student/dashboard';
      case 'teacher':
        return '/teacher/dashboard';
      case 'librarian':
        return '/librarian/dashboard';
      case 'canteen_owner':
        return '/canteen/dashboard';
      case 'club_admin':
        return '/club/dashboard';
      case 'super_admin':
      case 'admin':
        return '/super-admin/dashboard';
      default:
        return '/login';
    }
  };

  const dashboardRoute = getDashboardRoute();
  const activeFlowRole = SIMPLE_FLOW_ROLES.find((r) => r.id === selectedRole) || SIMPLE_FLOW_ROLES[0];

  const coreFeatures = [
    {
      emoji: '📚',
      title: 'Smart Library',
      desc: 'Borrow books, renew loans and reserve study spaces.',
      to: user?.role === 'librarian' ? '/librarian/dashboard' : '/library',
      icon: BookOpen,
    },
    {
      emoji: '🍔',
      title: 'Campus Dining',
      desc: 'Browse menus, preorder meals and track pickup.',
      to: user?.role === 'canteen_owner' ? '/canteen/dashboard' : '/canteen',
      icon: Utensils,
    },
    {
      emoji: '🎟️',
      title: 'Events & Hackathons',
      desc: 'Discover events, RSVP and reserve venues.',
      to: '/events',
      icon: Ticket,
    },
    {
      emoji: '🚀',
      title: 'Clubs & Communities',
      desc: 'Join student clubs instantly.',
      to: user?.role === 'club_admin' ? '/club/dashboard' : '/clubs',
      icon: Rocket,
    },
    {
      emoji: '🪪',
      title: 'Digital Campus ID',
      desc: 'Access QR credentials and meal credits.',
      to: '/profile',
      icon: CreditCard,
    },
    {
      emoji: '📢',
      title: 'Campus Updates',
      desc: 'Stay informed about important announcements.',
      to: '/updates',
      icon: Megaphone,
    },
    {
      emoji: '📊',
      title: 'Admin Console',
      desc: 'Manage campus services and analytics.',
      to: ['librarian', 'canteen_owner', 'club_admin', 'super_admin'].includes(user?.role)
        ? dashboardRoute
        : '/login',
      icon: BarChart3,
    },
  ];

  return (
    <div className="relative min-h-screen bg-[var(--hero-base)] text-[var(--heading)] overflow-x-clip">
      {/* Flowstate WebGL Fluid Ink Canvas + Radial Scrim */}
      <FluidBackground />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(115% 95% at 50% 46%, var(--scrim-strong) 0%, var(--scrim-strong) 24%, var(--scrim) 52%, var(--scrim-soft) 100%)',
        }}
      />

      {/* ============================================================
          1. FLOWSTATE CENTERED HERO
          ============================================================ */}
      <section className="relative z-10 min-h-[calc(100vh-64px)] flex flex-col items-center justify-center text-center max-w-5xl mx-auto py-16 px-5 sm:px-8">
        <div className="flex flex-col items-center space-y-6">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.6, ease: [0.2, 0, 0, 1] }}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] backdrop-blur-md px-4 py-1.5 text-xs sm:text-sm font-medium text-[var(--body-muted)]"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Unified Digital Campus Platform</span>
          </motion.p>

          <h1 className="max-w-4xl text-4xl sm:text-6xl lg:text-7xl font-medium leading-[1.08] tracking-[-0.02em] text-[var(--heading)]">
            <WordReveal text="Your Campus." baseDelay={0.28} />{' '}
            <span className="bg-gradient-to-r from-cyan-400 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              <WordReveal text="Connected. Smarter." baseDelay={0.44} />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.62, duration: 0.6, ease: [0.2, 0, 0, 1] }}
            className="max-w-2xl text-base sm:text-lg lg:text-xl text-[var(--body-muted)] leading-relaxed"
          >
            <WordReveal
              text="Explore smart libraries, canteen preorders, campus events, study notes, and student clubs in one unified platform."
              baseDelay={0.62}
              stagger={0.03}
              duration={0.5}
              yFrom={10}
            />
          </motion.p>

          {/* Primary & Secondary Flowstate Pill Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.6, ease: [0.2, 0, 0, 1] }}
            className="flex flex-wrap items-center justify-center gap-3.5 pt-2"
          >
            <Link
              to={dashboardRoute}
              className="flowstate-pill-btn h-12 px-7 text-sm sm:text-base gap-2 shadow-lg"
            >
              <span>Explore Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#core-features"
              className="flowstate-glass-btn h-12 px-7 text-sm sm:text-base gap-2"
            >
              <span>Discover Features</span>
              <ArrowDown className="w-4 h-4" />
            </a>
          </motion.div>

          {/* Quick Verified Status Links */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.6 }}
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-[var(--body-muted)] pt-2"
          >
            <Link to="/updates" className="hover:text-cyan-400 transition font-medium">
              {stats.updatesCount} Official Updates
            </Link>
            <span aria-hidden="true">·</span>
            <Link to="/clubs" className="hover:text-violet-400 transition font-medium">
              {stats.clubsCount} Active Clubs
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ============================================================
          MAIN CONTENT BELOW HERO
          ============================================================ */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-20 space-y-20">

        {/* ============================================================
            CORE FEATURES
            ============================================================ */}
        <motion.section
          id="core-features"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="scroll-mt-24 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[var(--glass-border)] pb-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-highlight)]">
                Ecosystem Modules
              </span>
              <h2 className="text-2xl sm:text-4xl font-medium tracking-tight text-[var(--heading)] mt-1">
                Core Campus+ Features
              </h2>
            </div>
            <Link
              to={dashboardRoute}
              className="text-sm font-medium text-[var(--accent-highlight)] hover:underline inline-flex items-center gap-1"
            >
              <span>{user ? 'Open Dashboard' : 'Explore Dashboard'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {coreFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <Link key={feat.title} to={feat.to} className="block group">
                  <Tilt3DCard glowColor="var(--accent-glow)" className="p-6 h-full flowstate-card">
                    <div className="flex flex-col justify-between h-full space-y-5">
                      <div className="flex items-center justify-between">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500/20 via-violet-500/20 to-cyan-400/20 border border-[var(--glass-border)] flex items-center justify-center text-[var(--accent-highlight)]">
                          <Icon className="w-5 h-5" />
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[var(--body-muted)] group-hover:text-[var(--heading)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-lg font-medium text-[var(--heading)] flex items-center gap-2">
                          <span aria-hidden="true">{feat.emoji}</span>
                          <span>{feat.title}</span>
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--body-muted)] leading-relaxed">
                          {feat.desc}
                        </p>
                      </div>
                    </div>
                  </Tilt3DCard>
                </Link>
              );
            })}
          </div>
        </motion.section>

        {/* ============================================================
            4. ABOUT CAMPUS+ & SIMPLE ROLE WORKFLOW
            ============================================================ */}
        <motion.section
          id="about-campus"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="scroll-mt-24 flowstate-card p-6 sm:p-10 space-y-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b border-[var(--glass-border)] pb-8">
            <div className="lg:col-span-7 space-y-3">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-highlight)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>About Campus+</span>
              </span>
              <h2 className="text-2xl sm:text-3xl font-medium tracking-tight text-[var(--heading)]">
                Built to Connect Every Role on Campus
              </h2>
              <p className="text-sm sm:text-base text-[var(--body-muted)] leading-relaxed">
                Campus+ unifies student services, dining outlets, library circulation, campus events, clubs, and administrative oversight into one secure ecosystem. Guests can explore public updates and clubs right away, while each member unlocks an isolated role-specific workspace upon sign-in.
              </p>
            </div>

            {/* Clean 3-Step Visual Flowchart */}
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3">
              {[
                { step: '01', title: 'Explore Public Portal', sub: 'Browse Updates & Clubs' },
                { step: '02', title: 'Sign In by Role', sub: '1-Click Demo or Credentials' },
                { step: '03', title: 'Open Your Dashboard', sub: 'Use your dedicated campus tools' },
              ].map((s, i) => (
                <div key={s.step} className="flex items-center gap-3">
                  <div className="flex-1 p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--accent-highlight)] shrink-0">
                      {s.step}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-[var(--heading)]">{s.title}</p>
                      <p className="text-xs text-[var(--body-muted)]">{s.sub}</p>
                    </div>
                  </div>
                  {i < 2 && <ArrowDown className="w-4 h-4 text-[var(--accent-highlight)] hidden lg:block shrink-0" />}
                </div>
              ))}
            </div>
          </div>

          {/* Interactive 6 Role Selector */}
          <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--body-muted)]">
                Select a Role to Preview Dashboard Scope
              </span>
              <Link to="/login" className="text-xs sm:text-sm font-medium text-[var(--accent-highlight)] hover:underline inline-flex items-center gap-1">
                <span>Try 1-Click Demo Login</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {SIMPLE_FLOW_ROLES.map((r) => {
                const isSelected = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`px-4 py-3 rounded-2xl border text-sm font-medium transition cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] border-transparent shadow-sm'
                        : 'bg-[var(--bg-elevated)] text-[var(--heading)] border-[var(--glass-border)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm sm:text-base text-[var(--heading)]">
                <span className="font-medium text-[var(--accent-highlight)]">{activeFlowRole.name}: </span>
                <span className="text-[var(--body-muted)]">{activeFlowRole.summary}</span>
              </p>
              <Link
                to="/login"
                className="text-xs sm:text-sm font-medium text-[var(--accent-highlight)] hover:underline shrink-0 inline-flex items-center gap-1"
              >
                <span>Sign In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </motion.section>

        {/* ============================================================
            5. LIVE CLUBS / SCHEDULE & OFFICIAL UPDATES FEED
            ============================================================ */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 flowstate-card p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--glass-border)]">
              <div className="flex items-center gap-2.5">
                {user ? (
                  <Activity className="w-5 h-5 text-[var(--accent-highlight)]" />
                ) : (
                  <Users className="w-5 h-5 text-[var(--accent-highlight)]" />
                )}
                <h3 className="text-lg font-medium text-[var(--heading)] tracking-tight">
                  {user ? 'Today on Campus' : 'Featured Student Clubs'}
                </h3>
              </div>
              <Link
                to={user ? (canViewEvents ? '/events' : '/clubs') : '/clubs'}
                className="text-sm font-medium text-[var(--body-muted)] hover:text-[var(--heading)] transition"
              >
                {user ? 'View Schedule →' : 'Explore All →'}
              </Link>
            </div>

            {user ? (
              <div className="divide-y divide-[var(--glass-border)]">
                {schedule.map((item, idx) => (
                  <div
                    key={item._id || idx}
                    className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-base font-medium text-[var(--heading)] truncate">
                        {item.title || item.eventName || 'Campus Session'}
                      </p>
                      <p className="text-sm text-[var(--body-muted)] mt-0.5 truncate">
                        {item.venue || 'Main Campus'} · {item.clubName || 'Campus Guild'}
                      </p>
                    </div>
                    <span className="shrink-0 px-3 py-1 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--heading)] text-xs font-mono">
                      {item.startTime || item.timeSlot || '4:30 PM'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="divide-y divide-[var(--glass-border)]">
                {clubs.map((club, idx) => (
                  <Link
                    key={club._id || idx}
                    to={`/clubs/${club.slug || club._id}`}
                    className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4 group"
                  >
                    <div className="min-w-0">
                      <p className="text-base font-medium text-[var(--heading)] group-hover:text-[var(--accent-highlight)] transition truncate">
                        {club.name}
                      </p>
                      <p className="text-sm text-[var(--body-muted)] mt-0.5 truncate">
                        {club.category || 'Student Guild'} · {club.membersCount || 120} members
                      </p>
                    </div>
                    <span className="shrink-0 px-3 py-1 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--body-muted)] text-xs font-mono">
                      Open
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 flowstate-card p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--glass-border)]">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-[var(--accent-highlight)]" />
                <h3 className="text-lg font-medium text-[var(--heading)] tracking-tight">
                  Campus Updates
                </h3>
              </div>
              <Link to="/updates" className="text-sm font-medium text-[var(--body-muted)] hover:text-[var(--heading)] transition">
                All Bulletins →
              </Link>
            </div>

            <div className="divide-y divide-[var(--glass-border)]">
              {updates.map((up, idx) => (
                <Link
                  key={up._id || idx}
                  to="/updates"
                  className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-3 group"
                >
                  <div className="min-w-0">
                    <p className="text-base font-medium text-[var(--heading)] group-hover:text-[var(--accent-highlight)] transition truncate">
                      {up.title}
                    </p>
                    <p className="text-xs font-mono text-[var(--body-muted)] mt-0.5 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {up.createdAt
                          ? new Date(up.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                          : 'Today'}
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 px-3 py-1 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--body-muted)] text-xs font-mono">
                    {up.category || 'Notice'}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            6. FINAL CALL TO ACTION BANNER
            ============================================================ */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6 }}
          className="flowstate-card p-8 sm:p-12 text-center space-y-6 relative overflow-hidden"
        >
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(60% 90% at 50% 0%, rgba(59, 130, 246, 0.16), rgba(139, 92, 246, 0.12) 45%, transparent 80%)',
            }}
          />
          <div className="relative z-10 max-w-2xl mx-auto space-y-4">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-highlight)]">
              Ready to Connect
            </span>
            <h2 className="text-3xl sm:text-4xl font-medium tracking-tight text-[var(--heading)]">
              Step Into Your Digital Campus
            </h2>
            <p className="text-sm sm:text-base text-[var(--body-muted)] leading-relaxed">
              Sign in as a Student, Teacher, Canteen Owner, Librarian, Club Admin, or Super Admin — or explore public campus clubs and announcements right away.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link to={dashboardRoute} className="flowstate-pill-btn h-12 px-7 text-sm sm:text-base gap-2">
                <span>Explore Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/clubs" className="flowstate-glass-btn h-12 px-7 text-sm sm:text-base">
                Browse Student Clubs
              </Link>
            </div>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
