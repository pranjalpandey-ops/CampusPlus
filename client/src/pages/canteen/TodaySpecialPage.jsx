import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Flame,
  Plus,
  CheckCircle2,
  Clock,
  Sparkles,
  Calendar,
  DollarSign,
  UtensilsCrossed,
  Tag
} from 'lucide-react';

const TodaySpecialPage = () => {
  const { user } = useAuth();
  const canteenId = user?.canteenId;

  const [specials, setSpecials] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [specialPrice, setSpecialPrice] = useState('');
  const [availableQty, setAvailableQty] = useState(40);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchSpecials = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/canteen/menu?canteenId=${canteenId || ''}`);
      if (res.data.success) {
        const items = res.data.menu || [];
        setMenuItems(items);
        setSpecials(items.filter((i) => i.isSpecial));
      }
    } catch (err) {
      console.warn('Specials load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSpecials();
  }, [canteenId]);

  const handleSetSpecial = async (e) => {
    e.preventDefault();
    if (!selectedItemId) return;

    try {
      const payload = {
        isSpecial: true,
        availableQuantity: Number(availableQty),
        specialPrice: specialPrice ? Number(specialPrice) : undefined,
      };

      const res = await api.put(`/canteen/menu/${selectedItemId}/special`, payload);
      if (res.data.success) {
        showToast('Dish marked as Chef’s Special of the Day!');
        setSelectedItemId('');
        setSpecialPrice('');
        fetchSpecials();
      }
    } catch (err) {
      showToast('Failed to set special');
    }
  };

  const handleRemoveSpecial = async (itemId) => {
    try {
      await api.put(`/canteen/menu/${itemId}/special`, { isSpecial: false });
      showToast('Removed from Today’s Special');
      fetchSpecials();
    } catch (err) {
      showToast('Failed to remove special');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-amber-500 text-slate-950 font-black px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase mb-2">
          <Flame className="w-3.5 h-3.5" />
          Chef's Spotlight & Daily Portions
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Today's Special Menu Curator
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Highlight limited daily delicacies, define available portions, and automatically expire past specials.
        </p>
      </div>

      {/* Set Today's Special Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          Curate New Special for Today ({new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})
        </h3>

        <form onSubmit={handleSetSpecial} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Select Food Item</label>
            <select
              value={selectedItemId}
              onChange={(e) => {
                setSelectedItemId(e.target.value);
                const found = menuItems.find((m) => m._id === e.target.value);
                if (found) setSpecialPrice(found.price);
              }}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-amber-500 cursor-pointer"
            >
              <option value="">-- Choose Menu Dish --</option>
              {menuItems.map((item) => (
                <option key={item._id} value={item._id}>
                  {item.name} (Standard: ₹{item.price})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Special Price (₹)</label>
            <input
              type="number"
              placeholder="e.g. 90"
              value={specialPrice}
              onChange={(e) => setSpecialPrice(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Available Portions</label>
            <input
              type="number"
              min={1}
              value={availableQty}
              onChange={(e) => setAvailableQty(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:border-amber-500"
            />
          </div>

          <div className="sm:col-span-3 flex justify-end pt-2">
            <button
              type="submit"
              disabled={!selectedItemId}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2 text-xs cursor-pointer disabled:opacity-50"
            >
              <Flame className="w-4 h-4" />
              <span>Publish as Today's Special</span>
            </button>
          </div>
        </form>
      </div>

      {/* Active Today's Specials Grid */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-400" />
          Active Specials for Today ({specials.length})
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {specials.length === 0 ? (
            <div className="col-span-3 text-center py-12 bg-slate-900/40 rounded-3xl border border-dashed border-slate-800 text-slate-500 text-xs">
              No daily specials activated for today yet. Use the form above to spotlight culinary dishes.
            </div>
          ) : (
            specials.map((item) => (
              <div
                key={item._id}
                className="bg-slate-900/60 border border-amber-500/30 rounded-3xl p-5 relative overflow-hidden flex flex-col justify-between shadow-xl"
              >
                <div>
                  <div className="relative h-44 rounded-2xl overflow-hidden mb-4 bg-slate-950">
                    <img
                      src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-3 left-3 bg-amber-500 text-slate-950 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase flex items-center gap-1">
                      <Flame className="w-3 h-3 fill-slate-950" />
                      TODAY'S SPECIAL
                    </div>
                    <div className="absolute bottom-3 right-3 bg-slate-950/90 backdrop-blur-md px-3 py-1 rounded-xl border border-slate-700 text-emerald-400 font-black text-sm">
                      ₹{item.price}
                    </div>
                  </div>

                  <h4 className="font-bold text-white text-base">{item.name}</h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                  <div className="mt-3 p-3 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-400">Available Portions:</span>
                    <span className="text-amber-400 font-bold">{item.availableQuantity || 35} left</span>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={() => handleRemoveSpecial(item._id)}
                    className="px-3.5 py-1.5 bg-rose-950/40 text-rose-300 hover:bg-rose-900/60 border border-rose-900/50 rounded-xl text-xs font-bold transition cursor-pointer"
                  >
                    Remove from Specials
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default TodaySpecialPage;
