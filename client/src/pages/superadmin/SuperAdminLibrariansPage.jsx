import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { useNotifications } from '../../context/NotificationContext';
import PageTransition from '../../components/PageTransition';
import { BookOpen, Clock, UserPlus, CheckCircle, AlertCircle, X, RefreshCw } from 'lucide-react';

export default function SuperAdminLibrariansPage() {
  const { addToast } = useNotifications();
  const [librarians, setLibrarians] = useState([]);
  const [summary, setSummary] = useState({ totalBooks: 0, issuedBooks: 0, openTime: '08:00 AM', closeTime: '10:00 PM' });
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    enrollmentNo: '',
    branch: 'Central Library',
    phone: '',
  });

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [usersRes, statsRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/admin/stats').catch(() => null),
      ]);
      const libUsers = (usersRes.data?.users || []).filter((u) => u.role === 'librarian');
      setLibrarians(libUsers);
      if (statsRes?.data?.stats) {
        setSummary((prev) => ({
          ...prev,
          totalBooks: statsRes.data.stats.totalBooks || 0,
          issuedBooks: statsRes.data.stats.booksIssued || 0,
        }));
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load librarians', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddLibrarian = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post('/admin/users', { ...form, role: 'librarian' });
      if (res.data?.success && res.data.user) {
        setLibrarians((prev) => [res.data.user, ...prev]);
        addToast(`Librarian ${res.data.user.name} added`, 'success');
        setAddOpen(false);
        setForm({ name: '', email: '', password: '', enrollmentNo: '', branch: 'Central Library', phone: '' });
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add librarian', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0D1528]/90 border border-slate-800 rounded-3xl p-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <BookOpen className="w-7 h-7 text-cyan-400" />
            <span>Campus Librarians</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Add librarian accounts and check library book inventory and active loans.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Librarian</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0D1528]/80 border border-slate-800 p-5 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase block">Daily Schedule</span>
            <h3 className="text-lg font-bold text-white">{summary.openTime} – {summary.closeTime}</h3>
          </div>
        </div>

        <div className="bg-[#0D1528]/80 border border-slate-800 p-5 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase block">Total Catalog Books</span>
            <h3 className="text-lg font-bold text-white">{summary.totalBooks} Titles</h3>
          </div>
        </div>

        <div className="bg-[#0D1528]/80 border border-slate-800 p-5 rounded-2xl flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase block">Active Issued Loans</span>
            <h3 className="text-lg font-bold text-white">{summary.issuedBooks} Books</h3>
          </div>
        </div>
      </div>

      <div className="bg-[#0D1528]/90 border border-slate-800 rounded-3xl p-6">
        <h2 className="text-lg font-bold text-white mb-4">Registered Campus Librarians ({librarians.length})</h2>
        {loading ? (
          <div className="h-28 rounded-2xl bg-slate-900/60 animate-pulse" />
        ) : librarians.length === 0 ? (
          <p className="text-sm text-slate-400">No librarians added yet. Click "Add Librarian" above to create one.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {librarians.map((lib) => (
              <div key={lib._id} className="p-5 bg-slate-950/80 border border-slate-800 rounded-2xl space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-white text-base">{lib.name}</h3>
                    <p className="text-xs text-slate-400">{lib.email}</p>
                    <p className="text-[11px] font-mono text-cyan-400 mt-1">{lib.enrollmentNo}</p>
                  </div>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                    lib.activeStatus !== false
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  }`}>
                    {lib.activeStatus !== false ? 'ACTIVE' : 'SUSPENDED'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{lib.branch || 'Central Library'}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddLibrarian} className="bg-[#0D1528] border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-lg">Add Librarian Account</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full Name *"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Campus Email *"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Initial Password (min 6 chars) *"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                placeholder="Library Wing / Department"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 text-xs text-white font-semibold cursor-pointer disabled:opacity-60">
                {submitting ? 'Creating...' : 'Create Librarian'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PageTransition>
  );
}
