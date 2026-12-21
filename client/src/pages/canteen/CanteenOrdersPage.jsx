import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { exportToCsv } from '../../utils/exportCsv';
import {
  ShoppingBag,
  Search,
  CheckCircle2,
  Clock,
  DollarSign,
  Utensils,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  RefreshCw,
  Download
} from 'lucide-react';

const CanteenOrdersPage = () => {
  const { socket } = useSocket();
  const [orders, setOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmCancelOrder, setConfirmCancelOrder] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  const PIPELINE_STAGES = [
    { key: 'PLACED', label: 'Pending' },
    { key: 'CONFIRMED', label: 'Accepted' },
    { key: 'PREPARING', label: 'Preparing' },
    { key: 'READY', label: 'Ready' },
    { key: 'COLLECTED', label: 'Completed' },
  ];

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/orders/canteen/orders');
      if (res.data.success) {
        setOrders(res.data.orders || []);
      }
    } catch (err) {
      console.warn('Canteen orders load notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (!socket) return;
    const onOrderChange = () => fetchOrders();
    socket.on('canteen:order', onOrderChange);
    socket.on('order:updated', onOrderChange);
    return () => {
      socket.off('canteen:order', onOrderChange);
      socket.off('order:updated', onOrderChange);
    };
  }, [socket, fetchOrders]);

  const handleUpdateStatus = async (orderId, newStatus) => {
    try {
      setActionLoading(true);
      const res = await api.put(`/orders/${orderId}/status`, { status: newStatus });
      if (res.data.success) {
        showToast(`Order status updated to: ${newStatus}`);
        fetchOrders();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update order status');
    } finally {
      setActionLoading(false);
    }
  };

  const getOrderState = (o) => o.orderStatus || o.status || 'PLACED';

  const filtered = orders.filter((o) => {
    const st = getOrderState(o);
    const matchesStatus = statusFilter === 'ALL' || st === statusFilter;
    const matchesSearch =
      !searchTerm ||
      o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.transactionId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.verificationCode?.includes(searchTerm) ||
      o.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.user?.enrollmentNo?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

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
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Kitchen Orders Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time incoming orders, transaction IDs, pickup timers, and kitchen status updates.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-canteen-orders',
                ['Order Number', 'Code', 'Student', 'Enrollment', 'Amount', 'Payment Status', 'Order Status', 'Pickup Time'],
                filtered.map((o) => [
                  o.orderNumber,
                  o.verificationCode || '',
                  o.user?.name || '',
                  o.user?.enrollmentNo || '',
                  o.totalAmount || 0,
                  o.paymentStatus || 'PENDING',
                  getOrderState(o),
                  o.pickupTime || 'Now',
                ])
              )
            }
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-4 py-2 rounded-xl text-xs font-bold border border-slate-800 transition flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={fetchOrders}
            className="bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white px-4 py-2 rounded-xl text-xs font-bold border border-slate-800 transition flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Queue</span>
          </button>
        </div>
      </div>

      {/* 5-Stage Visual Order Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {PIPELINE_STAGES.map((stage, idx) => {
          const count = orders.filter((o) => getOrderState(o) === stage.key).length;
          const active = statusFilter === stage.key;
          return (
            <button
              key={stage.key}
              type="button"
              onClick={() => setStatusFilter(active ? 'ALL' : stage.key)}
              className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                active
                  ? 'border-orange-500 bg-orange-500/15'
                  : 'bg-slate-900/60 border-slate-800 hover:border-orange-500/40'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <span>{idx + 1}. {stage.label}</span>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 hidden sm:inline" />
                )}
              </div>
              <div className="text-2xl font-black text-white mt-1">{count}</div>
            </button>
          );
        })}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search Order ID (#CN-...), Transaction ID, Code, Student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {['ALL', 'PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'COLLECTED', 'CANCELLED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Order ID & Code</th>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Student & Enrollment</th>
                <th className="p-4">Items Ordered</th>
                <th className="p-4">Total Amount</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Order Status</th>
                <th className="p-4">Pickup Time</th>
                <th className="p-4 text-right">Kitchen Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-12 text-slate-500">
                    No matching orders in the queue.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <div className="font-mono font-bold text-white text-sm">{o.orderNumber}</div>
                      <div className="inline-flex items-center gap-1 font-mono text-orange-400 font-black text-xs mt-0.5">
                        <Sparkles className="w-3 h-3" />
                        Code: {o.verificationCode || '583921'}
                      </div>
                    </td>

                    <td className="p-4 font-mono font-bold text-slate-400">
                      {o.transactionId || 'TXN-982734'}
                    </td>

                    <td className="p-4">
                      <div className="font-bold text-slate-200">{o.user?.name || 'Walk-in Student'}</div>
                      <div className="text-[11px] font-mono text-slate-500">{o.user?.enrollmentNo || 'STU-2026'}</div>
                    </td>

                    <td className="p-4 max-w-xs">
                      <div className="space-y-0.5">
                        {o.items?.map((it, idx) => (
                          <div key={idx} className="text-slate-300 text-xs">
                            <span className="font-bold text-white">{it.quantity} ×</span> {it.name}
                          </div>
                        ))}
                      </div>
                    </td>

                    <td className="p-4 font-mono font-bold text-emerald-400 text-sm">
                      ₹{o.totalAmount}
                    </td>

                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                        {o.paymentStatus}
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase ${
                          getOrderState(o) === 'READY'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-pulse'
                            : getOrderState(o) === 'PREPARING'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : getOrderState(o) === 'COLLECTED'
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : getOrderState(o) === 'CANCELLED'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {getOrderState(o)}
                      </span>
                    </td>

                    <td className="p-4 text-slate-400 font-mono">
                      {o.pickupTime || 'Now (10m)'}
                    </td>

                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      {getOrderState(o) === 'PLACED' && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(o._id, 'CONFIRMED')}
                            disabled={actionLoading}
                            className="px-2.5 py-1 bg-blue-500/20 text-blue-300 border border-blue-500/30 hover:bg-blue-500/30 font-bold rounded-lg text-[11px] cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => setConfirmCancelOrder(o)}
                            disabled={actionLoading}
                            className="px-2 py-1 bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 font-bold rounded-lg text-[11px] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {(getOrderState(o) === 'PLACED' || getOrderState(o) === 'CONFIRMED') && (
                        <button
                          onClick={() => handleUpdateStatus(o._id, 'PREPARING')}
                          disabled={actionLoading}
                          className="px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 font-bold rounded-lg text-[11px] cursor-pointer"
                        >
                          Start Prep
                        </button>
                      )}
                      {getOrderState(o) === 'PREPARING' && (
                        <button
                          onClick={() => handleUpdateStatus(o._id, 'READY')}
                          disabled={actionLoading}
                          className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 font-bold rounded-lg text-[11px] cursor-pointer"
                        >
                          Mark Ready
                        </button>
                      )}
                      {getOrderState(o) === 'READY' && (
                        <button
                          onClick={() => handleUpdateStatus(o._id, 'COLLECTED')}
                          disabled={actionLoading}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-[11px] cursor-pointer"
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

      {confirmCancelOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white">Cancel Canteen Order?</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Cancel <strong className="text-white">{confirmCancelOrder.orderNumber}</strong> for{' '}
              <strong className="text-white">{confirmCancelOrder.user?.name || 'Student'}</strong> (₹
              {confirmCancelOrder.totalAmount})? The student will receive a cancellation alert immediately.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCancelOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={async () => {
                  const targetId = confirmCancelOrder._id;
                  setConfirmCancelOrder(null);
                  await handleUpdateStatus(targetId, 'CANCELLED');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CanteenOrdersPage;
