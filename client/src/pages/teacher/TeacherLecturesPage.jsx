import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import {
  Presentation,
  Plus,
  Calendar,
  Clock,
  MapPin,
  Trash2,
  Search,
  BookOpen,
  Users,
} from 'lucide-react';

export default function TeacherLecturesPage() {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const { socket } = useSocket();

  const todayStr = new Date().toISOString().split('T')[0];

  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [viewScope, setViewScope] = useState('MINE');
  const [searchQuery, setSearchQuery] = useState('');

  const [form, setForm] = useState({
    title: '',
    subject: '',
    department: user?.branch || 'Computer Science & Engineering',
    date: todayStr,
    startTime: '10:00 AM',
    endTime: '11:00 AM',
    venue: 'LT-204 (Academic Block)',
    description: '',
  });

  const loadLectures = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/calendar?type=LECTURE');
      if (res.data?.success) {
        setLectures(res.data.events || res.data.entries || []);
      }
    } catch {
      addToast('Could not load lecture schedule', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadLectures();
  }, [loadLectures]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => loadLectures();
    socket.on('calendar:updated', onUpdate);
    return () => socket.off('calendar:updated', onUpdate);
  }, [socket, loadLectures]);

  const handleScheduleLecture = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.date || submitting) return;
    try {
      setSubmitting(true);
      const res = await api.post('/calendar', {
        title: form.title.trim(),
        subject: (form.subject || form.title).trim(),
        department: form.department.trim(),
        type: 'LECTURE',
        date: form.date,
        startTime: form.startTime.trim(),
        endTime: form.endTime.trim(),
        venue: form.venue.trim(),
        description: form.description.trim(),
      });
      if (res.data?.success) {
        addToast('Lecture scheduled and students notified', 'success');
        setForm((prev) => ({
          ...prev,
          title: '',
          subject: '',
          description: '',
        }));
        loadLectures();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to schedule lecture', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLecture = async (lectureId) => {
    try {
      await api.delete(`/calendar/${lectureId}`);
      addToast('Lecture cancelled from schedule', 'info');
      setLectures((prev) => prev.filter((item) => item._id !== lectureId));
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to cancel lecture', 'error');
    }
  };

  const visibleLectures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return lectures.filter((lec) => {
      const createdById = lec.createdBy?._id || lec.createdBy;
      const isMine = createdById && user?._id && String(createdById) === String(user._id);
      if (viewScope === 'MINE' && !isMine) return false;
      if (!q) return true;
      return (
        (lec.title || '').toLowerCase().includes(q) ||
        (lec.subject || '').toLowerCase().includes(q) ||
        (lec.venue || '').toLowerCase().includes(q) ||
        (lec.department || '').toLowerCase().includes(q) ||
        (lec.facultyName || lec.createdBy?.name || '').toLowerCase().includes(q)
      );
    });
  }, [lectures, viewScope, searchQuery, user]);

  return (
    <div className="min-h-screen flowstate-ambient-bg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <section className="flowstate-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-highlight)]">
              <Presentation className="w-4 h-4" />
              <span>Faculty Lecture Scheduler</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--heading)]">
              Schedule & Manage Lectures
            </h1>
            <p className="text-sm text-[var(--body-muted)]">
              Publish upcoming classes, labs, or extra doubt sessions directly to students' academic calendars and notifications.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-xs font-mono text-[var(--heading)] shrink-0">
            Active Lectures: <span className="font-bold text-[var(--accent-highlight)]">{lectures.length}</span>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 cols: Schedule Lecture Form */}
          <form onSubmit={handleScheduleLecture} className="lg:col-span-5 flowstate-card p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[var(--glass-border)] pb-3">
              <Plus className="w-4 h-4 text-[var(--accent-highlight)]" />
              <h2 className="text-base font-semibold text-[var(--heading)]">Schedule New Lecture</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Lecture Title / Topic *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. CS301 · Dynamic Programming & Trees"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  Course / Subject Code
                </label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="e.g. Design & Analysis of Algorithms"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  Department / Batch
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. CSE · Sem 5"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  Lecture Date *
                </label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  Start Time
                </label>
                <input
                  type="text"
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  placeholder="10:00 AM"
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  End Time
                </label>
                <input
                  type="text"
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  placeholder="11:00 AM"
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Classroom / Lab / Venue
              </label>
              <input
                type="text"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="e.g. Room 302, CS Block"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Session Notes / Prerequisites
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Optional syllabus chapters, lab instructions, or reading materials..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flowstate-pill-btn w-full h-11 text-sm font-semibold gap-2 cursor-pointer disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              <span>{submitting ? 'Publishing Lecture...' : 'Publish Lecture to Schedule'}</span>
            </button>
          </form>

          {/* Right 7 cols: Scheduled Lectures Feed */}
          <div className="lg:col-span-7 flowstate-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewScope('MINE')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    viewScope === 'MINE'
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--body-muted)] border border-[var(--glass-border)]'
                  }`}
                >
                  My Lectures
                </button>
                <button
                  type="button"
                  onClick={() => setViewScope('ALL')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    viewScope === 'ALL'
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--body-muted)] border border-[var(--glass-border)]'
                  }`}
                >
                  All Faculty Lectures
                </button>
              </div>

              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-[var(--body-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by topic or room..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-xs text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
                ))}
              </div>
            ) : visibleLectures.length === 0 ? (
              <div className="p-10 text-center space-y-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)]">
                <Presentation className="w-8 h-8 mx-auto text-[var(--body-muted)] opacity-60" />
                <p className="text-sm font-medium text-[var(--heading)]">No lectures scheduled in this view</p>
                <p className="text-xs text-[var(--body-muted)]">
                  Use the form on the left to publish your next lecture or lab session.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleLectures.map((lec) => {
                  const createdById = lec.createdBy?._id || lec.createdBy;
                  const canDelete = createdById && user?._id && String(createdById) === String(user._id);
                  return (
                    <div
                      key={lec._id}
                      className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-sky-500/15 text-sky-400 border border-sky-500/30">
                            LECTURE
                          </span>
                          {lec.department && (
                            <span className="text-[11px] font-mono text-[var(--body-muted)] inline-flex items-center gap-1">
                              <Users className="w-3 h-3" /> {lec.department}
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-[var(--heading)]">{lec.title}</h3>
                        {lec.subject && lec.subject !== lec.title && (
                          <p className="text-xs text-[var(--accent-highlight)] inline-flex items-center gap-1">
                            <BookOpen className="w-3 h-3" /> {lec.subject}
                          </p>
                        )}
                        {lec.description && (
                          <p className="text-xs text-[var(--body-muted)] line-clamp-2">{lec.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--body-muted)] pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(lec.date).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {lec.startTime || 'TBA'}
                            {lec.endTime ? ` – ${lec.endTime}` : ''}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {lec.venue || 'Lecture Hall'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleCancelLecture(lec._id)}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition cursor-pointer"
                            title="Cancel Lecture"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
