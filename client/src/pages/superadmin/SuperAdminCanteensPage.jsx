import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { useNotifications } from '../../context/NotificationContext';
import PageTransition from '../../components/PageTransition';
import { UtensilsCrossed, ShieldCheck, IndianRupee, ShoppingBag, Package, UserPlus, X } from 'lucide-react';

export default function SuperAdminCanteensPage() {
  const { addToast } = useNotifications();
  const [canteens, setCanteens] = useState([]);
  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', canteenId: '', phone: '' });

  const loadSummaries = useCallback(async () => {
    try {
      setLoading(true);
      const [summaryRes, usersRes] = await Promise.all([
        api.get('/admin/canteens-summary'),
        api.get('/admin/users').catch(() => null),
      ]);
      const list = summaryRes.data?.canteens || [];
      setCanteens(list);
      if (list.length > 0) {
        setForm((prev) => (prev.canteenId ? prev : { ...prev, canteenId: list[0]._id }));
      }
      if (usersRes?.data?.users) {
        setOwners(usersRes.data.users.filter((u) => u.role === 'canteen_owner'));
      }
    } catch (error) {
      console.error('Error loading canteen summaries:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummaries();
  }, [loadSummaries]);

  const handleAddOwner = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await api.post('/admin/users', { ...form, role: 'canteen_owner' });
      if (res.data?.success && res.data.user) {
        setOwners((prev) => [res.data.user, ...prev]);
        addToast(`Canteen Owner ${res.data.user.name} added`, 'success');
        setAddOpen(false);
        setForm({ name: '', email: '', password: '', canteenId: canteens[0]?._id || '', phone: '' });
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add canteen owner', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      <div className="bg-[#0D1528]/90 border border-slate-800 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <UtensilsCrossed className="w-7 h-7 text-amber-400" />
            <span>Canteen Outlets &amp; Owners</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Aggregate dining revenue across outlets and provision Canteen Owner credentials.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-semibold text-sm shadow-lg shadow-orange-500/20 cursor-pointer shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Canteen Owner</span>
        </button>
      </div>

      {/* Privacy Notice Banner */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center gap-3 text-sm text-amber-300">
        <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
        <span>
          <strong>Financial Privacy Policy:</strong> Aggregate order volume and total revenue are displayed below. Sensitive payment tokens and payout credentials remain isolated per canteen owner.
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-44 rounded-3xl bg-slate-900 border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {canteens.map((c) => {
            const outletOwners = owners.filter((o) => String(o.canteenId) === String(c._id));
            return (
              <div key={c._id} className="bg-[#0D1528]/90 border border-slate-800 rounded-3xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xl font-bold text-white">{c.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{c.location || 'Campus Zone'} · {c.operatingHours}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    OPERATIONAL
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <IndianRupee className="w-3 h-3 text-emerald-400" /> Earnings
                    </span>
                    <p className="text-lg font-bold text-emerald-400 mt-1">
                      ₹{(c.aggregateEarnings || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <ShoppingBag className="w-3 h-3 text-amber-400" /> Orders
                    </span>
                    <p className="text-lg font-bold text-white mt-1">{c.totalOrders}</p>
                  </div>
                  <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Package className="w-3 h-3 text-blue-400" /> Menu Items
                    </span>
                    <p className="text-lg font-bold text-white mt-1">{c.availableItemsCount}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                  <span className="font-semibold text-slate-300">Assigned Owners: </span>
                  {outletOwners.length > 0
                    ? outletOwners.map((o) => `${o.name} (${o.email})`).join(', ')
                    : 'No owner assigned yet'}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleAddOwner} className="bg-[#0D1528] border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-lg">Add Canteen Owner</h3>
              <button type="button" onClick={() => setAddOpen(false)} className="p-1 text-slate-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <select
                required
                value={form.canteenId}
                onChange={(e) => setForm({ ...form, canteenId: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-orange-500/40 rounded-xl text-white"
              >
                <option value="">Select Canteen Outlet *</option>
                {canteens.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Owner Full Name *"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Login Email *"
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
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300 font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-xs text-slate-950 font-semibold cursor-pointer disabled:opacity-60">
                {submitting ? 'Creating...' : 'Create Canteen Owner'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PageTransition>
  );
}
