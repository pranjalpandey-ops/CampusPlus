import React, { useState, useEffect } from 'react';
import { BellRing, Plus, Calendar, Send, CheckCircle } from 'lucide-react';
import api from '../../services/api';
import HoldToDeleteButton from '../../components/HoldToDeleteButton';
import VoiceNoteRecorder from '../../components/VoiceNoteRecorder';

export default function SuperAdminUpdatesPage() {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Announcements',
    targetRoles: ['ALL'],
    expiryDays: 60,
  });

  const fetchUpdates = async () => {
    try {
      setLoading(true);
      const res = await api.get('/updates');
      if (res.data?.success) {
        setUpdates(res.data.updates || []);
      }
    } catch (err) {
      console.warn('Updates load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUpdates();
  }, []);

  const toggleRole = (role) => {
    if (role === 'ALL') {
      setFormData({ ...formData, targetRoles: ['ALL'] });
      return;
    }
    const current = formData.targetRoles.filter((r) => r !== 'ALL');
    const next = current.includes(role) ? current.filter((r) => r !== role) : [...current, role];
    setFormData({ ...formData, targetRoles: next.length ? next : ['ALL'] });
  };

  const handleCreateUpdate = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.description) return;
    try {
      setSubmitting(true);
      const res = await api.post('/updates', formData);
      if (res.data?.success) {
        setNotification({
          type: 'success',
          message: 'Official Campus Broadcast published with 60-day TTL & real-time push alerts!',
        });
        setIsModalOpen(false);
        setFormData({
          title: '',
          description: '',
          category: 'Announcements',
          targetRoles: ['ALL'],
          expiryDays: 60,
        });
        fetchUpdates();
      }
    } catch (err) {
      setNotification({
        type: 'error',
        message: err.response?.data?.message || 'Failed to broadcast update',
      });
    } finally {
      setSubmitting(false);
      setTimeout(() => setNotification(null), 4000);
    }
  };

  const handleDeleteUpdate = async (id) => {
    try {
      await api.delete(`/updates/${id}`);
      fetchUpdates();
    } catch (err) {
      console.warn('Delete update failed:', err.message);
    }
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div className="fixed top-5 right-5 z-50 px-5 py-3 rounded-xl bg-emerald-600 text-white text-sm font-semibold shadow-2xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          {notification.message}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BellRing className="w-6 h-6 text-rose-500" />
            Official Daily Updates & Role-Targeted Broadcasts
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Only Super Admin may publish official college-wide notices. Automatic 60-day expiry & instant push notifications included.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer self-start"
        >
          <Plus className="w-4 h-4" /> Publish Official Update
        </button>
      </div>

      {loading ? (
        <p className="text-xs text-slate-500">Loading broadcasts...</p>
      ) : updates.length === 0 ? (
        <div className="p-10 rounded-2xl bg-slate-900 border border-slate-800 text-center text-xs text-slate-500">
          No active official broadcasts yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {updates.map((u) => (
            <div
              key={u._id}
              className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold uppercase">
                    {u.category}
                  </span>
                  <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                    <Calendar className="w-3 h-3" /> Expires {new Date(u.expiresAt).toLocaleDateString()}
                  </span>
                </div>
                <h3 className="font-bold text-white text-base">{u.title}</h3>
                <p className="text-xs text-slate-400">{u.description || u.content}</p>
              </div>
              <HoldToDeleteButton
                label="Hold to Delete"
                itemTitle={u.title}
                onConfirmDelete={() => handleDeleteUpdate(u._id)}
                className="self-start sm:self-center"
              />
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUpdate}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-black text-white">Broadcast Official Campus Update</h3>
            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1">Headline</label>
              <input
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Semester Examination Timetable Published"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="Announcements">Announcements</option>
                  <option value="Clubs">Clubs</option>
                  <option value="Achievements">Achievements</option>
                  <option value="Competitions">Competitions</option>
                  <option value="Events">Events</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">Expiry (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={formData.expiryDays}
                  onChange={(e) => setFormData({ ...formData, expiryDays: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
                Target Roles for Notification Push
              </label>
              <div className="flex flex-wrap gap-2">
                {['ALL', 'student', 'teacher', 'librarian', 'canteen_owner', 'club_admin'].map((r) => (
                  <button
                    type="button"
                    key={r}
                    onClick={() => toggleRole(r)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      formData.targetRoles.includes(r)
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    {r.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1">Message</label>
              <textarea
                required
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Official circular text..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <VoiceNoteRecorder title="Optional Voice Announcement Preview" />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Publishing...' : 'Publish & Notify'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
