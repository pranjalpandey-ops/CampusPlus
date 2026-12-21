import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import AnimatedCounter from '../../components/AnimatedCounter';
import LiquidCopyButton from '../../components/LiquidCopyButton';
import DashboardCalendar from '../../components/DashboardCalendar';
import PageTransition from '../../components/PageTransition';
import {
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  BookOpen,
  Utensils,
  Calendar,
  Award,
  Clock,
  ArrowRight,
  KeyRound,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  PieChart as PieChartIcon,
  FileText,
  BellRing,
  GraduationCap,
} from 'lucide-react';

const DINING_PIE_COLORS = ['#F97316', '#FB923C', '#3B82F6', '#8B5CF6', '#10B981'];

const ORDER_STEPS = ['PLACED', 'CONFIRMED', 'PREPARING', 'READY'];

const getGreeting = () => {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good Morning';
  if (hr < 17) return 'Good Afternoon';
  return 'Good Evening';
};

const ChartTooltip = ({ active, payload, label, currency = false }) => {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  return (
    <div className="rounded-xl bg-[#090F21]/95 border border-slate-700/70 px-3.5 py-2.5 shadow-xl text-xs sm:text-sm">
      <p className="font-semibold text-white">{label || entry.name}</p>
      <p className="text-cyan-300 font-mono mt-0.5">
        {currency ? `₹${Number(entry.value || 0).toLocaleString('en-IN')}` : `${entry.value} records`}
      </p>
    </div>
  );
};

const StudentDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [loading, setLoading] = useState(true);
  const [library, setLibrary] = useState({
    stats: { booksIssued: 0, dueSoon: 0, overdue: 0, fine: 0, maxQuota: 5 },
    activeBooks: [],
    librarySettings: { openTime: '08:00 AM', closeTime: '09:30 PM', workingDays: 'Mon – Sat' },
  });
  const [orders, setOrders] = useState([]);
  const [events, setEvents] = useState([]);
  const [calendarEntries, setCalendarEntries] = useState([]);
  const [venueSchedule, setVenueSchedule] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [myMemberships, setMyMemberships] = useState([]);
  const [notes, setNotes] = useState([]);

  const loadStudentPortal = useCallback(async () => {
    try {
      const [libRes, ordRes, evRes, calRes, venRes, updRes, clubRes, memRes, notesRes] = await Promise.all([
        api.get('/library/my-books').catch(() => ({ data: null })),
        api.get('/orders/my').catch(() => ({ data: { orders: [] } })),
        api.get('/events').catch(() => ({ data: { events: [] } })),
        api.get('/calendar').catch(() => ({ data: { events: [] } })),
        api.get('/venues/schedule').catch(() => ({ data: { schedule: [] } })),
        api.get('/updates').catch(() => ({ data: { updates: [] } })),
        api.get('/clubs').catch(() => ({ data: { clubs: [] } })),
        api.get('/clubs/my/memberships').catch(() => ({ data: { memberships: [] } })),
        api.get('/notes').catch(() => ({ data: { notes: [] } })),
      ]);

      if (libRes?.data?.success) {
        setLibrary({
          stats: libRes.data.stats || { booksIssued: 0, dueSoon: 0, overdue: 0, fine: 0, maxQuota: 5 },
          activeBooks: libRes.data.activeBooks || [],
          librarySettings: libRes.data.librarySettings || { openTime: '08:00 AM', closeTime: '09:30 PM' },
        });
      }
      setOrders(ordRes?.data?.orders || []);
      setEvents(evRes?.data?.events || []);
      setCalendarEntries(calRes?.data?.events || calRes?.data?.entries || []);
      setVenueSchedule(venRes?.data?.schedule || []);
      setUpdates(updRes?.data?.updates || []);
      setClubs(clubRes?.data?.clubs || []);
      setMyMemberships(memRes?.data?.memberships || []);
      setNotes(notesRes?.data?.notes || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudentPortal();
  }, [loadStudentPortal]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadStudentPortal();
    socket.on('order:updated', refresh);
    socket.on('library:updated', refresh);
    socket.on('club:updated', refresh);
    socket.on('update:new', refresh);
    socket.on('notes:updated', refresh);
    return () => {
      socket.off('order:updated', refresh);
      socket.off('library:updated', refresh);
      socket.off('club:updated', refresh);
      socket.off('update:new', refresh);
      socket.off('notes:updated', refresh);
    };
  }, [socket, loadStudentPortal]);

  const getOrderState = (o) => o?.orderStatus || o?.status || 'PLACED';
  const activeOrders = useMemo(
    () => orders.filter((o) => !['COLLECTED', 'CANCELLED'].includes(getOrderState(o))),
    [orders]
  );
  const readyPickupOrders = useMemo(
    () => activeOrders.filter((o) => getOrderState(o) === 'READY'),
    [activeOrders]
  );
  const latestOrder = activeOrders[0] || orders[0] || null;
  const overdueBooksList = useMemo(
    () => library.activeBooks.filter((tx) => tx.status === 'OVERDUE' || tx.remainingDays < 0),
    [library.activeBooks]
  );
  const registeredEvents = useMemo(() => events.filter((e) => e.isRegistered), [events]);

  const totalDiningSpent = useMemo(
    () =>
      orders
        .filter((o) => getOrderState(o) !== 'CANCELLED')
        .reduce((acc, o) => acc + (Number(o.totalAmount) || 0), 0),
    [orders]
  );

  const firstName = user?.name?.split(' ')[0] || 'Student';

  const kpiCards = [
    {
      label: 'Books Issued',
      numericValue: library.stats.booksIssued || 0,
      suffix: ` / ${library.stats.maxQuota || 5}`,
      meta:
        library.stats.overdue > 0
          ? `${library.stats.overdue} overdue · ₹${library.stats.fine} fine`
          : `${library.stats.dueSoon || 0} due soon`,
      icon: BookOpen,
      to: '/library',
      accentColor: 'text-cyan-400',
      borderClass: library.stats.overdue > 0 ? 'border-rose-500/45' : 'border-cyan-500/25 hover:border-cyan-400/55',
      iconBg: 'bg-cyan-500/15 border-cyan-400/30 text-cyan-400',
      glowBg: 'from-cyan-500/12 to-transparent',
      alertBadge: library.stats.overdue > 0 ? 'Overdue' : null,
    },
    {
      label: 'Active Orders',
      numericValue: activeOrders.length,
      suffix: '',
      meta: readyPickupOrders.length > 0
        ? `Ready for pickup (#${readyPickupOrders[0].orderNumber})`
        : latestOrder
        ? `#${latestOrder.orderNumber} · ${getOrderState(latestOrder)}`
        : 'No live kitchen order',
      icon: Utensils,
      to: '/canteen',
      accentColor: 'text-orange-400',
      borderClass:
        readyPickupOrders.length > 0
          ? 'border-emerald-400/55'
          : 'border-orange-500/25 hover:border-orange-400/55',
      iconBg: 'bg-orange-500/15 border-orange-400/30 text-orange-400',
      glowBg: 'from-orange-500/12 to-transparent',
      readyBadge: readyPickupOrders.length > 0 ? 'Ready' : null,
    },
    {
      label: 'Registered Events',
      numericValue: registeredEvents.length,
      suffix: '',
      meta: `${events.length} campus events open`,
      icon: Calendar,
      to: '/events',
      accentColor: 'text-violet-400',
      borderClass: 'border-violet-500/25 hover:border-violet-400/55',
      iconBg: 'bg-violet-500/15 border-violet-400/30 text-violet-400',
      glowBg: 'from-violet-500/12 to-transparent',
    },
    {
      label: 'Campus Clubs',
      numericValue: myMemberships.length,
      suffix: ` / ${clubs.length}`,
      meta:
        myMemberships.length > 0
          ? myMemberships.map((m) => m.club?.name).filter(Boolean).slice(0, 2).join(', ')
          : 'Explore guilds & societies',
      icon: Award,
      to: '/clubs',
      accentColor: 'text-blue-400',
      borderClass: 'border-blue-500/25 hover:border-blue-400/55',
      iconBg: 'bg-blue-500/15 border-blue-400/30 text-blue-400',
      glowBg: 'from-blue-500/12 to-transparent',
    },
  ];

  const diningSpendData = useMemo(() => {
    const validOrders = orders.filter((o) => getOrderState(o) !== 'CANCELLED');
    if (validOrders.length > 0) {
      const grouped = {};
      validOrders.forEach((o) => {
        const key = o.canteenName || 'Main Canteen';
        grouped[key] = (grouped[key] || 0) + (Number(o.totalAmount) || 0);
      });
      return Object.entries(grouped).map(([name, value]) => ({ name, value }));
    }
    return [
      { name: 'Library Quota Free', value: Math.max(1, (library.stats.maxQuota || 5) - (library.stats.booksIssued || 0)) },
      { name: 'Books Held', value: library.stats.booksIssued || 0 },
      { name: 'Open Events', value: events.length },
      { name: 'Active Clubs', value: clubs.length },
    ].filter((d) => d.value > 0);
  }, [orders, library.stats.maxQuota, library.stats.booksIssued, events.length, clubs.length]);

  const hasDiningOrders = orders.some((o) => getOrderState(o) !== 'CANCELLED');

  return (
    <PageTransition className="min-h-screen py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] w-full mx-auto space-y-6">
        {/* Priority Alerts Strip: Ready Pickup (Green) & Overdue Books (Rose) */}
        {(readyPickupOrders.length > 0 || overdueBooksList.length > 0) && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {readyPickupOrders.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-emerald-500/12 border border-emerald-400/45 px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-lg"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-700 dark:text-emerald-300 shrink-0">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-emerald-800 dark:text-emerald-300">
                      Order Ready for Pickup! ({readyPickupOrders[0].canteenName || 'Canteen'})
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
                      <span>Order #{readyPickupOrders[0].orderNumber} · Pickup Code:</span>
                      <span className="font-mono font-bold text-white bg-emerald-600 px-2 py-0.5 rounded-md">
                        {readyPickupOrders[0].verificationCode}
                      </span>
                      <LiquidCopyButton
                        value={readyPickupOrders[0].verificationCode}
                        label="Copy"
                        variant="emerald"
                        size="sm"
                      />
                    </p>
                  </div>
                </div>
                <Link
                  to="/canteen"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition"
                >
                  View Token
                </Link>
              </motion.div>
            )}

            {overdueBooksList.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl bg-rose-500/12 border border-rose-500/45 px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-lg"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-700 dark:text-rose-300 shrink-0">
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm sm:text-base font-semibold text-rose-800 dark:text-rose-300">
                      {overdueBooksList.length} Overdue Library Book{overdueBooksList.length > 1 ? 's' : ''}
                    </p>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {overdueBooksList[0]?.book?.title} · Accrued Fine: ₹{library.stats.fine || 0}
                    </p>
                  </div>
                </div>
                <Link
                  to="/library"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm transition"
                >
                  Renew / Return
                </Link>
              </motion.div>
            )}
          </div>
        )}

        {/* Hero Welcome Banner */}
        <section className="campus-card relative overflow-hidden p-6 sm:p-8">
          <div
            className="pointer-events-none absolute inset-0 opacity-75"
            style={{
              background:
                'radial-gradient(48% 80% at 8% 15%, rgba(59,130,246,0.16), transparent 65%), radial-gradient(42% 70% at 92% 85%, rgba(6,182,212,0.12), transparent 70%)',
            }}
          />

          <div className="relative z-10 space-y-5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/15 border border-blue-500/35 text-xs font-mono font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                <ShieldCheck className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>Student Portal</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/12 border border-emerald-500/35 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Library Open ({library.librarySettings.openTime} – {library.librarySettings.closeTime})
              </span>
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--heading)] leading-tight">
                {getGreeting()}, <span className="bg-gradient-to-r from-cyan-500 via-blue-500 to-violet-500 dark:from-cyan-400 dark:via-blue-400 dark:to-violet-400 bg-clip-text text-transparent">{firstName}</span>
              </h1>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="inline-flex items-center gap-1.5 font-mono text-cyan-700 dark:text-cyan-400 font-semibold">
                  <GraduationCap className="w-4 h-4" />
                  {user?.enrollmentNo || 'STU-2026'}
                </span>
                <span className="text-slate-500">•</span>
                <span>{user?.branch || 'Computer Science & Engineering'}</span>
                <span className="text-slate-500">•</span>
                <span>{user?.year || 'Undergraduate'}</span>
              </p>
            </div>

            {/* Domain-Semantic Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/canteen"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-white font-semibold text-sm shadow-lg shadow-orange-500/25 transition"
              >
                <Utensils className="w-4 h-4" />
                <span>Order Dining</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/library"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-cyan-500/15 border border-cyan-600/35 dark:border-cyan-400/35 text-cyan-800 dark:text-cyan-300 hover:bg-cyan-500/25 font-semibold text-sm transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>Smart Library</span>
              </Link>
              <Link
                to="/events"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-violet-500/15 border border-violet-600/35 dark:border-violet-400/35 text-violet-800 dark:text-violet-300 hover:bg-violet-500/25 font-semibold text-sm transition"
              >
                <Calendar className="w-4 h-4" />
                <span>Campus Events</span>
              </Link>
              <Link
                to="/notes"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-emerald-500/15 border border-emerald-600/35 dark:border-emerald-400/35 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/25 font-semibold text-sm transition"
              >
                <FileText className="w-4 h-4" />
                <span>Study Notes</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 4 Domain-Colored KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {kpiCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.3 }}
                whileHover={{ y: -3 }}
              >
                <Link
                  to={card.to}
                  className={`campus-card relative overflow-hidden p-6 flex flex-col justify-between gap-4 h-full border ${card.borderClass} group`}
                >
                  <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${card.glowBg} opacity-75`} />
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-[var(--text-secondary)]">
                      {card.label}
                    </span>
                    <div className="flex items-center gap-2">
                      {card.alertBadge && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/40">
                          {card.alertBadge}
                        </span>
                      )}
                      {card.readyBadge && (
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40">
                          {card.readyBadge}
                        </span>
                      )}
                      <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>
                  </div>
                  <div className="relative z-10">
                    <div className="text-3xl sm:text-4xl font-bold text-[var(--heading)] tracking-tight">
                      {loading ? (
                        '—'
                      ) : (
                        <AnimatedCounter value={card.numericValue} suffix={card.suffix} />
                      )}
                    </div>
                    <p className="text-sm text-[var(--body-muted)] mt-2 flex items-center justify-between gap-2">
                      <span className="leading-snug">{card.meta}</span>
                      <ArrowRight className={`w-4 h-4 shrink-0 ${card.accentColor} group-hover:translate-x-1 transition-transform`} />
                    </p>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </section>

        {/* Calendar & Dining Breakdown Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <DashboardCalendar
              calendarEntries={calendarEntries}
              events={events}
              venueSchedule={venueSchedule}
              books={library.activeBooks}
              calendarLink="/calendar"
            />
          </div>

          <div className="lg:col-span-5 campus-card p-6 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-400/30 flex items-center justify-center text-orange-400">
                  <PieChartIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--heading)]">
                    {hasDiningOrders ? 'Dining Spending Breakdown' : 'Campus Resource Mix'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)]">
                    {hasDiningOrders
                      ? `Total spent across outlets: ₹${totalDiningSpent.toLocaleString('en-IN')}`
                      : 'Live distribution across library quota & campus offerings'}
                  </p>
                </div>
              </div>
              {hasDiningOrders && (
                <span className="px-3 py-1 rounded-full bg-orange-500/15 border border-orange-500/35 text-orange-700 dark:text-orange-300 font-mono text-sm font-bold shrink-0">
                  ₹<AnimatedCounter value={totalDiningSpent} />
                </span>
              )}
            </div>

            <div className="h-56 w-full notranslate">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={diningSpendData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {diningSpendData.map((_, i) => (
                      <Cell key={i} fill={DINING_PIE_COLORS[i % DINING_PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip currency={hasDiningOrders} />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex flex-col gap-2 text-xs sm:text-sm">
              {diningSpendData.map((entry, i) => (
                <div
                  key={entry.name}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]"
                >
                  <span className="inline-flex items-center gap-2 text-[var(--text-secondary)] min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: DINING_PIE_COLORS[i % DINING_PIE_COLORS.length] }}
                    />
                    <span className="truncate">{entry.name}</span>
                  </span>
                  <strong className="text-[var(--heading)] font-mono shrink-0">
                    {hasDiningOrders ? `₹${entry.value}` : entry.value}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Operations Row: Current Food Orders (Orange/Green) & Library Due Dates (Cyan/Rose) */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Current Food Orders */}
          <div className="campus-card p-6 sm:p-7 space-y-5 border-orange-500/20">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-600 dark:text-orange-400">
                  <Utensils className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--heading)]">Current Food Orders</h2>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)]">Live kitchen tracker & 6-digit pickup codes</p>
                </div>
              </div>
              <Link
                to="/canteen"
                className="text-sm font-semibold text-orange-600 dark:text-orange-400 hover:underline inline-flex items-center gap-1"
              >
                <span>Open Dining</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {loading ? (
              <div className="h-44 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
            ) : latestOrder ? (
              <div className="space-y-4">
                {(() => {
                  const status = getOrderState(latestOrder);
                  const isReady = status === 'READY';
                  const stepIdx = ORDER_STEPS.indexOf(status);
                  return (
                    <div
                      className={`p-5 rounded-2xl bg-[var(--bg-elevated)] border space-y-4 ${
                        isReady ? 'border-emerald-500/55 shadow-lg shadow-emerald-500/10' : 'border-orange-500/30'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-xs font-mono uppercase tracking-wider text-orange-600 dark:text-orange-400 font-semibold">
                            {latestOrder.canteenName || 'Campus Canteen'}
                          </span>
                          <h3 className="text-lg font-bold text-[var(--heading)] mt-0.5">
                            Order #{latestOrder.orderNumber}
                          </h3>
                        </div>
                        <span
                          className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-bold uppercase border ${
                            isReady
                              ? 'bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border-emerald-500/45'
                              : status === 'COLLECTED'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                              : 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/35'
                          }`}
                        >
                          {isReady ? 'Ready for Pickup' : status}
                        </span>
                      </div>

                      {/* Order Pipeline Stepper */}
                      {stepIdx >= 0 && (
                        <div className="grid grid-cols-4 gap-2 pt-1">
                          {ORDER_STEPS.map((st, idx) => {
                            const done = idx <= stepIdx;
                            return (
                              <div key={st} className="space-y-1.5">
                                <div
                                  className={`h-2 rounded-full transition-all ${
                                    done
                                      ? isReady
                                        ? 'bg-emerald-400'
                                        : 'bg-orange-500'
                                      : 'bg-slate-700/60'
                                  }`}
                                />
                                <p
                                  className={`text-[11px] font-mono text-center ${
                                    done ? 'text-[var(--heading)] font-semibold' : 'text-[var(--body-muted)]'
                                  }`}
                                >
                                  {st}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="text-sm text-[var(--text-secondary)] space-y-1.5">
                        {latestOrder.items?.map((item, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span>{item.quantity} × {item.name}</span>
                            <span className="font-mono">₹{item.price * item.quantity}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-[var(--body-muted)]">Pickup Verification Code</div>
                          <div className="inline-flex items-center gap-2.5 text-xl font-mono font-bold text-[var(--heading)] mt-0.5">
                            <KeyRound className={`w-4 h-4 ${isReady ? 'text-emerald-400' : 'text-orange-400'}`} />
                            <span>{latestOrder.verificationCode || '------'}</span>
                            {latestOrder.verificationCode && (
                              <LiquidCopyButton
                                value={latestOrder.verificationCode}
                                label="Copy"
                                variant={isReady ? 'emerald' : 'orange'}
                                size="sm"
                              />
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-[var(--body-muted)]">Total ({latestOrder.pickupTime || 'Now'})</div>
                          <div className="text-xl font-bold text-[var(--heading)]">₹{latestOrder.totalAmount}</div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-center space-y-4">
                <p className="text-sm sm:text-base text-[var(--body-muted)]">
                  No canteen orders placed yet today.
                </p>
                <Link
                  to="/canteen"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold text-sm shadow-md"
                >
                  <Utensils className="w-4 h-4" />
                  <span>Browse 4 Campus Canteens</span>
                </Link>
              </div>
            )}
          </div>

          {/* Library Due Dates */}
          <div className="campus-card p-6 sm:p-7 space-y-5 border-cyan-500/20">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--heading)]">Library Due Dates</h2>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)]">Issued books, return countdowns & accrued fines</p>
                </div>
              </div>
              <Link
                to="/library"
                className="text-sm font-semibold text-cyan-700 dark:text-cyan-400 hover:underline inline-flex items-center gap-1"
              >
                <span>My Library</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="text-xs sm:text-sm font-mono text-cyan-800 dark:text-cyan-300 flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/12 border border-cyan-500/25">
              <span className="inline-flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Hours: {library.librarySettings.openTime} – {library.librarySettings.closeTime}</span>
              </span>
              <span className="text-xs text-[var(--body-muted)]">{library.stats.booksIssued}/{library.stats.maxQuota || 5} quota</span>
            </div>

            {loading ? (
              <div className="h-44 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
            ) : library.activeBooks.length > 0 ? (
              <div className="space-y-3">
                {library.activeBooks.slice(0, 3).map((tx) => {
                  const isOverdue = tx.status === 'OVERDUE' || tx.remainingDays < 0;
                  return (
                    <div
                      key={tx._id}
                      className={`p-4 rounded-2xl bg-[var(--bg-elevated)] border space-y-2.5 ${
                        isOverdue ? 'border-rose-500/45 bg-rose-500/[0.06]' : 'border-[var(--border-hairline)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base font-semibold text-[var(--heading)] truncate">
                            {tx.book?.title || 'Issued Textbook'}
                          </h3>
                          <p className="text-xs sm:text-sm text-[var(--body-muted)] truncate">
                            {tx.book?.author || 'Campus Central Library'}
                            {tx.dueDate ? ` · Due ${new Date(tx.dueDate).toLocaleDateString('en-GB')}` : ''}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold border shrink-0 ${
                            isOverdue
                              ? 'border-rose-500/45 text-rose-700 dark:text-rose-300 bg-rose-500/15'
                              : 'border-emerald-500/35 text-emerald-700 dark:text-emerald-300 bg-emerald-500/12'
                          }`}
                        >
                          {isOverdue ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          {tx.remainingDays < 0
                            ? `${Math.abs(tx.remainingDays)}d overdue`
                            : `${tx.remainingDays}d left`}
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-300/70 dark:bg-slate-800/80 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            isOverdue ? 'bg-rose-500' : 'bg-gradient-to-r from-cyan-400 to-blue-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(10, tx.progressPercent || 35))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-8 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-center space-y-4">
                <p className="text-sm sm:text-base text-[var(--body-muted)]">
                  No books currently issued on your student ID.
                </p>
                <Link
                  to="/library"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 hover:bg-cyan-500/30 font-semibold text-sm transition"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Explore Library Catalog</span>
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Bottom Grid: Upcoming Events (Violet), Announcements (Blue) & Study Notes (Emerald) */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upcoming Events */}
          <div className="lg:col-span-6 campus-card p-6 sm:p-7 space-y-4 border-violet-500/20">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--heading)]">Upcoming Events</h2>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)]">Workshops, hackathons & campus summits</p>
                </div>
              </div>
              <Link
                to="/events"
                className="text-sm font-semibold text-violet-700 dark:text-violet-400 hover:underline inline-flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-3">
              {events.slice(0, 3).map((ev) => (
                <div
                  key={ev._id}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-violet-400/40 flex items-center justify-between gap-3 transition"
                >
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base font-semibold text-[var(--heading)] truncate">{ev.title}</h3>
                    <p className="text-xs sm:text-sm text-[var(--body-muted)] flex flex-wrap items-center gap-2">
                      <span className="text-violet-700 dark:text-violet-300 font-semibold">{ev.clubName || ev.organizer || 'Campus Club'}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-violet-500 dark:text-violet-400" />
                        {ev.venue}
                      </span>
                      {(ev.eventDate || ev.dateDisplay) && (
                        <>
                          <span>·</span>
                          <span>
                            {ev.eventDate
                              ? new Date(ev.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                              : ev.dateDisplay}
                            {ev.startTime ? ` (${ev.startTime})` : ''}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold px-3 py-1.5 rounded-full border shrink-0 ${
                      ev.isRegistered
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-violet-500/15 border-violet-500/35 text-violet-700 dark:text-violet-300'
                    }`}
                  >
                    {ev.isRegistered ? 'Registered' : `${ev.availableSeats} seats`}
                  </span>
                </div>
              ))}
              {!loading && events.length === 0 && (
                <p className="text-sm text-[var(--body-muted)]">No upcoming events scheduled.</p>
              )}
            </div>
          </div>

          {/* Campus Announcements */}
          <div className="lg:col-span-6 campus-card p-6 sm:p-7 space-y-4 border-blue-500/20">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-600 dark:text-blue-400">
                  <BellRing className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--heading)]">Campus Announcements</h2>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)]">Official circulars & daily dispatches</p>
                </div>
              </div>
              <Link
                to="/updates"
                className="text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <span>View Feed</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="space-y-3">
              {updates.slice(0, 3).map((upd) => (
                <div
                  key={upd._id}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-blue-400/40 space-y-1.5 transition"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-blue-700 dark:text-blue-300 font-semibold">{upd.organizationName || 'Campus Administration'}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25">
                      {upd.category || 'Announcement'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--heading)]">{upd.title}</h3>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)] line-clamp-2">{upd.description}</p>
                </div>
              ))}
              {!loading && updates.length === 0 && (
                <p className="text-sm text-[var(--body-muted)]">No recent campus announcements.</p>
              )}
            </div>
          </div>
        </section>

        {/* Latest Faculty Study Notes */}
        <section className="campus-card p-6 sm:p-7 space-y-5 border-emerald-500/20">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-[var(--heading)]">Latest Faculty Study Notes</h2>
                <p className="text-xs sm:text-sm text-[var(--body-muted)]">Protected study PDFs & slides uploaded by professors</p>
              </div>
            </div>
            <Link
              to="/notes"
              className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
            >
              <span>Browse All Notes</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {notes.length === 0 ? (
            <p className="text-sm text-[var(--body-muted)]">No faculty study notes uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {notes.slice(0, 3).map((note) => (
                <Link
                  key={note._id}
                  to="/notes"
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-emerald-400/45 space-y-2 transition group"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-emerald-700 dark:text-emerald-400">
                    <span className="truncate font-semibold">{note.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 shrink-0">
                      {note.semester || 'Notes'}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--heading)] truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-300 transition-colors">
                    {note.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)] truncate">
                    {note.facultyName || note.uploadedBy?.name || 'Faculty'} · {note.fileName || 'Study Resource'}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageTransition>
  );
};

export default StudentDashboard;
