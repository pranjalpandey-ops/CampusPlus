import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import PageTransition from '../../components/PageTransition';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  UtensilsCrossed,
  ShoppingBag,
  CreditCard,
  Flame,
  CheckCircle2,
  Clock,
  TrendingUp,
  ArrowRight,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';

const CANTEEN_COLORS = ['#F59E0B', '#EA580C', '#10B981', '#06B6D4', '#8B5CF6', '#F43F5E'];

const CanteenDashboard = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const canteenTitle = user?.canteenName || 'Main Canteen';
  const canteenId = user?.canteenId;

  const [stats, setStats] = useState({
    todayOrders: 0,
    pendingOrders: 0,
    preparingOrders: 0,
    readyOrders: 0,
    todayRevenue: 0,
    totalTransactions: 0,
    availableItems: 0,
    unavailableItems: 0,
  });

  const [activeOrders, setActiveOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [menuList, setMenuList] = useState([]);
  const [salesPeriod, setSalesPeriod] = useState('DAILY'); // DAILY | WEEKLY | MONTHLY
  const [loading, setLoading] = useState(true);

  const fetchCanteenData = useCallback(async () => {
    try {
      setLoading(true);
      const ordersRes = await api.get('/orders/canteen/orders');
      if (ordersRes.data.success) {
        const orders = ordersRes.data.orders || [];
        setAllOrders(orders);
        setActiveOrders(orders.slice(0, 6));

        const getStatus = (o) => o.orderStatus || o.status || 'PLACED';
        const pending = orders.filter((o) => ['PLACED', 'CONFIRMED'].includes(getStatus(o))).length;
        const preparing = orders.filter((o) => getStatus(o) === 'PREPARING').length;
        const ready = orders.filter((o) => getStatus(o) === 'READY').length;
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const todayRev = orders
          .filter((o) => o.paymentStatus === 'SUCCESS' && new Date(o.createdAt) >= startOfDay)
          .reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);

        setStats((prev) => ({
          ...prev,
          todayOrders: orders.filter((o) => new Date(o.createdAt) >= startOfDay).length || orders.length,
          pendingOrders: pending,
          preparingOrders: preparing,
          readyOrders: ready,
          todayRevenue: todayRev,
          totalTransactions: orders.filter((o) => o.paymentStatus === 'SUCCESS').length,
        }));
      }

      const menuRes = await api.get(`/canteen/menu?canteenId=${canteenId || ''}`);
      if (menuRes.data.success) {
        const menu = menuRes.data.menu || [];
        setMenuList(menu);
        const avail = menu.filter((m) => m.isAvailable).length;
        const unavail = menu.filter((m) => !m.isAvailable).length;
        setStats((prev) => ({
          ...prev,
          availableItems: avail,
          unavailableItems: unavail,
        }));
      }
    } catch (err) {
      console.warn('Canteen dashboard load notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, [canteenId]);

  const totalSalesData = useMemo(() => {
    const validOrders = allOrders.filter((o) => (o.orderStatus || o.status) !== 'CANCELLED');
    const byKey = {};

    if (salesPeriod === 'DAILY') {
      for (let i = 6; i >= 0; i--) {
        const dt = new Date();
        dt.setDate(dt.getDate() - i);
        const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        const label = dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        byKey[iso] = { iso, date: label, sales: 0, orders: 0 };
      }
      validOrders.forEach((o) => {
        const dt = o.createdAt ? new Date(o.createdAt) : new Date();
        const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
        const label = dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        if (!byKey[iso]) byKey[iso] = { iso, date: label, sales: 0, orders: 0 };
        byKey[iso].sales += Number(o.totalAmount) || 0;
        byKey[iso].orders += 1;
      });
    } else if (salesPeriod === 'WEEKLY') {
      validOrders.forEach((o) => {
        const dt = o.createdAt ? new Date(o.createdAt) : new Date();
        const day = dt.getDay();
        const diffToMon = (day === 0 ? -6 : 1) - day;
        const weekStart = new Date(dt);
        weekStart.setDate(dt.getDate() + diffToMon);
        const iso = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;
        const label = `Wk ${weekStart.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}`;
        if (!byKey[iso]) byKey[iso] = { iso, date: label, sales: 0, orders: 0 };
        byKey[iso].sales += Number(o.totalAmount) || 0;
        byKey[iso].orders += 1;
      });
    } else {
      validOrders.forEach((o) => {
        const dt = o.createdAt ? new Date(o.createdAt) : new Date();
        const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
        const label = dt.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
        if (!byKey[iso]) byKey[iso] = { iso, date: label, sales: 0, orders: 0 };
        byKey[iso].sales += Number(o.totalAmount) || 0;
        byKey[iso].orders += 1;
      });
    }

    return Object.values(byKey).sort((a, b) => a.iso.localeCompare(b.iso));
  }, [allOrders, salesPeriod]);

  const itemsSoldData = useMemo(() => {
    const byItem = {};
    allOrders
      .filter((o) => (o.orderStatus || o.status) !== 'CANCELLED')
      .forEach((o) => {
        (o.items || []).forEach((item) => {
          const itemName = item.name || 'Item';
          byItem[itemName] = (byItem[itemName] || 0) + (Number(item.quantity) || 1);
        });
      });
    return Object.entries(byItem)
      .map(([item, sold]) => ({ item, sold }))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 8);
  }, [allOrders]);

  useEffect(() => {
    fetchCanteenData();
  }, [fetchCanteenData]);

  useEffect(() => {
    if (!socket) return;
    const onOrderEvent = () => fetchCanteenData();
    socket.on('canteen:order', onOrderEvent);
    socket.on('order:updated', onOrderEvent);
    socket.on('canteen:stock', onOrderEvent);
    return () => {
      socket.off('canteen:order', onOrderEvent);
      socket.off('order:updated', onOrderEvent);
      socket.off('canteen:stock', onOrderEvent);
    };
  }, [socket, fetchCanteenData]);

  return (
    <PageTransition className="space-y-6 max-w-[1600px] w-full mx-auto">
      {/* Canteen Specific Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1226] via-[#131B36] to-[#0D1528] border border-orange-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/15 border border-orange-500/35 text-orange-700 dark:text-orange-300 text-xs font-bold uppercase tracking-wider">
              <UtensilsCrossed className="w-4 h-4" />
              Canteen Kitchen
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
              {canteenTitle} Dashboard
            </h1>
            <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
              Check live orders, verify 6-digit pickup codes, update stock availability, and manage today's specials.
            </p>
          </div>

          <Link
            to="/canteen/verify"
            className="inline-flex shrink-0 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all shadow-xl items-center gap-2 text-sm"
          >
            <ShieldCheck className="w-5 h-5" />
            <span>Verify 6-Digit Order Token</span>
          </Link>
        </div>
      </div>

      {/* 8 Metric Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Today's Orders</span>
            <h3 className="text-2xl font-black text-white mt-0.5">{stats.todayOrders}</h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">In Preparation</span>
            <h3 className="text-2xl font-black text-amber-400 mt-0.5">{stats.preparingOrders}</h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Ready for Pickup</span>
            <h3 className="text-2xl font-black text-emerald-400 mt-0.5">{stats.readyOrders}</h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <CreditCard className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Today's Revenue</span>
            <h3 className="text-2xl font-black text-emerald-400 mt-0.5">₹{stats.todayRevenue}</h3>
          </div>
        </div>
      </div>

      {/* Canteen Analytics Section: ONLY Total Sales & Items Sold */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Total Sales (₹)</h3>
            </div>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl bg-slate-950/70 border border-slate-800 p-0.5 text-[11px] font-bold">
                {['DAILY', 'WEEKLY', 'MONTHLY'].map((period) => (
                  <button
                    key={period}
                    type="button"
                    onClick={() => setSalesPeriod(period)}
                    className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                      salesPeriod === period
                        ? 'text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    style={
                      salesPeriod === period
                        ? { backgroundColor: 'var(--role-primary, #C2410C)' }
                        : undefined
                    }
                  >
                    {period.charAt(0) + period.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                ₹{totalSalesData.reduce((sum, d) => sum + d.sales, 0)}
              </span>
            </div>
          </div>
          <div className="h-64 w-full notranslate">
            {totalSalesData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No sales recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={totalSalesData} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis
                    tickFormatter={(v) => `₹${v}`}
                    tick={{ fontSize: 12, fill: '#94A3B8' }}
                  />
                  <Tooltip
                    formatter={(val) => [`₹${val}`, 'Total Sales']}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: '12px',
                      color: 'var(--heading)',
                    }}
                  />
                  <Bar dataKey="sales" name="Total Sales (₹)" fill="#10B981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Items Sold</h3>
            </div>
            <span className="text-xs font-mono font-bold text-amber-400">
              {itemsSoldData.reduce((sum, d) => sum + d.sold, 0)} units
            </span>
          </div>
          <div className="h-64 w-full notranslate">
            {itemsSoldData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No items sold yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={itemsSoldData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="item" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: '12px',
                      color: 'var(--heading)',
                    }}
                  />
                  <Bar dataKey="sold" name="Units Sold" radius={[8, 8, 0, 0]}>
                    {itemsSoldData.map((_, idx) => (
                      <Cell key={idx} fill={CANTEEN_COLORS[idx % CANTEEN_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/canteen/orders"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-orange-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-orange-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-orange-400 transition-colors">
            Incoming Orders & Kitchen Queue
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Update order statuses (Preparing, Ready for Pickup) and view student transaction IDs.
          </p>
        </Link>

        <Link
          to="/canteen/special"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-amber-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors">
            Today's Special Spotlight
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Set special dishes of the day with limited portions and automatic date-based validity.
          </p>
        </Link>

        <Link
          to="/canteen/availability"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors">
            Live Item In-Stock Toggles
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Mark items as In-Stock or Sold Out in real-time to prevent student checkouts.
          </p>
        </Link>
      </div>

      {/* Active Orders List Preview */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-orange-400" />
            Active Kitchen Orders ({activeOrders.length})
          </h3>
          <Link to="/canteen/orders" className="text-xs font-bold text-orange-400 hover:underline">
            View All Orders →
          </Link>
        </div>

        <div className="divide-y divide-slate-800">
          {activeOrders.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No orders active currently in the kitchen queue.
            </div>
          ) : (
            activeOrders.map((o) => (
              <div key={o._id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-white text-sm">{o.orderNumber}</span>
                    <span className="text-xs text-slate-400">• {o.user?.name}</span>
                    <span className="font-mono text-orange-400 text-xs font-bold">
                      Code: {o.verificationCode || '583921'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {o.items?.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono font-bold text-emerald-400">₹{o.totalAmount}</div>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                      o.status === 'READY'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : o.status === 'PREPARING'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {o.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </PageTransition>
  );
};

export default CanteenDashboard;
