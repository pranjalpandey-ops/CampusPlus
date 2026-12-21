import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  CheckCircle2,
  XCircle,
  Search,
  Check,
  X,
  Sparkles,
  UtensilsCrossed
} from 'lucide-react';

const ItemAvailabilityPage = () => {
  const { user } = useAuth();
  const canteenId = user?.canteenId;

  const [menuItems, setMenuItems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/canteen/menu?canteenId=${canteenId || ''}`);
      if (res.data.success) {
        setMenuItems(res.data.menu || []);
      }
    } catch (err) {
      console.warn('Availability load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [canteenId]);

  const handleToggle = async (itemId, currentVal) => {
    try {
      const res = await api.put(`/canteen/menu/${itemId}/toggle-availability`);
      if (res.data.success) {
        setMenuItems((prev) =>
          prev.map((i) => (i._id === itemId ? { ...i, isAvailable: !currentVal } : i))
        );
        showToast(`Item availability toggled to: ${!currentVal ? 'IN-STOCK' : 'SOLD OUT'}`);
      }
    } catch (err) {
      showToast('Failed to toggle availability');
    }
  };

  const filtered = menuItems.filter((i) => {
    const matchesCat = categoryFilter === 'All' || i.category === categoryFilter;
    const matchesSearch =
      !searchTerm ||
      i.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.category?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const availableCount = menuItems.filter((i) => i.isAvailable).length;
  const unavailableCount = menuItems.filter((i) => !i.isAvailable).length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Live Kitchen Inventory Toggle
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Menu Item Live Availability Control
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Toggle in-stock or sold-out status. Unavailable items cannot be checked out by students on the super-app.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">In-Stock</span>
            <span className="text-base font-black text-emerald-400">{availableCount} Items</span>
          </div>
          <div className="px-4 py-2 bg-rose-950/40 border border-rose-500/30 rounded-2xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Sold Out</span>
            <span className="text-base font-black text-rose-400">{unavailableCount} Items</span>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search dish name, category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {['All', 'Breakfast', 'Snacks', 'Fast Food', 'Beverages', 'Desserts'].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Toggle Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((item) => (
          <div
            key={item._id}
            className={`bg-slate-900/60 border rounded-3xl p-5 relative flex flex-col justify-between transition-all ${
              item.isAvailable
                ? 'border-slate-800 hover:border-emerald-500/40'
                : 'border-rose-900/40 opacity-70 bg-slate-950/90'
            }`}
          >
            <div>
              <div className="relative h-40 rounded-2xl overflow-hidden mb-3 bg-slate-950">
                <img
                  src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-2.5 left-2.5">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      item.isVeg ? 'bg-emerald-500 text-slate-950' : 'bg-red-500 text-white'
                    }`}
                  >
                    {item.isVeg ? 'VEG' : 'NON-VEG'}
                  </span>
                </div>
                <div className="absolute bottom-2.5 right-2.5 bg-slate-950/90 px-3 py-1 rounded-xl text-emerald-400 font-black text-sm border border-slate-700">
                  ₹{item.price}
                </div>
              </div>

              <h4 className="font-bold text-white text-base">{item.name}</h4>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
              <div className="mt-2 text-xs text-slate-500 flex items-center justify-between">
                <span>Category: <strong className="text-slate-300">{item.category}</strong></span>
                <span>Prep: <strong className="text-slate-300">{item.preparationTime || '8m'}</strong></span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <span className={`text-xs font-bold ${item.isAvailable ? 'text-emerald-400' : 'text-rose-400'}`}>
                {item.isAvailable ? 'In-Stock (Available)' : 'Sold Out (Unavailable)'}
              </span>

              <button
                onClick={() => handleToggle(item._id, item.isAvailable)}
                className={`py-2 px-4 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  item.isAvailable
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                }`}
              >
                {item.isAvailable ? <X className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                {item.isAvailable ? 'Mark Sold Out' : 'Mark In-Stock'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ItemAvailabilityPage;
