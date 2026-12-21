import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  BookOpen,
  Search,
  Filter,
  Plus,
  RotateCcw,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  User,
  DollarSign,
  Sparkles,
  Download
} from 'lucide-react';
import { exportToCsv } from '../../utils/exportCsv';

const IssuedBooksPage = () => {
  const [issuedBooks, setIssuedBooks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL'); // ALL, ISSUED, DUE_SOON, OVERDUE, RETURNED
  const [loading, setLoading] = useState(true);
  const [issueModalOpen, setIssueModalOpen] = useState(false);
  const [allBooks, setAllBooks] = useState([]);
  const [toastMsg, setToastMsg] = useState('');

  // New Issue Form State
  const [selectedBookId, setSelectedBookId] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [durationDays, setDurationDays] = useState(14);
  const [actionLoading, setActionLoading] = useState(false);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchIssuedRecords = async () => {
    try {
      setLoading(true);
      const res = await api.get('/library/admin/records');
      if (res.data.success) {
        const combined = [...(res.data.activeLoans || []), ...(res.data.pastLoans || [])];
        const loans = combined.map((loan) => {
          const due = new Date(loan.dueDate);
          const now = new Date();
          const diffDays = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
          let status = 'Issued';
          let fine = 0;

          if (loan.status === 'RETURNED') {
            status = 'Returned';
          } else if (diffDays < 0) {
            status = 'Overdue';
            fine = Math.abs(diffDays) * 10;
          } else if (diffDays <= 3) {
            status = 'Due Soon';
          }

          return {
            ...loan,
            daysRemaining: diffDays,
            calculatedStatus: status,
            calculatedFine: fine,
          };
        });
        setIssuedBooks(loans);
      }

      const booksRes = await api.get('/books');
      if (booksRes.data.success) {
        setAllBooks(booksRes.data.books || []);
      }
    } catch (err) {
      console.warn('Issued books load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIssuedRecords();
  }, []);

  // Return book
  const handleReturnBook = async (transactionId) => {
    try {
      setActionLoading(true);
      const res = await api.post('/library/return', { transactionId });
      if (res.data.success) {
        showToast('Book marked as returned successfully!');
        fetchIssuedRecords();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to return book');
    } finally {
      setActionLoading(false);
    }
  };

  // Extend due date
  const handleExtendDueDate = async (transactionId) => {
    try {
      setActionLoading(true);
      const res = await api.post(`/library/renew/${transactionId}`);
      if (res.data.success) {
        showToast('Due date extended by +14 days!');
        fetchIssuedRecords();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Renewal limit reached');
    } finally {
      setActionLoading(false);
    }
  };

  // Issue new book
  const handleIssueBook = async (e) => {
    e.preventDefault();
    if (!selectedBookId) return;
    try {
      setActionLoading(true);
      const res = await api.post('/library/issue', {
        bookId: selectedBookId,
        enrollmentNo: studentEmail.includes('@') ? undefined : studentEmail.trim(),
        studentEmail: studentEmail.includes('@') ? studentEmail.trim() : undefined,
        days: durationDays,
      });
      if (res.data.success) {
        showToast('Book loan issued successfully!');
        setIssueModalOpen(false);
        setSelectedBookId('');
        setStudentEmail('');
        fetchIssuedRecords();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to issue book');
    } finally {
      setActionLoading(false);
    }
  };

  // Filtered and searched records
  const filtered = issuedBooks.filter((item) => {
    const matchesFilter =
      statusFilter === 'ALL' ||
      (statusFilter === 'ISSUED' && item.calculatedStatus === 'Issued') ||
      (statusFilter === 'DUE_SOON' && item.calculatedStatus === 'Due Soon') ||
      (statusFilter === 'OVERDUE' && item.calculatedStatus === 'Overdue') ||
      (statusFilter === 'RETURNED' && item.calculatedStatus === 'Returned');

    const matchesSearch =
      !searchTerm ||
      item.book?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.user?.enrollmentNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.book?.bookId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.book?.author?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-blue-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header & Issue Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Issued Books Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Track currently borrowed catalog items, return processing, renewals, and fine levies.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-issued-books',
                ['Student', 'Enrollment No', 'Book', 'Book Code', 'Author', 'Issue Date', 'Due Date', 'Status', 'Fine'],
                filtered.map((item) => [
                  item.user?.name || '',
                  item.user?.enrollmentNo || '',
                  item.book?.title || '',
                  item.book?.bookCode || item.book?.bookId || '',
                  item.book?.author || '',
                  new Date(item.issueDate).toLocaleDateString('en-GB'),
                  new Date(item.dueDate).toLocaleDateString('en-GB'),
                  item.calculatedStatus || item.status,
                  item.calculatedFine || item.fine || 0,
                ])
              )
            }
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-4 py-2.5 rounded-xl border border-slate-700 flex items-center gap-2 text-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={() => setIssueModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-900/30 flex items-center gap-2 text-xs sm:text-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Issue New Book
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search student, enrollment no, book name, ID, author..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {['ALL', 'ISSUED', 'DUE_SOON', 'OVERDUE', 'RETURNED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Issued Books Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Student & Enrollment No</th>
                <th className="p-4">Book Name & Book ID</th>
                <th className="p-4">Author</th>
                <th className="p-4">Issue Date</th>
                <th className="p-4">Due Date</th>
                <th className="p-4">Remaining</th>
                <th className="p-4">Status</th>
                <th className="p-4">Fine</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="9" className="text-center py-12 text-slate-500">
                    No matching book loan records found.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-white text-sm">{item.user?.name}</div>
                      <div className="font-mono text-slate-400 text-[11px]">{item.user?.enrollmentNo}</div>
                    </td>

                    <td className="p-4 max-w-xs">
                      <div className="font-bold text-slate-200 truncate">{item.book?.title}</div>
                      <div className="font-mono text-blue-400 text-[11px] font-bold">
                        {item.book?.bookId || 'BK-CS-101'}
                      </div>
                    </td>

                    <td className="p-4 text-slate-400 truncate max-w-[140px]">{item.book?.author}</td>

                    <td className="p-4 font-mono text-slate-400">
                      {new Date(item.issueDate).toLocaleDateString('en-GB')}
                    </td>

                    <td className="p-4 font-mono text-slate-200 font-bold">
                      {new Date(item.dueDate).toLocaleDateString('en-GB')}
                    </td>

                    <td className="p-4 font-mono font-bold">
                      <span className={item.daysRemaining < 0 ? 'text-rose-400' : 'text-emerald-400'}>
                        {item.daysRemaining < 0
                          ? `${Math.abs(item.daysRemaining)}d overdue`
                          : `${item.daysRemaining} days`}
                      </span>
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase ${
                          item.calculatedStatus === 'Overdue'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 animate-pulse'
                            : item.calculatedStatus === 'Due Soon'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                            : item.calculatedStatus === 'Returned'
                            ? 'bg-slate-800 text-slate-400 border border-slate-700'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {item.calculatedStatus}
                      </span>
                    </td>

                    <td className="p-4 font-mono font-bold">
                      {item.calculatedFine > 0 ? (
                        <span className="text-rose-400">₹{item.calculatedFine}</span>
                      ) : (
                        <span className="text-slate-500">₹0</span>
                      )}
                    </td>

                    <td className="p-4 text-right space-x-2 whitespace-nowrap">
                      {item.status === 'ISSUED' && (
                        <>
                          <button
                            onClick={() => handleExtendDueDate(item._id)}
                            disabled={actionLoading}
                            className="px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 font-bold text-[11px] cursor-pointer"
                            title="Extend loan by 14 days"
                          >
                            Extend +14d
                          </button>
                          <button
                            onClick={() => handleReturnBook(item._id)}
                            disabled={actionLoading}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30 font-bold text-[11px] cursor-pointer"
                            title="Mark as returned"
                          >
                            Return
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issue Book Modal */}
      {issueModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-400" />
                Issue Book to Student
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Select a catalog book to issue loan with automated due date tracking.
              </p>
            </div>

            <form onSubmit={handleIssueBook} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Select Book</label>
                <select
                  value={selectedBookId}
                  onChange={(e) => setSelectedBookId(e.target.value)}
                  required
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="">-- Choose Book Catalog Item --</option>
                  {allBooks.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.title} ({b.bookId || 'ID'} • {b.availableCopies} available)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
                  Student Roll Number or Email
                </label>
                <input
                  type="text"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  placeholder="e.g. 2024CS001 or student@campus.edu"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Borrowing Duration</label>
                <select
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value={7}>7 Days Loan</option>
                  <option value={14}>14 Days Standard Loan</option>
                  <option value={21}>21 Days Research Loan</option>
                  <option value={30}>30 Days Semester Loan</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIssueModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading || !selectedBookId}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-900/30 cursor-pointer disabled:opacity-50"
                >
                  {actionLoading ? 'Issuing...' : 'Confirm Loan Issue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default IssuedBooksPage;
