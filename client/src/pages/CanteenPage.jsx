import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useNotifications } from '../context/NotificationContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import LiquidCopyButton from '../components/LiquidCopyButton';
import CartStepper from '../components/CartStepper';
import {
  Utensils,
  Search,
  Star,
  Plus,
  Minus,
  ShoppingBag,
  ShieldCheck,
  QrCode,
  Clock,
  Sparkles,
  Zap,
  Tag,
  Check
} from 'lucide-react';
import { motion } from 'framer-motion';

const CanteenPage = () => {
  const { user } = useAuth();
  const { addToCart, cartItems, setIsCartOpen } = useCart();
  const { addToast } = useNotifications();
  const { socket } = useSocket();

  const [canteens, setCanteens] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [selectedCanteen, setSelectedCanteen] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [loading, setLoading] = useState(true);

  const fetchCanteenData = useCallback(async () => {
    try {
      const [canteenRes, menuRes, myOrdRes] = await Promise.all([
        api.get('/canteens'),
        api.get(`/menu?vegOnly=${vegOnly}&canteenSlug=${selectedCanteen}&search=${searchQuery}`),
        user ? api.get('/orders/my').catch(() => null) : Promise.resolve(null),
      ]);

      if (canteenRes.data.success) {
        setCanteens(canteenRes.data.canteens || []);
      }
      if (menuRes.data.success) {
        setMenuItems(menuRes.data.menu || menuRes.data.items || menuRes.data.menuItems || []);
      }
      if (myOrdRes?.data?.success) {
        setMyOrders(myOrdRes.data.orders || []);
      }
    } catch (err) {
      console.warn('Canteen fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, [vegOnly, selectedCanteen, searchQuery, user]);

  useEffect(() => {
    fetchCanteenData();
  }, [fetchCanteenData]);

  useEffect(() => {
    if (!socket) return;
    const onStockOrOrder = () => fetchCanteenData();
    socket.on('canteen:stock', onStockOrOrder);
    socket.on('order:updated', onStockOrOrder);
    return () => {
      socket.off('canteen:stock', onStockOrOrder);
      socket.off('order:updated', onStockOrOrder);
    };
  }, [socket, fetchCanteenData]);

  const handleQtyChange = (itemId, delta) => {
    const targetItem = menuItems.find((m) => m._id === itemId);
    const maxStock = targetItem?.availableQuantity ?? targetItem?.availableStock ?? 20;
    setQuantities((prev) => {
      const current = prev[itemId] || 1;
      const nextVal = Math.max(1, Math.min(maxStock, current + delta));
      return { ...prev, [itemId]: nextVal };
    });
  };

  const handleAddToCart = (item) => {
    const qty = quantities[item._id] || 1;
    addToCart(item, qty);
    addToast(`Added ${qty} × ${item.name} to cart!`, 'success');
  };

  const getItemCountInCart = (itemId) => {
    const found = cartItems.find((i) => i._id === itemId);
    return found ? found.quantity : 0;
  };

  const canteenTabs = [
    { label: 'All Items (6)', slug: 'all' },
    { label: 'Main Canteen', slug: 'main-canteen' },
    { label: 'Cafe Coffee Day', slug: 'cafe-coffee-day' },
    { label: 'Juice & Shake Corner', slug: 'juice-corner' },
    { label: 'Food Court Specials', slug: 'food-court-specials' },
  ];

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Dining Radar Banner */}
      <div className="p-4 rounded-2xl bg-orange-500/10 border border-orange-400/30 flex flex-wrap items-center justify-between gap-3 text-sm">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/20">
            <Utensils className="w-4 h-4" />
          </div>
          <span className="font-bold text-[var(--heading)]">
            Main Canteen: Open • <span className="text-orange-400 font-mono">LIVE LINE RADAR</span>
          </span>
          <span className="text-[var(--body-muted)] hidden sm:inline">
            Kitchen rush: <strong className="text-[var(--text-secondary)]">Normal</strong> • Average ticket prep ~8 mins
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="flex items-center gap-1 text-slate-700">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Contactless Pickup
          </span>
          <span className="flex items-center gap-1 text-brand-700 font-mono font-bold bg-white px-2.5 py-0.5 rounded-lg border border-indigo-100 shadow-2xs">
            Meal Credits: ₹{user ? user.mealCredits || 640 : 640}
          </span>
        </div>
      </div>

      {/* Main Title & Live Counters */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-brand-700 uppercase tracking-wider block mb-1">
            ORDER AHEAD · SKIP THE QUEUE
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Campus Dining & Canteen
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Pre-order meals, skip the rush queues, and pick up fresh on schedule.
          </p>
        </div>

        {/* Counter Stats */}
        <div className="flex items-center gap-3">
          <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs text-center min-w-[90px]">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Daily Special</span>
            <span className="text-sm font-black text-slate-900">14 Dishes</span>
          </div>
          <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs text-center min-w-[90px]">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Kitchen Load</span>
            <span className="text-sm font-black text-emerald-600">34% Low</span>
          </div>
          <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs text-center min-w-[90px]">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Active Counters</span>
            <span className="text-sm font-black text-brand-600">5 Open</span>
          </div>
        </div>
      </div>

      {/* Search & Veg Only Toggle */}
      <div className="campus-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search rolls, pizzas, cold brew, thali..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center">
          <span className="text-xs font-bold text-slate-700">Veg Only</span>
          <button
            type="button"
            onClick={() => setVegOnly((prev) => !prev)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
              vegOnly ? 'bg-emerald-600' : 'bg-slate-300'
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                vegOnly ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Canteen Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {canteenTabs.map((tab) => (
          <button
            key={tab.slug}
            onClick={() => setSelectedCanteen(tab.slug)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition shrink-0 ${
              selectedCanteen === tab.slug
                ? 'bg-[#111827] text-white shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active Orders & 6-Digit Pickup Codes Strip */}
      {myOrders.length > 0 && (
        <div className="p-4 rounded-2xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-emerald-900">
            <QrCode className="w-4 h-4 text-emerald-600" />
            <span>Your Live Orders & 6-Digit Counter Pickup Codes:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {myOrders.slice(0, 3).map((ord) => (
              <span
                key={ord._id}
                className="inline-flex items-center gap-2 px-3 py-1 rounded-xl bg-white border border-emerald-200 text-slate-900 font-mono font-bold shadow-2xs"
              >
                <span>
                  {ord.orderNumber} • Code: <strong className="text-emerald-700">{ord.verificationCode || '------'}</strong> ({ord.orderStatus || ord.status})
                </span>
                {ord.verificationCode && (
                  <LiquidCopyButton
                    value={ord.verificationCode}
                    label="Copy"
                    variant="emerald"
                    size="sm"
                  />
                )}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Food Cards Grid matching Stitch Image 3 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {menuItems.map((item) => {
          const qty = quantities[item._id] || 1;
          const cartCount = getItemCountInCart(item._id);

          return (
            <div
              key={item._id}
              className="campus-card overflow-hidden flex flex-col justify-between group"
            >
              <div>
                {/* Image Header with Veg Badge & Rating */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Veg Indicator Pill */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/90 backdrop-blur-xs shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span className="text-[10px] font-bold text-slate-800">Veg</span>
                  </div>

                  {/* Rating Pill */}
                  <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/90 backdrop-blur-xs shadow-sm text-xs font-bold text-slate-900">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{item.rating || 4.8} ({item.reviewsCount || 98})</span>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                      {item.name}
                    </h3>
                    <span className="text-lg font-black text-slate-900 font-mono shrink-0">
                      ₹{item.price}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-5 pt-0 flex items-center gap-2">
                {/* Quantity Switcher */}
                <CartStepper
                  value={qty}
                  min={1}
                  max={item.availableQuantity ?? item.availableStock ?? 20}
                  onDecrement={() => handleQtyChange(item._id, -1)}
                  onIncrement={() => handleQtyChange(item._id, 1)}
                  accent="orange"
                />

                {/* Add to Cart or Unavailable / In Cart Button */}
                {!item.isAvailable || item.availableStock === 0 ? (
                  <button
                    disabled
                    className="flex-1 py-2 bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-not-allowed"
                  >
                    Currently Unavailable
                  </button>
                ) : cartCount > 0 ? (
                  <button
                    onClick={() => setIsCartOpen(true)}
                    className="flex-1 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{cartCount} in Cart • View</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleAddToCart(item)}
                    className="flex-1 py-2 bg-[#111827] hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Add to Cart</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Service Quality Badges matching Stitch image 3 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        <div className="campus-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900">HACCP Certified Kitchen</h4>
            <p className="text-[11px] text-slate-500">Daily thermal audits & high grade ingredients</p>
          </div>
        </div>

        <div className="campus-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-brand-600 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900">Instant Digital Token</h4>
            <p className="text-[11px] text-slate-500">Show QR directly at express pickup counter</p>
          </div>
        </div>

        <div className="campus-card p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900">Class Slot Scheduling</h4>
            <p className="text-[11px] text-slate-500">Synchronized with your lecture timetable</p>
          </div>
        </div>
      </div>

    </div>
  );
};

export default CanteenPage;
