import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { exportToCsv } from '../../utils/exportCsv';
import {
  CreditCard,
  Search,
  CheckCircle2,
  DollarSign,
  Calendar,
  Clock,
  User,
  ShieldCheck,
  TrendingUp,
  Download
} from 'lucide-react';

const CanteenTransactionsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState({
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
    totalEarnings: 0,
    cancelledAmount: 0,
    totalOrders: 0,
    completedOrders: 0,
    bestSellers: [],
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const res = await api.get('/orders/canteen/transactions');
      if (res.data.success) {
        setTransactions(res.data.transactions || []);
        if (res.data.analytics) {
          setAnalytics(res.data.analytics);
        }
      }
    } catch (err) {
      console.warn('Transactions load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const totalRevenue = analytics.totalEarnings || transactions.reduce((acc, curr) => acc + curr.totalAmount, 0);

  const formatItems = (items) =>
    Array.isArray(items)
      ? items.map((it) => `${it.quantity || 1}x ${it.name}`).join(', ')
      : items || '—';

  const filtered = transactions.filter((t) => {
    return (
      !searchTerm ||
      t.transactionId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.enrollmentNo?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase mb-2">
            <CreditCard className="w-3.5 h-3.5" />
            Financial Audit Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Transaction Details & Settlement
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Reconcile verified student dining payments, gateway transaction references, and payment timestamps.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-canteen-earnings',
                ['Transaction ID', 'Order Number', 'Student', 'Enrollment', 'Items', 'Amount', 'Method', 'Status', 'Date'],
                filtered.map((t) => [
                  t.transactionId,
                  t.orderNumber,
                  t.studentName || t.user?.name || 'Student',
                  t.enrollmentNo || t.user?.enrollmentNo || '',
                  formatItems(t.items),
                  t.totalAmount,
                  t.paymentMethod,
                  t.paymentStatus,
                  new Date(t.createdAt).toLocaleString(),
                ])
              )
            }
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export Ledger CSV
          </button>

          <div className="bg-slate-900/90 border border-emerald-500/30 px-5 py-3 rounded-2xl flex items-center gap-3">
            <DollarSign className="w-6 h-6 text-emerald-400" />
            <div>
              <div className="text-[10px] font-bold text-slate-400 uppercase">Settled Total Revenue</div>
              <div className="text-xl font-black text-emerald-400">₹{totalRevenue}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Earnings & Sales Analytics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">Today's Earnings</span>
          <div className="text-2xl font-black text-emerald-400 mt-1">₹{analytics.todayEarnings}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">Weekly Earnings</span>
          <div className="text-2xl font-black text-cyan-400 mt-1">₹{analytics.weeklyEarnings}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">Monthly Earnings</span>
          <div className="text-2xl font-black text-indigo-400 mt-1">₹{analytics.monthlyEarnings}</div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400">Paid / Cancelled</span>
          <div className="text-lg font-black text-white mt-1">
            {analytics.completedOrders} paid <span className="text-xs text-rose-400">(₹{analytics.cancelledAmount} cancelled)</span>
          </div>
        </div>
      </div>

      {/* Best Selling Dishes */}
      {analytics.bestSellers?.length > 0 && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-orange-400" /> Best-Selling Dishes
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
            {analytics.bestSellers.map((dish, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <p className="font-bold text-white text-xs truncate">{dish.name}</p>
                <p className="text-[11px] text-emerald-400 font-mono font-bold mt-1">
                  {dish.unitsSold ?? dish.quantity ?? 0} sold • ₹{dish.revenue}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by Transaction ID (TXN-...), Order #, Student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Order ID</th>
                <th className="p-4">Student & Enrollment</th>
                <th className="p-4">Items & Portions</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Payment Method</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-500">
                    No verified transaction records found.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <span className="font-mono font-bold text-emerald-400">{t.transactionId}</span>
                    </td>

                    <td className="p-4 font-mono font-bold text-white">
                      {t.orderNumber}
                    </td>

                    <td className="p-4">
                      <div className="font-bold text-slate-200">{t.studentName || t.user?.name || 'Student'}</div>
                      <div className="text-[11px] font-mono text-slate-500">{t.enrollmentNo || t.user?.enrollmentNo || '—'}</div>
                    </td>

                    <td className="p-4 text-slate-300 max-w-xs truncate">
                      {formatItems(t.items)}
                    </td>

                    <td className="p-4 font-mono font-black text-emerald-400 text-sm">
                      ₹{t.totalAmount}
                    </td>

                    <td className="p-4 font-mono text-slate-400">
                      {t.paymentMethod}
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 uppercase">
                        {t.paymentStatus}
                      </span>
                    </td>

                    <td className="p-4 text-right font-mono text-slate-400">
                      {new Date(t.createdAt).toLocaleDateString('en-GB')}{' '}
                      <span className="text-slate-500">
                        {new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default CanteenTransactionsPage;
