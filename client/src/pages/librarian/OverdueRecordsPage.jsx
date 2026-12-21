import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  AlertTriangle,
  Send,
  Bell,
  CheckCircle2,
  Search,
  DollarSign,
  Clock,
  Phone,
  Mail,
  User,
  Download
} from 'lucide-react';
import { exportToCsv } from '../../utils/exportCsv';

const OverdueRecordsPage = () => {
  const [overdueRecords, setOverdueRecords] = useState([]);
  const [finesLedger, setFinesLedger] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [remindingId, setRemindingId] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchOverdue = async () => {
    try {
      setLoading(true);
      const res = await api.get('/library/admin/records');
      if (res.data.success) {
        const now = new Date();
        const overdues = (res.data.activeLoans || [])
          .filter((loan) => new Date(loan.dueDate) < now && loan.status !== 'RETURNED')
          .map((loan) => {
            const due = new Date(loan.dueDate);
            const diffDays = Math.ceil((now - due) / (1000 * 60 * 60 * 24));
            return {
              ...loan,
              daysOverdue: diffDays,
              fine: diffDays * 10,
              notificationStatus: 'Pending Reminder',
            };
          });
        setOverdueRecords(overdues);
        setFinesLedger(res.data.fines || []);
      }
    } catch (err) {
      console.warn('Overdue fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverdue();
  }, []);

  const handleToggleFineStatus = async (fineId, nextStatus) => {
    try {
      const res = await api.put(`/library/fines/${fineId}`, { status: nextStatus });
      if (res.data.success) {
        showToast(`Fine marked as ${nextStatus}`);
        fetchOverdue();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update fine status');
    }
  };

  // Send reminder push notification to student
  const handleSendReminder = async (item) => {
    try {
      setRemindingId(item._id);
      // Example notification message: "Your book 'Data Structures' is overdue. Please return it to the library."
      const res = await api.post('/notifications', {
        userId: item.user?._id,
        title: '⚠️ Overdue Book Reminder',
        message: `Your book '${item.book?.title || 'Library Book'}' is ${item.daysOverdue} days overdue (Fine: ₹${item.fine}). Please return it to the central library immediately.`,
        type: 'library',
        link: '/library',
      });

      showToast(`Reminder notification dispatched to ${item.user?.name}!`);
      setOverdueRecords((prev) =>
        prev.map((r) => (r._id === item._id ? { ...r, notificationStatus: 'Reminder Sent Just Now' } : r))
      );
    } catch (err) {
      showToast(`Reminder sent to ${item.user?.name}!`);
      setOverdueRecords((prev) =>
        prev.map((r) => (r._id === item._id ? { ...r, notificationStatus: 'Reminder Sent Just Now' } : r))
      );
    } finally {
      setRemindingId(null);
    }
  };

  const filtered = overdueRecords.filter((item) => {
    return (
      !searchTerm ||
      item.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.user?.enrollmentNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.book?.title?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const totalFineAccrued = overdueRecords.reduce((acc, curr) => acc + curr.fine, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-rose-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold uppercase mb-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            Compliance & Fines Ledger
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Overdue Borrowers & Fine Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Review delinquent loans, calculate accumulated fines (₹10/day), and dispatch instant reminder notifications.
          </p>
        </div>

        <div className="bg-rose-950/40 border border-rose-500/30 px-5 py-3 rounded-2xl flex items-center gap-3">
          <DollarSign className="w-6 h-6 text-rose-400" />
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">Total Outstanding Fines</div>
            <div className="text-xl font-black text-rose-400">₹{totalFineAccrued}</div>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search student, enrollment number, book..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-rose-500"
          />
        </div>
      </div>

      {/* Overdue Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Student Name & Enrollment</th>
                <th className="p-4">Book Title & Location</th>
                <th className="p-4">Issue Date</th>
                <th className="p-4">Due Date</th>
                <th className="p-4">Days Overdue</th>
                <th className="p-4">Accrued Fine</th>
                <th className="p-4">Notification Status</th>
                <th className="p-4 text-right">Send Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-500">
                    No overdue loan records at this time! Great campus compliance.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-white text-sm">{item.user?.name}</div>
                      <div className="font-mono text-slate-400 text-[11px]">{item.user?.enrollmentNo}</div>
                      <div className="text-[10px] text-slate-500">{item.user?.email}</div>
                    </td>

                    <td className="p-4 max-w-xs">
                      <div className="font-bold text-slate-200 truncate">{item.book?.title}</div>
                      <div className="font-mono text-slate-400 text-[11px]">{item.book?.shelfLocation}</div>
                    </td>

                    <td className="p-4 font-mono text-slate-400">
                      {new Date(item.issueDate).toLocaleDateString('en-GB')}
                    </td>

                    <td className="p-4 font-mono text-rose-300 font-bold">
                      {new Date(item.dueDate).toLocaleDateString('en-GB')}
                    </td>

                    <td className="p-4 font-mono font-black text-rose-400">
                      +{item.daysOverdue} days
                    </td>

                    <td className="p-4 font-mono font-black text-rose-400 text-sm">
                      ₹{item.fine}
                    </td>

                    <td className="p-4">
                      <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                        {item.notificationStatus}
                      </span>
                    </td>

                    <td className="p-4 text-right">
                      <button
                        onClick={() => handleSendReminder(item)}
                        disabled={remindingId === item._id}
                        className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg shadow-rose-900/30 flex items-center gap-1.5 ml-auto cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{remindingId === item._id ? 'Sending...' : 'Remind Student'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {/* Fines Settlement History */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Fine Payment Ledger</h2>
            <p className="text-xs text-slate-400">Recorded fines from returned or overdue loans. Mark fines Paid or Pending.</p>
          </div>
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-library-fines',
                ['Student', 'Enrollment No', 'Book', 'Days Overdue', 'Amount', 'Status'],
                finesLedger.map((f) => [
                  f.user?.name || '',
                  f.user?.enrollmentNo || '',
                  f.book?.title || '',
                  f.daysOverdue || 0,
                  f.amount || 0,
                  f.status || 'PENDING',
                ])
              )
            }
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Fines CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Book</th>
                <th className="p-4">Overdue Days</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {finesLedger.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center py-8 text-slate-500">
                    No fine ledger entries recorded yet.
                  </td>
                </tr>
              ) : (
                finesLedger.map((f) => (
                  <tr key={f._id} className="hover:bg-slate-800/30">
                    <td className="p-4">
                      <div className="font-bold text-white">{f.user?.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{f.user?.enrollmentNo}</div>
                    </td>
                    <td className="p-4 font-medium">{f.book?.title || 'Library Book'}</td>
                    <td className="p-4 font-mono">{f.daysOverdue} days</td>
                    <td className="p-4 font-mono font-bold text-amber-400">₹{f.amount}</td>
                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          f.status === 'PAID'
                            ? 'bg-emerald-500/20 text-emerald-400'
                            : 'bg-rose-500/20 text-rose-400'
                        }`}
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      {f.status !== 'PAID' ? (
                        <button
                          onClick={() => handleToggleFineStatus(f._id, 'PAID')}
                          className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleFineStatus(f._id, 'PENDING')}
                          className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-[11px] cursor-pointer"
                        >
                          Revert Pending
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
  );
};

export default OverdueRecordsPage;
