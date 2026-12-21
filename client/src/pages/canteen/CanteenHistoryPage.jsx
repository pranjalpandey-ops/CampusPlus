import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  History,
  Search,
  CheckCircle2,
  DollarSign,
  Clock,
  User,
  ShoppingBag
} from 'lucide-react';

const CanteenHistoryPage = () => {
  const [historyOrders, setHistoryOrders] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/orders/canteen/orders');
      if (res.data.success) {
        const completed = (res.data.orders || []).filter(
          (o) => o.status === 'COLLECTED' || o.status === 'CANCELLED'
        );
        setHistoryOrders(completed);
      }
    } catch (err) {
      console.warn('History load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const filtered = historyOrders.filter((o) => {
    return (
      !searchTerm ||
      o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.transactionId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.user?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 text-xs font-bold uppercase mb-2">
          <History className="w-3.5 h-3.5" />
          Fulfillment History Archive
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Historical Handed-Over Orders
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Archive of all fulfilled, collected, and finalized student dining orders.
        </p>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search completed order #, transaction ID, student..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-orange-500"
          />
        </div>
      </div>

      {/* History Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Order ID & Token</th>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Student & Enrollment</th>
                <th className="p-4">Items Handed Over</th>
                <th className="p-4">Total Amount</th>
                <th className="p-4">Verification Code</th>
                <th className="p-4 text-right">Completed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-slate-500">
                    No historical collected orders recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 font-mono font-bold text-white">
                      {o.orderNumber}
                    </td>

                    <td className="p-4 font-mono font-bold text-slate-400">
                      {o.transactionId}
                    </td>

                    <td className="p-4">
                      <div className="font-bold text-slate-200">{o.user?.name || 'Student'}</div>
                      <div className="text-[11px] font-mono text-slate-500">{o.user?.enrollmentNo}</div>
                    </td>

                    <td className="p-4 max-w-xs text-slate-300">
                      {o.items?.map((i) => `${i.name} × ${i.quantity}`).join(', ')}
                    </td>

                    <td className="p-4 font-mono font-black text-emerald-400">
                      ₹{o.totalAmount}
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-400">
                        {o.verificationCode} (USED)
                      </span>
                    </td>

                    <td className="p-4 text-right font-mono text-slate-400">
                      {new Date(o.updatedAt).toLocaleDateString('en-GB')}{' '}
                      <span className="text-slate-500">
                        {new Date(o.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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

export default CanteenHistoryPage;
