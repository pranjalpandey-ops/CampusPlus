import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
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
  FileText,
  Calendar,
  Sparkles,
  Users,
  ArrowRight,
  Clock,
  MapPin,
  ShieldCheck,
  FileUp,
  ShoppingBag,
  Utensils,
  PieChart as PieChartIcon,
} from 'lucide-react';

const TEACHER_CHART_COLORS = ['#06B6D4', '#3B82F6', '#8B5CF6', '#10B981', '#F59E0B'];

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [library, setLibrary] = useState({
    stats: { booksIssued: 0, dueSoon: 0, overdue: 0, fine: 0, maxQuota: 5 },
    activeBooks: [],
    librarySettings: { openTime: '08:00 AM', closeTime: '09:30 PM' },
  });
  const [journals, setJournals] = useState([]);
  const [events, setEvents] = useState([]);
  const [calendarEntries, setCalendarEntries] = useState([]);
  const [venueSchedule, setVenueSchedule] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [notes, setNotes] = useState([]);
  const [orders, setOrders] = useState([]);
  const [clubs, setClubs] = useState([]);

  useEffect(() => {
    let active = true;
    const loadFacultyPortal = async () => {
      try {
        const [libRes, jourRes, evRes, calRes, venRes, updRes, notesRes, ordRes, clubRes] = await Promise.all([
          api.get('/library/my-books').catch(() => ({ data: null })),
          api.get('/library/journals').catch(() => ({ data: { journals: [] } })),
          api.get('/events').catch(() => ({ data: { events: [] } })),
          api.get('/calendar').catch(() => ({ data: { events: [] } })),
          api.get('/venues/schedule').catch(() => ({ data: { schedule: [] } })),
          api.get('/updates').catch(() => ({ data: { updates: [] } })),
          api.get('/notes').catch(() => ({ data: { notes: [] } })),
          api.get('/orders/my').catch(() => ({ data: { orders: [] } })),
          api.get('/clubs').catch(() => ({ data: { clubs: [] } })),
        ]);
        if (!active) return;

        if (libRes?.data?.success) {
          setLibrary({
            stats: libRes.data.stats || { booksIssued: 0, dueSoon: 0, overdue: 0, fine: 0, maxQuota: 5 },
            activeBooks: libRes.data.activeBooks || [],
            librarySettings: libRes.data.librarySettings || { openTime: '08:00 AM', closeTime: '09:30 PM' },
          });
        }
        setJournals(jourRes?.data?.journals || []);
        setEvents(evRes?.data?.events || []);
        setCalendarEntries(calRes?.data?.events || calRes?.data?.entries || []);
        setVenueSchedule(venRes?.data?.schedule || []);
        setUpdates(updRes?.data?.updates || []);
        setNotes(notesRes?.data?.notes || []);
        setOrders(ordRes?.data?.orders || []);
        setClubs(clubRes?.data?.clubs || []);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadFacultyPortal();
    return () => {
      active = false;
    };
  }, []);

  const activeOrders = orders.filter(
    (o) => !['COLLECTED', 'CANCELLED'].includes(o?.orderStatus || o?.status || 'PLACED')
  );

  const kpiCards = [
    {
      label: 'Study Notes Shared',
      value: String(notes.length),
      meta: 'Upload & share notes with students',
      icon: FileUp,
      to: '/teacher/notes',
    },
    {
      label: 'Canteen Orders',
      value: String(activeOrders.length),
      meta: activeOrders[0]
        ? `#${activeOrders[0].orderNumber} · ${activeOrders[0].orderStatus || activeOrders[0].status}`
        : 'Order meals & pickup codes',
      icon: ShoppingBag,
      to: '/canteen',
    },
    {
      label: 'Reference Books Issued',
      value: String(library.stats.booksIssued),
      meta: `${journals.length} campus journals indexed`,
      icon: BookOpen,
      to: '/library',
    },
    {
      label: 'Campus Clubs & Events',
      value: `${clubs.length} / ${events.length}`,
      meta: 'View club details, events & members',
      icon: Users,
      to: '/clubs',
    },
  ];

  const academicMixData = useMemo(() => {
    if (notes.length > 0) {
      const counts = {};
      notes.forEach((n) => {
        const sub = n.subject || 'Course Notes';
        counts[sub] = (counts[sub] || 0) + 1;
      });
      return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }
    return [
      { name: 'Study Notes', value: notes.length },
      { name: 'Journals', value: journals.length },
      { name: 'Campus Events', value: events.length },
      { name: 'Updates', value: updates.length },
      { name: 'Canteen Orders', value: orders.length },
    ].filter((d) => d.value > 0);
  }, [notes, journals.length, events.length, updates.length, orders.length]);

  return (
    <PageTransition className="min-h-screen py-6 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] w-full mx-auto space-y-6">
        {/* Faculty Header */}
        <section className="campus-card p-6 sm:p-8">
          <div className="space-y-4 min-w-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/12 border border-cyan-400/30 text-xs font-mono tracking-wider uppercase text-cyan-300">
              <ShieldCheck className="w-4 h-4" />
              <span>Faculty Workspace · Teacher Dashboard</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--heading)]">
              Welcome, {user?.name || 'Faculty Member'}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              {user?.enrollmentNo || 'FAC-2026'} · {user?.branch || 'Academic Department'} · Notes, Canteen & Academic Portal
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/teacher/notes"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white font-semibold text-sm shadow-lg shadow-emerald-500/20 transition"
              >
                <FileUp className="w-4 h-4" />
                <span>Upload Notes</span>
              </Link>
              <Link
                to="/canteen"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-orange-500/15 border border-orange-600/35 dark:border-orange-400/35 text-orange-800 dark:text-orange-300 hover:bg-orange-500/25 text-sm font-semibold transition"
              >
                <Utensils className="w-4 h-4" />
                <span>Order Food</span>
              </Link>
              <Link
                to="/clubs"
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-violet-500/15 border border-violet-600/35 dark:border-violet-400/35 text-violet-800 dark:text-violet-300 hover:bg-violet-500/25 text-sm font-semibold transition"
              >
                <Users className="w-4 h-4" />
                <span>Clubs & Members</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 4 Faculty KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpiCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                to={card.to}
                className="flowstate-card p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase tracking-wider text-[var(--body-muted)]">
                    {card.label}
                  </span>
                  <div className="w-9 h-9 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] flex items-center justify-center text-[var(--accent-highlight)]">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-3xl font-medium text-[var(--heading)] tracking-tight">
                    {loading ? '—' : card.value}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--body-muted)] mt-1 flex items-center justify-between">
                    <span>{card.meta}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </p>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Faculty Schedule Calendar & Activity Mix */}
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

          <div className="lg:col-span-5 flowstate-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <PieChartIcon className="w-5 h-5 text-[var(--accent-highlight)]" />
              <div>
                <h2 className="text-lg font-medium text-[var(--heading)]">
                  {notes.length > 0 ? 'Uploaded Notes by Subject' : 'Academic & Dining Activity Mix'}
                </h2>
                <p className="text-xs text-[var(--body-muted)]">Live breakdown for faculty workspace</p>
              </div>
            </div>
            <div className="h-64 w-full notranslate">
              {academicMixData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[var(--body-muted)]">
                  Upload notes or place canteen orders to populate this chart.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={academicMixData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={4}
                    >
                      {academicMixData.map((_, i) => (
                        <Cell key={i} fill={TEACHER_CHART_COLORS[i % TEACHER_CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        border: '1px solid var(--border-hairline)',
                        borderRadius: '12px',
                        color: 'var(--heading)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            {academicMixData.length > 0 && (
              <div className="flex flex-wrap gap-3 text-xs text-[var(--body-muted)]">
                {academicMixData.map((entry, i) => (
                  <span key={entry.name} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: TEACHER_CHART_COLORS[i % TEACHER_CHART_COLORS.length] }}
                    />
                    <span>{entry.name}: <strong className="text-[var(--heading)]">{entry.value}</strong></span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Row 1: Uploaded Study Notes + Campus Clubs Oversight */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Uploaded Study Notes */}
          <div className="flowstate-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <FileText className="w-5 h-5 text-[var(--accent-highlight)]" />
                <h2 className="text-xl font-medium text-[var(--heading)]">Uploaded Study Notes</h2>
              </div>
              <Link to="/teacher/notes" className="text-xs sm:text-sm font-medium text-[var(--accent-highlight)] hover:underline">
                Upload / Manage →
              </Link>
            </div>
            <div className="space-y-3">
              {notes.slice(0, 4).map((note) => (
                <Link
                  key={note._id}
                  to="/teacher/notes"
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition"
                >
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-sm sm:text-base font-medium text-[var(--heading)] truncate">{note.title}</h3>
                    <p className="text-xs text-[var(--body-muted)] truncate">
                      {note.subject} · {note.department} · {note.downloads || 0} downloads
                    </p>
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full border border-sky-500/30 bg-sky-500/15 text-sky-400 shrink-0">
                    {note.fileName ? 'FILE' : 'LINK'}
                  </span>
                </Link>
              ))}
              {!loading && notes.length === 0 && (
                <div className="p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-center space-y-2.5">
                  <p className="text-sm text-[var(--body-muted)]">No study notes uploaded yet.</p>
                  <Link to="/teacher/notes" className="flowstate-pill-btn text-xs h-9 px-4">
                    Upload First Study Note
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Campus Clubs (Details, Events & Members) */}
          <div className="flowstate-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Users className="w-5 h-5 text-[var(--accent-highlight)]" />
                <h2 className="text-xl font-medium text-[var(--heading)]">Clubs: Details, Events & Members</h2>
              </div>
              <Link to="/clubs" className="text-xs sm:text-sm font-medium text-[var(--accent-highlight)] hover:underline">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {clubs.slice(0, 4).map((club) => (
                <Link
                  key={club._id}
                  to={`/clubs/${club.slug || club._id}`}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={club.logo}
                      alt={club.name}
                      className="w-10 h-10 rounded-xl object-cover bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-medium text-[var(--heading)] truncate">{club.name}</h3>
                      <p className="text-xs text-[var(--body-muted)] truncate">
                        {club.category} · {club.membersCount || 0} members · {club.eventsCount || 0} events
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[var(--accent-highlight)] shrink-0">
                    Inspect →
                  </span>
                </Link>
              ))}
              {!loading && clubs.length === 0 && (
                <p className="text-sm text-[var(--body-muted)]">No campus clubs indexed.</p>
              )}
            </div>
          </div>
        </section>

        {/* Row 2: Academic Events + Journals & Official Circulars */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Campus Events & Venues */}
          <div className="flowstate-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[var(--accent-highlight)]" />
                <h2 className="text-xl font-medium text-[var(--heading)]">Academic Events & Seminars</h2>
              </div>
              <Link to="/events" className="text-xs sm:text-sm font-medium text-[var(--accent-highlight)] hover:underline">
                View All →
              </Link>
            </div>
            <div className="space-y-3">
              {events.slice(0, 4).map((ev) => (
                <div
                  key={ev._id}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-medium text-[var(--heading)]">{ev.title}</h3>
                    <p className="text-xs text-[var(--body-muted)] flex items-center gap-2">
                      <span>{ev.clubName || 'Academic Forum'}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {ev.venue}
                      </span>
                    </p>
                  </div>
                  <span className="text-xs font-mono px-2.5 py-1 rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] text-[var(--heading)] shrink-0">
                    {ev.startTime || ev.status}
                  </span>
                </div>
              ))}
              {!loading && events.length === 0 && (
                <p className="text-sm text-[var(--body-muted)]">No campus events scheduled.</p>
              )}
            </div>
          </div>

          {/* Research Journals & Official Circulars */}
          <div className="flowstate-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-[var(--accent-highlight)]" />
                <h2 className="text-xl font-medium text-[var(--heading)]">Journals & Official Circulars</h2>
              </div>
              <Link to="/updates" className="text-xs sm:text-sm font-medium text-[var(--accent-highlight)] hover:underline">
                All Updates →
              </Link>
            </div>

            <div className="text-xs font-mono text-[var(--body-muted)] flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)]">
              <Clock className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />
              <span>
                Central Library Hours: {library.librarySettings.openTime} – {library.librarySettings.closeTime}
              </span>
            </div>

            <div className="space-y-3">
              {journals.slice(0, 2).map((j) => (
                <div
                  key={j._id}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="text-sm sm:text-base font-medium text-[var(--heading)]">{j.title}</h3>
                    <p className="text-xs text-[var(--body-muted)]">
                      {j.publisher} · Vol. {j.volume || '1'} ({j.publicationYear || '2026'})
                    </p>
                  </div>
                  <span className="text-xs font-mono text-[var(--accent-highlight)] shrink-0">
                    {j.issn || 'ISSN'}
                  </span>
                </div>
              ))}
              {updates.slice(0, 2).map((upd) => (
                <div
                  key={upd._id}
                  className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] space-y-1"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--body-muted)]">
                    <span>{upd.organizationName || 'Administration'}</span>
                    <span>{upd.category || 'Notice'}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-medium text-[var(--heading)]">{upd.title}</h3>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </PageTransition>
  );
};

export default TeacherDashboard;
