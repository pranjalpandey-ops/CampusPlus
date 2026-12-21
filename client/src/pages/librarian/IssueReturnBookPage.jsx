import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  QrCode,
  BookOpen,
  UserCheck,
  Search,
  ArrowLeftRight,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import api from '../../services/api';
import { useNotifications } from '../../context/NotificationContext';
import QrBadgeModal from '../../components/QrBadgeModal';

const IssueReturnBookPage = () => {
  const { addToast } = useNotifications();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchParams.get('mode')?.toUpperCase() === 'RETURN' ? 'RETURN' : 'ISSUE';
  const [mode, setMode] = useState(initialMode); // 'ISSUE' | 'RETURN'

  useEffect(() => {
    const paramMode = searchParams.get('mode')?.toUpperCase();
    if (paramMode === 'RETURN' || paramMode === 'ISSUE') {
      setMode(paramMode);
    }
  }, [searchParams]);

  const [bookQuery, setBookQuery] = useState('');
  const [studentQuery, setStudentQuery] = useState('');
  const [lookup, setLookup] = useState({ book: null, student: null, activeTransaction: null });
  const [lookingUp, setLookingUp] = useState(false);

  const [days, setDays] = useState(14);
  const [customDueDate, setCustomDueDate] = useState('');
  const [markFinePaid, setMarkFinePaid] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [recentBooks, setRecentBooks] = useState([]);
  const [activeLoans, setActiveLoans] = useState([]);
  const [qrModalBook, setQrModalBook] = useState(null);

  const loadCatalogAndLoans = async () => {
    try {
      const res = await api.get('/library/admin/records');
      if (res.data.success) {
        setRecentBooks(res.data.booksCatalog || []);
        setActiveLoans(res.data.activeLoans || []);
      }
    } catch (err) {
      console.warn('Could not load catalog:', err.message);
    }
  };

  useEffect(() => {
    loadCatalogAndLoans();
  }, []);

  const handleLookup = async (e) => {
    e?.preventDefault();
    if (!bookQuery.trim() && !studentQuery.trim()) {
      addToast('Enter Book ID / QR or Student Roll Number', 'warning');
      return;
    }
    try {
      setLookingUp(true);
      const res = await api.get(
        `/library/admin/lookup?bookQuery=${encodeURIComponent(bookQuery.trim())}&studentQuery=${encodeURIComponent(
          studentQuery.trim()
        )}`
      );
      if (res.data.success) {
        setLookup({
          book: res.data.book,
          student: res.data.student,
          activeTransaction: res.data.activeTransaction,
        });
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Lookup failed', 'error');
    } finally {
      setLookingUp(false);
    }
  };

  const handleConfirmIssue = async () => {
    if (!lookup.book || !lookup.student) {
      addToast('Both a valid Book and a valid Student must be fetched first', 'warning');
      return;
    }
    try {
      setSubmitting(true);
      const res = await api.post('/library/issue', {
        bookId: lookup.book._id,
        userId: lookup.student._id,
        days: Number(days) || 14,
        customDueDate: customDueDate || undefined,
      });
      if (res.data.success) {
        addToast(res.data.message || 'Book issued & student notified!', 'success');
        setBookQuery('');
        setStudentQuery('');
        setLookup({ book: null, student: null, activeTransaction: null });
        loadCatalogAndLoans();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Issue failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReturn = async (txOverride = null) => {
    const tx = txOverride || lookup.activeTransaction;
    if (!tx && !lookup.book) {
      addToast('Fetch an active loan or book ID first', 'warning');
      return;
    }
    try {
      setSubmitting(true);
      const res = await api.post('/library/return', {
        transactionId: tx?._id,
        bookId: lookup.book?._id,
        markFinePaid,
      });
      if (res.data.success) {
        addToast(res.data.message || 'Book returned & inventory restored!', 'success');
        setBookQuery('');
        setLookup({ book: null, student: null, activeTransaction: null });
        loadCatalogAndLoans();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Return failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const estimatedOverdueDays = lookup.activeTransaction
    ? Math.max(0, Math.ceil((Date.now() - new Date(lookup.activeTransaction.dueDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 0;
  const estimatedFine = estimatedOverdueDays * 10;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-bold uppercase mb-2">
            <QrCode className="w-3.5 h-3.5" /> Circulation Counter & QR Desk
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Issue & Return Books Counter
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Scan or type a Book ID / QR code and Student Roll Number to fetch verified records, process loans, and compute overdue fines.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-slate-900 border border-slate-800">
          <button
            onClick={() => {
              setMode('ISSUE');
              setSearchParams({ mode: 'ISSUE' }, { replace: true });
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'ISSUE' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Issue Book
          </button>
          <button
            onClick={() => {
              setMode('RETURN');
              setSearchParams({ mode: 'RETURN' }, { replace: true });
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              mode === 'RETURN' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            Return Book
          </button>
        </div>
      </div>

      {/* Scanner / Lookup Form */}
      <form
        onSubmit={handleLookup}
        className="bg-slate-900/70 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
      >
        <div className={`grid grid-cols-1 ${mode === 'ISSUE' ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-4`}>
          <div>
            <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
              1. Scan Book QR / Enter Book Code / Title
            </label>
            <div className="relative">
              <QrCode className="w-4 h-4 text-cyan-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={bookQuery}
                onChange={(e) => setBookQuery(e.target.value)}
                placeholder="e.g. BK-101, 978-..., or Clean Code"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-500 outline-none"
              />
            </div>
          </div>

          {mode === 'ISSUE' && (
            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
                2. Scan Student ID / Enter Roll Number or Email
              </label>
              <div className="relative">
                <UserCheck className="w-4 h-4 text-indigo-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="e.g. 2024CS001 or student@campus.edu"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 outline-none"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-slate-500">
            Tip: Click any catalog book or active loan below to auto-fill lookup fields.
          </p>
          <button
            type="submit"
            disabled={lookingUp}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Search className="w-4 h-4" />
            {lookingUp ? 'Fetching Record...' : 'Fetch Verified Details'}
          </button>
        </div>
      </form>

      {/* Fetched Preview + Confirmation */}
      {(lookup.book || lookup.student || lookup.activeTransaction) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Book Detail Card */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-cyan-400 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> Book Metadata
              </span>
              {lookup.book && (
                <button
                  onClick={() => setQrModalBook(lookup.book)}
                  className="text-xs font-bold text-cyan-400 hover:underline flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" /> View Book QR
                </button>
              )}
            </div>
            {lookup.book ? (
              <div className="space-y-2">
                <h3 className="text-lg font-black text-white">{lookup.book.title}</h3>
                <p className="text-xs text-slate-400">
                  {lookup.book.author} • Code: <span className="font-mono text-cyan-300">{lookup.book.bookId || lookup.book.bookCode}</span>
                </p>
                <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block">Location</span>
                    <span className="font-bold text-white">{lookup.book.shelfLocation}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block">Available</span>
                    <span
                      className={`font-bold ${
                        lookup.book.availableCopies > 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {lookup.book.availableCopies} / {lookup.book.totalCopies}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 block">Condition</span>
                    <span className="font-bold text-white">{lookup.book.condition || 'Good'}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4">No matching book found for query.</p>
            )}
          </div>

          {/* Borrower / Action Panel */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
            {mode === 'ISSUE' ? (
              <>
                <span className="text-xs font-bold uppercase text-indigo-400 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" /> Borrower Verification & Issue
                </span>
                {lookup.student ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-white text-sm">{lookup.student.name}</p>
                        <p className="text-xs text-slate-400">
                          {lookup.student.enrollmentNo} • {lookup.student.branch} • {lookup.student.email}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase">
                        Verified
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">
                          Loan Duration (Days)
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="60"
                          value={days}
                          onChange={(e) => setDays(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase block mb-1">
                          Or Custom Due Date
                        </label>
                        <input
                          type="date"
                          value={customDueDate}
                          onChange={(e) => setCustomDueDate(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleConfirmIssue}
                      disabled={submitting || !lookup.book || lookup.book.availableCopies < 1}
                      className="w-full py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {submitting ? 'Confirming Issue...' : 'Confirm & Issue Book'}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 py-4">No matching student/faculty account found.</p>
                )}
              </>
            ) : (
              <>
                <span className="text-xs font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                  <RotateCcw className="w-4 h-4" /> Active Loan & Fine Calculation
                </span>
                {lookup.activeTransaction ? (
                  <div className="space-y-3">
                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
                      <p className="font-bold text-white text-sm">
                        Holder: {lookup.activeTransaction.user?.name} ({lookup.activeTransaction.user?.enrollmentNo})
                      </p>
                      <p className="text-xs text-slate-400">
                        Due: {new Date(lookup.activeTransaction.dueDate).toLocaleDateString()}
                      </p>
                      {estimatedOverdueDays > 0 ? (
                        <p className="text-xs font-bold text-rose-400 flex items-center gap-1 pt-1">
                          <AlertTriangle className="w-3.5 h-3.5" /> Overdue by {estimatedOverdueDays} days • Fine: ₹{estimatedFine}
                        </p>
                      ) : (
                        <p className="text-xs font-bold text-emerald-400 pt-1">Returned on time • ₹0 fine</p>
                      )}
                    </div>

                    {estimatedFine > 0 && (
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={markFinePaid}
                          onChange={(e) => setMarkFinePaid(e.target.checked)}
                          className="rounded"
                        />
                        Mark accrued overdue fine (₹{estimatedFine}) as PAID on return
                      </label>
                    )}

                    <button
                      onClick={() => handleConfirmReturn()}
                      disabled={submitting}
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      {submitting ? 'Processing Return...' : 'Confirm Book Return'}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 py-4">
                    No active issued transaction found for this book.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Quick Pick Catalog / Active Loans */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400" /> Quick Pick Catalog Books
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {recentBooks.slice(0, 10).map((b) => (
              <div
                key={b._id}
                onClick={() => {
                  setBookQuery(b.bookId || b.bookCode || b.title);
                }}
                className="p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-800/70 border border-slate-800 flex items-center justify-between cursor-pointer transition"
              >
                <div>
                  <p className="text-xs font-bold text-white">{b.title}</p>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {b.bookId || b.bookCode} • {b.availableCopies}/{b.totalCopies} avail • {b.shelfLocation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQrModalBook(b);
                  }}
                  className="p-2 rounded-lg bg-slate-900 text-cyan-400 hover:text-white"
                  title="Print / View Book QR"
                >
                  <QrCode className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-5">
          <h3 className="text-sm font-bold text-white mb-3 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" /> Currently Issued Loans (1-Click Return)
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {activeLoans.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No active loans currently issued.</p>
            ) : (
              activeLoans.map((loan) => (
                <div
                  key={loan._id}
                  onClick={() => {
                    setMode('RETURN');
                    setBookQuery(loan.book?.bookId || loan.book?.bookCode || loan.book?.title || '');
                    setLookup({
                      book: loan.book,
                      student: loan.user,
                      activeTransaction: loan,
                    });
                  }}
                  className="p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-800/70 border border-slate-800 flex items-center justify-between cursor-pointer transition"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{loan.book?.title}</p>
                    <p className="text-[11px] text-slate-400">
                      {loan.user?.name} ({loan.user?.enrollmentNo}) • Due{' '}
                      {new Date(loan.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      loan.calculatedStatus === 'Overdue'
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {loan.calculatedStatus}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <QrBadgeModal
        isOpen={!!qrModalBook}
        onClose={() => setQrModalBook(null)}
        title={qrModalBook?.title}
        subtitle={`Book Code: ${qrModalBook?.bookId || qrModalBook?.bookCode || ''}`}
        qrValue={qrModalBook?.qrCodeValue || `CAMPUSPLUS:BOOK:${qrModalBook?.bookId || qrModalBook?.bookCode || qrModalBook?._id}`}
        badgeText={qrModalBook?.bookId || qrModalBook?.bookCode}
        details={[
          { label: 'Author', value: qrModalBook?.author },
          { label: 'Section & Shelf', value: qrModalBook?.shelfLocation },
          { label: 'ISBN', value: qrModalBook?.isbn || 'N/A' },
        ]}
      />
    </div>
  );
};

export default IssueReturnBookPage;
