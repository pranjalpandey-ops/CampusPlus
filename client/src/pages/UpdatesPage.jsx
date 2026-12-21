import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../services/api';
import ShareBloomButton from '../components/ShareBloomButton';
import { Search, Clock, Plus, X, ArrowRight } from 'lucide-react';

const UpdatesPage = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();

  const [updates, setUpdates] = useState([]);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedUpdate, setSelectedUpdate] = useState(null);

  // Broadcast Modal state for Super Admin
  const [broadcastModalOpen, setBroadcastModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newOrg, setNewOrg] = useState('Campus Administration');
  const [newCategory, setNewCategory] = useState('Announcements');
  const [submitting, setSubmitting] = useState(false);

  const fetchUpdates = async () => {
    try {
      const res = await api.get(`/updates?category=${category}&search=${searchQuery}`);
      if (res.data.success) {
        setUpdates(res.data.updates);
      }
    } catch (err) {
      console.warn('Updates fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUpdates();
  }, [category, searchQuery]);

  const handleCreateBroadcast = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await api.post('/updates', {
        title: newTitle,
        description: newDesc,
        organizationName: newOrg,
        category: newCategory,
      });
      if (res.data.success) {
        addToast('Campus update published!', 'success');
        setBroadcastModalOpen(false);
        setNewTitle('');
        setNewDesc('');
        fetchUpdates();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Broadcast failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['All', 'Clubs', 'Announcements', 'Achievements', 'Competitions', 'Events'];

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] mx-auto space-y-8">
        {/* Clean Simplified Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-medium text-[var(--heading)] tracking-tight">
              Daily Campus Updates
            </h1>
            <p className="text-sm sm:text-base text-[var(--body-muted)]">
              Official campus news, club announcements, and event notices.
            </p>
          </div>

          {user && ['super_admin', 'admin'].includes(user.role) && (
            <button
              onClick={() => setBroadcastModalOpen(true)}
              className="flowstate-pill-btn h-11 px-5 text-sm gap-2 shrink-0 self-start sm:self-end"
            >
              <Plus className="w-4 h-4" />
              <span>Publish Update</span>
            </button>
          )}
        </div>

        {/* Filter Tabs & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1">
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] border-transparent'
                      : 'bg-[var(--glass-fill)] text-[var(--body-muted)] border-[var(--glass-border)] hover:text-[var(--heading)] hover:bg-[var(--glass-fill-hover)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[var(--body-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search updates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--glass-fill)] border border-[var(--glass-border)] rounded-full text-sm text-[var(--heading)] placeholder:text-[var(--body-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>
        </div>

        {/* Updates Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="flowstate-card h-80 animate-pulse" />
            ))}
          </div>
        ) : updates.length === 0 ? (
          <div className="flowstate-card p-12 text-center space-y-2">
            <h3 className="text-lg font-medium text-[var(--heading)]">No updates found</h3>
            <p className="text-sm text-[var(--body-muted)]">
              Try choosing another category or clearing your search filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {updates.map((item, idx) => (
              <article
                key={item._id || idx}
                className="flowstate-card overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {item.image && (
                    <div className="relative h-48 w-full overflow-hidden bg-[var(--bg-elevated)]">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {item.organizationName && (
                        <div className="absolute top-3 left-3">
                          <span className="px-3 py-1 rounded-full text-xs font-medium bg-black/70 text-white backdrop-blur-sm">
                            {item.organizationName}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-5 sm:p-6 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--body-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(item.createdAt).toLocaleDateString('en-GB')}
                      </span>
                      {item.category && (
                        <span className="text-xs font-mono text-[var(--accent-highlight)]">
                          {item.category}
                        </span>
                      )}
                    </div>

                    <h2 className="text-lg font-medium text-[var(--heading)] leading-snug">
                      {item.title}
                    </h2>

                    <p className="text-sm text-[var(--body-muted)] leading-relaxed line-clamp-3">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-[var(--glass-border)] flex items-center justify-between gap-2">
                  <ShareBloomButton
                    title={item.title}
                    text={item.organizationName || 'Campus+ Update'}
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedUpdate(item)}
                    className="flowstate-pill-btn h-9 px-4 text-xs sm:text-sm gap-1.5 cursor-pointer"
                  >
                    <span>{item.actionLabel || 'Details'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Update Detail Modal */}
        {selectedUpdate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="flowstate-card w-full max-w-xl overflow-hidden shadow-2xl">
              {selectedUpdate.image && (
                <div className="relative h-56 w-full bg-[var(--bg-elevated)]">
                  <img
                    src={selectedUpdate.image}
                    alt={selectedUpdate.title}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedUpdate(null)}
                    aria-label="Close update details"
                    className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black transition cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--body-muted)]">
                  <span>
                    {selectedUpdate.organizationName || 'Campus Administration'} ·{' '}
                    {selectedUpdate.category || 'Notice'}
                  </span>
                  <span>{new Date(selectedUpdate.createdAt).toLocaleDateString('en-GB')}</span>
                </div>

                <h3 className="text-2xl font-medium text-[var(--heading)] leading-snug">
                  {selectedUpdate.title}
                </h3>

                <p className="text-sm sm:text-base text-[var(--body-muted)] leading-relaxed">
                  {selectedUpdate.description}
                </p>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUpdate(null)}
                    className="flowstate-pill-btn h-10 px-5 text-sm"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Broadcast Modal for Super Admin */}
        {broadcastModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="flowstate-card w-full max-w-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-[var(--heading)]">Publish Campus Update</h3>
                <button
                  type="button"
                  onClick={() => setBroadcastModalOpen(false)}
                  aria-label="Close modal"
                  className="text-[var(--body-muted)] hover:text-[var(--heading)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleCreateBroadcast} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--heading)] mb-1">
                    Headline Title
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Semester Exam Timetable Released"
                    className="w-full px-3.5 py-2.5 bg-[var(--bg-elevated)] border border-[var(--glass-border)] rounded-xl text-sm text-[var(--heading)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--heading)] mb-1">
                    Description
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Details for students..."
                    className="w-full px-3.5 py-2.5 bg-[var(--bg-elevated)] border border-[var(--glass-border)] rounded-xl text-sm text-[var(--heading)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[var(--heading)] mb-1">
                      Organization / Club
                    </label>
                    <input
                      type="text"
                      value={newOrg}
                      onChange={(e) => setNewOrg(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[var(--bg-elevated)] border border-[var(--glass-border)] rounded-xl text-sm text-[var(--heading)]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--heading)] mb-1">
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[var(--bg-elevated)] border border-[var(--glass-border)] rounded-xl text-sm text-[var(--heading)]"
                    >
                      <option value="Announcements">Announcements</option>
                      <option value="Clubs">Clubs</option>
                      <option value="Competitions">Competitions</option>
                      <option value="Achievements">Achievements</option>
                      <option value="Events">Events</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setBroadcastModalOpen(false)}
                    className="px-4 py-2 rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] text-[var(--body-muted)] text-xs sm:text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flowstate-pill-btn h-10 px-5 text-xs sm:text-sm"
                  >
                    {submitting ? 'Publishing...' : 'Publish'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdatesPage;
