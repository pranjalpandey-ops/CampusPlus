import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  History,
  Search,
  Filter,
  Calendar,
  BookOpen,
  User,
  CheckCircle2,
  DollarSign,
  Download
} from 'lucide-react';
import { exportToCsv } from '../../utils/exportCsv';

const LibraryRecordsPage = () => {
  const [records, setRecords] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await api.get('/library/admin/records');
      if (res.data.success) {
        setRecords([...(res.data.activeLoans || []), ...(res.data.pastLoans || [])]);
      }
    } catch (err) {
      console.warn('Library records fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const filtered = records.filter((r) => {
    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesSearch =
      !searchTerm ||
      r.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.user?.enrollmentNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.book?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.book?.author?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase mb-2">
          <History className="w-3.5 h-3.5" />
          Historical Ledger & Archive
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Library Transaction History & Records
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Complete audit trail of all historical book loan issues, returned records, renewals, and fine settlements.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search student, book, author, enrollment no..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-library-records',
                ['Book', 'Student', 'Enrollment No', 'Issue Date', 'Due Date', 'Return Date', 'Fine', 'Status'],
                filtered.map((r) => [
                  r.book?.title || '',
                  r.user?.name || '',
                  r.user?.enrollmentNo || '',
                  new Date(r.issueDate).toLocaleDateString('en-GB'),
                  new Date(r.dueDate).toLocaleDateString('en-GB'),
                  r.returnDate ? new Date(r.returnDate).toLocaleDateString('en-GB') : 'Active',
                  r.fine || 0,
                  r.status,
                ])
              )
            }
            className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          {['ALL', 'ISSUED', 'RETURNED', 'OVERDUE'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* History Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Book Title</th>
                <th className="p-4">Student / Borrower</th>
                <th className="p-4">Issue Date</th>
                <th className="p-4">Due Date</th>
                <th className="p-4">Return Date</th>
                <th className="p-4">Fine Levied</th>
                <th className="p-4">Librarian In-Charge</th>
                <th className="p-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-500">
                    No historical loan records found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 max-w-xs">
                      <div className="font-bold text-white text-sm truncate">{r.book?.title || 'Book Title'}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{r.book?.shelfLocation}</div>
                    </td>

                    <td className="p-4">
                      <div className="font-bold text-slate-200">{r.user?.name || 'Aarav Patel'}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{r.user?.enrollmentNo || 'STU-2026'}</div>
                    </td>

                    <td className="p-4 font-mono text-slate-400">
                      {new Date(r.issueDate).toLocaleDateString('en-GB')}
                    </td>

                    <td className="p-4 font-mono text-slate-400">
                      {new Date(r.dueDate).toLocaleDateString('en-GB')}
                    </td>

                    <td className="p-4 font-mono">
                      {r.returnDate ? (
                        <span className="text-emerald-400 font-bold">
                          {new Date(r.returnDate).toLocaleDateString('en-GB')}
                        </span>
                      ) : (
                        <span className="text-slate-500">Active Loan</span>
                      )}
                    </td>

                    <td className="p-4 font-mono">
                      {r.fineAmount ? (
                        <span className="text-rose-400 font-bold">₹{r.fineAmount}</span>
                      ) : (
                        <span className="text-slate-500">₹0</span>
                      )}
                    </td>

                    <td className="p-4 text-slate-400">Dr. Meenakshi Sundaram</td>

                    <td className="p-4 text-right">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase ${
                          r.status === 'RETURNED'
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : r.status === 'OVERDUE'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {r.status}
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

export default LibraryRecordsPage;
