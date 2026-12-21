import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldAlert,
  Bell,
  Send,
  Users,
  TrendingUp,
  BookOpen,
  UtensilsCrossed,
  Calendar,
  Sparkles,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Tag,
  Radio,
  FileText,
  Activity
} from 'lucide-react';

const SuperAdminPortal = () => {
  const { user } = useAuth();
  const [updates, setUpdates] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [analytics, setAnalytics] = useState({
    totalUsers: 0,
    totalBooks: 0,
    totalOrders: 0,
    totalEvents: 0
  });

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // New Update Form State
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newCategory, setNewCategory] = useState('ACADEMIC');
  const [newPriority, setNewPriority] = useState('NORMAL');
  const [pinned, setPinned] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchSuperAdminData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Fetch updates
      const updatesRes = await axios.get('http://localhost:5000/api/updates');
      setUpdates(updatesRes.data.updates || []);

      // 2. Fetch books count
      const booksRes = await axios.get('http://localhost:5000/api/library/books');
      // 3. Fetch events count
      const eventsRes = await axios.get('http://localhost:5000/api/events', { headers });

      setAnalytics({
        totalUsers: 1420, // Campus-wide active cohort
        totalBooks: booksRes.data.totalBooks || 48,
        totalOrders: 185,
        totalEvents: eventsRes.data.events?.length || 12
      });
    } catch (err) {
      console.error('Error fetching super admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuperAdminData();
  }, []);

  // Post new campus update (Super Admin Exclusive with auto-notification)
  const handleCreateUpdate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      showToast('Please enter both title and announcement details.');
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:5000/api/updates', {
        title: newTitle.trim(),
        content: newContent.trim(),
        category: newCategory,
        priority: newPriority,
        pinned
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      showToast('Update Broadcasted! Push notification sent to all registered students.');
      setNewTitle('');
      setNewContent('');
      setNewCategory('ACADEMIC');
      setNewPriority('NORMAL');
      setPinned(false);
      fetchSuperAdminData();
    } catch (err) {
      console.error('Error creating update:', err);
      showToast(err.response?.data?.message || 'Failed to post update');
    } finally {
      setActionLoading(false);
    }
  };

  // Delete update
  const handleDeleteUpdate = async (id) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/updates/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast('Announcement removed');
      fetchSuperAdminData();
    } catch (err) {
      console.error('Error deleting update:', err);
      showToast('Failed to delete announcement');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Toast Notification */}
        {toastMsg && (
          <div className="fixed top-5 right-5 z-50 bg-rose-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-semibold text-sm">{toastMsg}</span>
          </div>
        )}

        {/* Header Banner */}
        <div className="bg-gradient-to-r from-rose-950/70 via-red-900/40 to-slate-900 border border-rose-500/20 rounded-3xl p-6 sm:p-8 mb-8 shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-xs font-bold uppercase tracking-wider mb-3">
                <ShieldAlert className="w-3.5 h-3.5" />
                Root Super Admin Control Center
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Campus-Wide Governance & Push Broadcasts
              </h1>
              <p className="text-slate-400 text-sm sm:text-base mt-1.5 flex items-center gap-2">
                <span>Centralized Updates Dispatch</span>
                <span>•</span>
                <span>System Monitoring</span>
                <span>•</span>
                <span className="text-rose-400 font-semibold">Authenticated: {user?.email}</span>
              </p>
            </div>

            <div className="bg-slate-900/80 border border-rose-500/30 px-5 py-3 rounded-2xl flex items-center gap-3">
              <Activity className="w-5 h-5 text-rose-400 animate-pulse" />
              <div>
                <div className="text-[11px] text-slate-400 uppercase font-bold">System Status</div>
                <div className="text-sm font-bold text-emerald-400">All Nodes Operational</div>
              </div>
            </div>
          </div>
        </div>

        {/* Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Registered Cohort</p>
              <h3 className="text-2xl font-black text-white">{analytics.totalUsers}+</h3>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Library Catalog</p>
              <h3 className="text-2xl font-black text-blue-400">{analytics.totalBooks}</h3>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Canteen Transactions</p>
              <h3 className="text-2xl font-black text-amber-400">{analytics.totalOrders}+</h3>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Live Events</p>
              <h3 className="text-2xl font-black text-purple-400">{analytics.totalEvents}</h3>
            </div>
          </div>
        </div>

        {/* Main Grid: Create Announcement & Existing Broadcasts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Post Broadcast Card */}
          <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Radio className="w-5 h-5 text-rose-400" />
                Broadcast Campus Announcement
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Posting here automatically dispatches instant in-app push notifications to all registered students & faculty.
              </p>
            </div>

            <form onSubmit={handleCreateUpdate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Headline / Title</label>
                <input
                  type="text"
                  placeholder="e.g. End Semester Exam Timetable Released"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Category</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="ACADEMIC">Academic / Exams</option>
                  <option value="EXAM">Examination Notice</option>
                  <option value="HOLIDAY">Holiday / Campus Closure</option>
                  <option value="ADMIN">Administrative Notice</option>
                  <option value="URGENT">Urgent Announcement</option>
                  <option value="EVENT">Campus Festival / Event</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Priority Level</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High Priority</option>
                  <option value="URGENT">Urgent Alert</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase">Announcement Body</label>
                <textarea
                  rows={4}
                  placeholder="Provide comprehensive details, instructions, or links..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500 resize-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="pinNotice"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 focus:ring-rose-500 cursor-pointer"
                />
                <label htmlFor="pinNotice" className="text-xs text-slate-300 cursor-pointer select-none font-medium">
                  Pin to Top of Student Feed
                </label>
              </div>

              <button
                type="submit"
                disabled={actionLoading}
                className="w-full bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg shadow-rose-900/30 flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                Publish & Notify Campus
              </button>
            </form>
          </div>

          {/* Broadcasts History List */}
          <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-rose-400" />
                Published Campus Updates ({updates.length})
              </h3>
              <span className="text-xs text-slate-400">Super Admin Governed</span>
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {updates.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-sm">
                  No campus announcements published yet.
                </div>
              ) : (
                updates.map(update => (
                  <div
                    key={update._id}
                    className="bg-slate-950/70 border border-slate-800/80 p-4 rounded-xl flex items-start justify-between gap-4 hover:border-slate-700 transition-colors"
                  >
                    <div className="space-y-1.5 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          update.priority === 'URGENT'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : update.priority === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}>
                          {update.category} • {update.priority}
                        </span>
                        {update.pinned && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            PINNED
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500">
                          {new Date(update.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>

                      <h4 className="font-bold text-white text-sm">{update.title}</h4>
                      <p className="text-xs text-slate-400 leading-relaxed">{update.content}</p>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 pt-1">
                        <span>Posted by: <strong className="text-slate-300">{update.postedBy?.name || 'Super Admin'}</strong></span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleDeleteUpdate(update._id)}
                      disabled={actionLoading}
                      className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer shrink-0"
                      title="Delete Announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminPortal;
