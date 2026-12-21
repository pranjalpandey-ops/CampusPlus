import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import {
  UtensilsCrossed,
  Search,
  CheckCircle2,
  Clock,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ShoppingBag,
  Filter,
  Check,
  X,
  Plus,
  Flame,
  Coffee,
  ShieldCheck,
  Zap
} from 'lucide-react';

const CanteenOwnerPortal = () => {
  const { user } = useAuth();
  const [canteen, setCanteen] = useState(null);
  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('orders'); // 'orders', 'menu', 'verify'

  // Token verification box state
  const [tokenInput, setTokenInput] = useState('');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  // Filter orders
  const [orderFilter, setOrderFilter] = useState('ALL'); // 'ALL', 'PENDING', 'READY', 'COMPLETED'
  const [searchTerm, setSearchTerm] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchCanteenData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      // 1. Get my canteen profile
      const myCanteenRes = await axios.get('http://localhost:5000/api/canteens/me', { headers });
      const currentCanteen = myCanteenRes.data.canteen;
      setCanteen(currentCanteen);

      if (currentCanteen) {
        // 2. Get orders scoped for this canteen
        const ordersRes = await axios.get(`http://localhost:5000/api/orders/canteen/${currentCanteen._id}`, { headers });
        setOrders(ordersRes.data.orders || []);

        // 3. Get menu items for this canteen
        const menuRes = await axios.get(`http://localhost:5000/api/canteens/${currentCanteen._id}/menu`);
        setMenuItems(menuRes.data.menu || []);
      }
    } catch (err) {
      console.error('Error loading canteen admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCanteenData();
  }, []);

  // Update order status
  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await axios.patch(`http://localhost:5000/api/orders/${orderId}/status`, { status: newStatus }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast(`Order status updated to ${newStatus}`);
      fetchCanteenData();
    } catch (err) {
      console.error('Error updating order:', err);
      showToast('Failed to update order status');
    } finally {
      setActionLoading(false);
    }
  };

  // Verify Pickup Token (ACP-XXXX)
  const handleVerifyToken = async (e) => {
    e.preventDefault();
    if (!tokenInput.trim() || !canteen) return;
    try {
      setVerifying(true);
      setVerifyResult(null);
      const token = localStorage.getItem('token');
      const res = await axios.post('http://localhost:5000/api/orders/verify-token', {
        pickupCode: tokenInput.trim(),
        canteenId: canteen._id
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setVerifyResult({
        success: true,
        message: res.data.message,
        order: res.data.order
      });
      setTokenInput('');
      fetchCanteenData();
    } catch (err) {
      setVerifyResult({
        success: false,
        message: err.response?.data?.message || 'Token verification failed. Please check the code.'
      });
    } finally {
      setVerifying(false);
    }
  };

  // Toggle item availability
  const handleToggleAvailability = async (itemId, currentVal) => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`http://localhost:5000/api/canteens/menu/${itemId}/availability`, {
        isAvailable: !currentVal
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMenuItems(prev => prev.map(item => item._id === itemId ? { ...item, isAvailable: !currentVal } : item));
      showToast(`Item availability toggled`);
    } catch (err) {
      console.error('Error toggling availability:', err);
      showToast('Failed to toggle item availability');
    }
  };

  // Toggle Daily Special
  const handleToggleSpecial = async (itemId, currentVal) => {
    try {
      const token = localStorage.getItem('token');
      await axios.patch(`http://localhost:5000/api/canteens/menu/${itemId}/special`, {
        isSpecial: !currentVal
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMenuItems(prev => prev.map(item => item._id === itemId ? { ...item, isSpecial: !currentVal } : item));
      showToast(currentVal ? 'Removed from Daily Special' : 'Featured in Daily Special!');
    } catch (err) {
      console.error('Error toggling special:', err);
      showToast('Failed to toggle daily special status');
    }
  };

  // Filtered orders
  const filteredOrders = orders.filter(order => {
    const matchesFilter = orderFilter === 'ALL' || order.orderStatus === orderFilter;
    const matchesSearch = !searchTerm ||
      order.orderId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.pickupCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.paymentId?.razorpayPaymentId?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Calculate Metrics
  const totalRevenue = orders
    .filter(o => o.paymentStatus === 'PAID')
    .reduce((acc, curr) => acc + (curr.totalAmount || 0), 0);
  const totalOrdersCount = orders.length;
  const pendingOrdersCount = orders.filter(o => o.orderStatus === 'PENDING' || o.orderStatus === 'PREPARING').length;
  const completedOrdersCount = orders.filter(o => o.orderStatus === 'COMPLETED').length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Toast Notification */}
        {toastMsg && (
          <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-semibold text-sm">{toastMsg}</span>
          </div>
        )}

        {/* Header Banner */}
        <div className="bg-gradient-to-r from-orange-900/60 via-amber-900/40 to-slate-900 border border-orange-500/20 rounded-3xl p-6 sm:p-8 mb-8 shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 border border-orange-400/30 text-orange-300 text-xs font-bold uppercase tracking-wider mb-3">
                <UtensilsCrossed className="w-3.5 h-3.5" />
                Canteen Partner Portal
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                {canteen ? canteen.name : 'Canteen Admin Management'}
              </h1>
              <p className="text-slate-400 text-sm sm:text-base mt-1.5 flex items-center gap-2">
                <span>{canteen?.location || 'Campus Food Node'}</span>
                <span>•</span>
                <span className="text-orange-400 font-semibold">{canteen?.operatingHours || '08:00 AM - 09:00 PM'}</span>
                <span>•</span>
                <span className="text-emerald-400">Authenticated: {user?.email}</span>
              </p>
            </div>

            {/* Quick Verification Code Bar */}
            <form onSubmit={handleVerifyToken} className="bg-slate-900/90 border border-orange-500/30 p-3.5 rounded-2xl shadow-xl flex items-center gap-2.5 max-w-md w-full">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Enter 4-Digit Code (e.g. ACP-5492)"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                  className="w-full bg-slate-950/80 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-orange-400 font-mono font-bold tracking-wider text-sm focus:outline-none focus:border-orange-500 placeholder:text-slate-600 uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={verifying || !tokenInput}
                className="bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-all shadow-md disabled:opacity-50 text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {verifying ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                Verify Token
              </button>
            </form>
          </div>

          {/* Token verification feedback modal/alert */}
          {verifyResult && (
            <div className={`mt-5 p-4 rounded-2xl border ${verifyResult.success ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-200' : 'bg-red-950/50 border-red-500/30 text-red-200'} flex items-start justify-between gap-4 animate-in fade-in`}>
              <div className="flex items-start gap-3">
                {verifyResult.success ? <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />}
                <div>
                  <h4 className="font-bold text-sm">{verifyResult.success ? 'Token Verified Successfully' : 'Verification Error'}</h4>
                  <p className="text-xs text-slate-300 mt-0.5">{verifyResult.message}</p>
                  {verifyResult.order && (
                    <div className="mt-2 text-xs font-mono bg-slate-900/80 p-2.5 rounded-lg border border-slate-800 text-slate-300">
                      <div><strong className="text-orange-300">Customer:</strong> {verifyResult.order.user?.name} ({verifyResult.order.user?.studentId || 'ID N/A'})</div>
                      <div><strong className="text-orange-300">Order ID:</strong> {verifyResult.order.orderId} | <strong className="text-orange-300">Txn:</strong> {verifyResult.order.paymentId?.razorpayPaymentId || 'PAID-CAMPUS'}</div>
                      <div><strong className="text-orange-300">Items:</strong> {verifyResult.order.items?.map(i => `${i.menuItem?.name || 'Item'} x${i.quantity}`).join(', ')}</div>
                      <div className="mt-1 text-emerald-400 font-bold">Status marked: {verifyResult.order.orderStatus}</div>
                    </div>
                  )}
                </div>
              </div>
              <button onClick={() => setVerifyResult(null)} className="text-slate-400 hover:text-white text-xs">Dismiss</button>
            </div>
          )}
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Total Orders</p>
              <h3 className="text-2xl font-black text-white">{totalOrdersCount}</h3>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Live Revenue</p>
              <h3 className="text-2xl font-black text-emerald-400">₹{totalRevenue.toLocaleString()}</h3>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">In Prep / Active</p>
              <h3 className="text-2xl font-black text-amber-400">{pendingOrdersCount}</h3>
            </div>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium">Delivered / Done</p>
              <h3 className="text-2xl font-black text-indigo-400">{completedOrdersCount}</h3>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4 mb-6">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'orders'
                ? 'bg-orange-500 text-slate-950 shadow-lg shadow-orange-500/20'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Incoming Orders & Txn Records ({orders.length})
          </button>
          <button
            onClick={() => setActiveTab('menu')}
            className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'menu'
                ? 'bg-orange-500 text-slate-950 shadow-lg shadow-orange-500/20'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            <Flame className="w-4 h-4" />
            Live Menu & Daily Specials ({menuItems.length})
          </button>
        </div>

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            {/* Filters and search bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  placeholder="Search by Order ID, Txn ID, Code, Student..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
                {['ALL', 'PENDING', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'].map(status => (
                  <button
                    key={status}
                    onClick={() => setOrderFilter(status)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      orderFilter === status
                        ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Table */}
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-950/80 text-xs font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="px-5 py-4">Order ID & Code</th>
                      <th className="px-5 py-4">Customer Details</th>
                      <th className="px-5 py-4">Ordered Items</th>
                      <th className="px-5 py-4">Amount & Txn ID</th>
                      <th className="px-5 py-4">Payment</th>
                      <th className="px-5 py-4">Status</th>
                      <th className="px-5 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="text-center py-12 text-slate-500 text-sm">
                          No matching orders found.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map(order => (
                        <tr key={order._id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="px-5 py-4">
                            <div className="font-mono font-bold text-white text-xs">{order.orderId}</div>
                            <div className="inline-flex items-center gap-1.5 mt-1 px-2 py-0.5 rounded-md bg-orange-500/20 text-orange-400 border border-orange-500/30 font-mono text-xs font-black">
                              <Sparkles className="w-3 h-3" />
                              {order.pickupCode}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-bold text-slate-200">{order.user?.name || 'Walk-in Student'}</div>
                            <div className="text-xs text-slate-400">{order.user?.email || 'N/A'}</div>
                            <div className="text-xs text-slate-500">{order.user?.studentId || 'ID: STU-2024'}</div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="space-y-1">
                              {order.items?.map((it, idx) => (
                                <div key={idx} className="text-xs flex items-center justify-between gap-3">
                                  <span className="text-slate-300">{it.menuItem?.name || 'Menu Item'}</span>
                                  <span className="text-slate-400 font-mono">x{it.quantity} (₹{it.price * it.quantity})</span>
                                </div>
                              ))}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <div className="font-bold text-emerald-400 text-sm">₹{order.totalAmount}</div>
                            <div className="text-[11px] font-mono text-slate-500 mt-0.5 truncate max-w-[130px]" title={order.paymentId?.razorpayPaymentId}>
                              Txn: {order.paymentId?.razorpayPaymentId || 'TXN-MOCK-' + order._id.slice(-6)}
                            </div>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              order.paymentStatus === 'PAID'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            }`}>
                              {order.paymentStatus}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                              order.orderStatus === 'COMPLETED'
                                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                : order.orderStatus === 'READY'
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse'
                                : order.orderStatus === 'PREPARING'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-slate-700/50 text-slate-300 border border-slate-600'
                            }`}>
                              {order.orderStatus}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right space-x-2">
                            {order.orderStatus === 'PENDING' && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order._id, 'PREPARING')}
                                disabled={actionLoading}
                                className="px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold hover:bg-amber-500/30 transition-all cursor-pointer"
                              >
                                Start Prep
                              </button>
                            )}

                            {order.orderStatus === 'PREPARING' && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order._id, 'READY')}
                                disabled={actionLoading}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold hover:bg-emerald-500/30 transition-all cursor-pointer"
                              >
                                Mark Ready
                              </button>
                            )}

                            {order.orderStatus === 'READY' && (
                              <button
                                onClick={() => handleUpdateOrderStatus(order._id, 'COMPLETED')}
                                disabled={actionLoading}
                                className="px-3 py-1.5 rounded-lg bg-indigo-500 text-slate-950 text-xs font-bold hover:bg-indigo-400 transition-all cursor-pointer"
                              >
                                Hand Over
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MENU MANAGEMENT TAB */}
        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/40 p-4 rounded-2xl border border-slate-800">
              <div>
                <h3 className="text-lg font-bold text-white">Live Menu Items & Specials</h3>
                <p className="text-xs text-slate-400">Toggle live availability or spotlight items as Chef's Special of the Day</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {menuItems.map(item => (
                <div
                  key={item._id}
                  className={`bg-slate-900/60 border rounded-2xl p-5 relative transition-all duration-300 flex flex-col justify-between ${
                    item.isAvailable ? 'border-slate-800 hover:border-orange-500/40' : 'border-red-900/30 opacity-60'
                  }`}
                >
                  <div>
                    {/* Image & Badges */}
                    <div className="relative h-40 rounded-xl overflow-hidden mb-4 bg-slate-950">
                      <img
                        src={item.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                          item.isVeg ? 'bg-emerald-500 text-slate-950' : 'bg-red-500 text-white'
                        }`}>
                          {item.isVeg ? 'VEG' : 'NON-VEG'}
                        </span>
                        {item.isSpecial && (
                          <span className="px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px] font-black flex items-center gap-1">
                            <Flame className="w-3 h-3 fill-slate-950" />
                            CHEF'S SPECIAL
                          </span>
                        )}
                      </div>

                      <div className="absolute bottom-2.5 right-2.5 bg-slate-950/90 backdrop-blur-md px-3 py-1 rounded-lg border border-slate-700 text-emerald-400 font-black text-sm">
                        ₹{item.price}
                      </div>
                    </div>

                    <h4 className="font-bold text-white text-base">{item.name}</h4>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                    <div className="mt-2 text-xs text-slate-500 flex items-center gap-3">
                      <span>Category: <strong className="text-slate-300">{item.category}</strong></span>
                      <span>Prep Time: <strong className="text-slate-300">{item.preparationTime || 10}m</strong></span>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
                    <button
                      onClick={() => handleToggleAvailability(item._id, item.isAvailable)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        item.isAvailable
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                          : 'bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30'
                      }`}
                    >
                      {item.isAvailable ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                      {item.isAvailable ? 'Available In-Stock' : 'Sold Out / Disabled'}
                    </button>

                    <button
                      onClick={() => handleToggleSpecial(item._id, item.isSpecial)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                        item.isSpecial
                          ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                          : 'bg-slate-800 text-slate-400 hover:text-amber-300 border border-slate-700'
                      }`}
                      title={item.isSpecial ? 'Remove from Special' : 'Mark as Daily Special'}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      {item.isSpecial ? 'Special' : 'Set Special'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CanteenOwnerPortal;
