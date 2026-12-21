import React, { useEffect, useState, useMemo } from 'react';
import { Calendar as CalendarIcon, Plus, Trash2, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useSocket } from '../context/SocketContext';

const TYPE_STYLES = {
  ANNOUNCEMENT: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  EXAM: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  HOLIDAY: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  LIBRARY_SCHEDULE: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  CLUB_EVENT: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
  RECRUITMENT: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  LECTURE: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
};

const CalendarPage = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const { socket } = useSocket();

  const today = new Date();
  const [month, setMonth] = useState(today.getMonth());
  const [year, setYear] = useState(today.getFullYear());
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL');
  const [showModal, setShowModal] = useState(false);

  const canManage = ['super_admin', 'librarian', 'club_admin', 'teacher'].includes(user?.role);

  const [form, setForm] = useState({
    title: '',
    type:
      user?.role === 'teacher'
        ? 'LECTURE'
        : user?.role === 'librarian'
          ? 'LIBRARY_SCHEDULE'
          : user?.role === 'club_admin'
            ? 'CLUB_EVENT'
            : 'ANNOUNCEMENT',
    date: today.toISOString().split('T')[0],
    startTime: '09:00 AM',
    endTime: '05:00 PM',
    venue: 'Main Campus',
    description: '',
  });

  const fetchCalendar = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/calendar?month=${month + 1}&year=${year}`);
      if (res.data.success) {
        setEntries(res.data.events || res.data.entries || []);
      }
    } catch (err) {
      addToast('Could not load calendar events', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendar();
  }, [month, year]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => fetchCalendar();
    socket.on('calendar:updated', onUpdate);
    return () => socket.off('calendar:updated', onUpdate);
  }, [socket, month, year]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/calendar', form);
      if (res.data.success) {
        addToast('Calendar entry added', 'success');
        setShowModal(false);
        setForm({ ...form, title: '', description: '' });
        fetchCalendar();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add calendar entry', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/calendar/${id}`);
      addToast('Calendar entry removed', 'info');
      fetchCalendar();
    } catch (err) {
      addToast('Failed to remove entry', 'error');
    }
  };

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIdx = new Date(year, month, 1).getDay();
  const monthLabel = new Date(year, month, 1).toLocaleString('en-US', { month: 'long', year: 'numeric' });

  const filteredEntries = useMemo(() => {
    if (filterType === 'ALL') return entries;
    return entries.filter((e) => e.type === filterType);
  }, [entries, filterType]);

  const entriesByDay = useMemo(() => {
    const map = {};
    filteredEntries.forEach((entry) => {
      const d = new Date(entry.date).getDate();
      if (!map[d]) map[d] = [];
      map[d].push(entry);
    });
    return map;
  }, [filteredEntries]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-500">Unified Campus Schedule</span>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2 mt-1">
            <CalendarIcon className="w-7 h-7 text-indigo-500" /> Academic & Library Calendar
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Exams, college holidays, library timings, and official campus events synced in real time.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold"
          >
            <option value="ALL">All Events</option>
            <option value="LECTURE">Faculty Lectures</option>
            <option value="ANNOUNCEMENT">Academic / General</option>
            <option value="EXAM">Examinations</option>
            <option value="HOLIDAY">Holidays</option>
            <option value="LIBRARY_SCHEDULE">Library Timings & Notices</option>
            <option value="CLUB_EVENT">Club Events</option>
            <option value="RECRUITMENT">Recruitment</option>
          </select>

          {canManage && (
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shadow-sm"
            >
              <Plus className="w-4 h-4" /> {user?.role === 'teacher' ? 'Schedule Lecture' : 'Add Schedule / Holiday'}
            </button>
          )}
        </div>
      </div>

      {/* Month Controls */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-5 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <button
            onClick={() => {
              if (month === 0) {
                setMonth(11);
                setYear((y) => y - 1);
              } else {
                setMonth((m) => m - 1);
              }
            }}
            className="p-2 rounded-xl bg-[var(--bg-elevated)] hover:opacity-80 border border-[var(--border-hairline)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <h2 className="text-lg font-black">{monthLabel}</h2>

          <button
            onClick={() => {
              if (month === 11) {
                setMonth(0);
                setYear((y) => y + 1);
              } else {
                setMonth((m) => m + 1);
              }
            }}
            className="p-2 rounded-xl bg-[var(--bg-elevated)] hover:opacity-80 border border-[var(--border-hairline)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Monthly Grid */}
        <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayIdx }).map((_, idx) => (
            <div key={`empty-${idx}`} className="min-h-[84px] rounded-2xl bg-[var(--bg-elevated)]/30" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dayItems = entriesByDay[dayNum] || [];
            const isToday =
              dayNum === today.getDate() && month === today.getMonth() && year === today.getFullYear();

            return (
              <div
                key={dayNum}
                className={`min-h-[88px] p-2 rounded-2xl border text-left transition flex flex-col gap-1 ${
                  isToday
                    ? 'border-indigo-500 bg-indigo-500/5'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]/40'
                }`}
              >
                <span className={`text-xs font-bold ${isToday ? 'text-indigo-500' : 'text-[var(--text-muted)]'}`}>
                  {dayNum}
                </span>
                <div className="space-y-1 overflow-y-auto max-h-[60px]">
                  {dayItems.map((ev) => (
                    <div
                      key={ev._id}
                      className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold truncate ${
                        TYPE_STYLES[ev.type] || TYPE_STYLES.ACADEMIC
                      }`}
                      title={`${ev.title} (${ev.venue || ''})`}
                    >
                      {ev.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Upcoming List */}
      <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6">
        <h3 className="font-bold text-base mb-4">Scheduled Dates ({filteredEntries.length})</h3>
        {loading ? (
          <p className="text-sm text-[var(--text-muted)]">Loading calendar records...</p>
        ) : filteredEntries.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">No dates scheduled for {monthLabel}.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredEntries.map((ev) => (
              <div
                key={ev._id}
                className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      TYPE_STYLES[ev.type] || TYPE_STYLES.ACADEMIC
                    }`}
                  >
                    {ev.type.replace('_', ' ')}
                  </span>
                  <h4 className="font-bold text-sm">{ev.title}</h4>
                  {ev.description && <p className="text-xs text-[var(--text-muted)]">{ev.description}</p>}
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-muted)] pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {new Date(ev.date).toLocaleDateString()} • {ev.startTime || 'All Day'}
                    </span>
                    {ev.venue && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {ev.venue}
                      </span>
                    )}
                  </div>
                </div>
                {canManage && (
                  <button
                    onClick={() => handleDelete(ev._id)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 transition"
                    title="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Entry Modal */}
      {showModal && canManage && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-black text-lg">Add Calendar Entry</h3>
            <div>
              <label className="text-xs font-bold text-[var(--text-muted)]">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. End Semester Exam / Library Closed"
                className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[var(--text-muted)]">Category</label>
                <select
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm"
                >
                  {user?.role === 'teacher' ? (
                    <option value="LECTURE">Faculty Lecture</option>
                  ) : (
                    <>
                      <option value="ANNOUNCEMENT">Academic / Announcement</option>
                      <option value="LECTURE">Faculty Lecture</option>
                      <option value="EXAM">Examination</option>
                      <option value="HOLIDAY">College Holiday</option>
                      <option value="LIBRARY_SCHEDULE">Library Schedule / Event</option>
                      <option value="CLUB_EVENT">Club Event</option>
                      <option value="RECRUITMENT">Recruitment</option>
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--text-muted)]">Date</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-[var(--text-muted)]">Time Window</label>
                <input
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  placeholder="9:00 AM - 5:00 PM"
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-[var(--text-muted)]">Venue</label>
                <input
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full mt-1 px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-[var(--text-muted)]">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full mt-1 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sm"
              />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl bg-[var(--bg-elevated)] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
              >
                Save Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
