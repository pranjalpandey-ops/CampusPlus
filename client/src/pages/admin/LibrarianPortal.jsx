import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import api from '../../services/api';
import {
  BookOpen,
  Clock,
  Search,
  Plus,
  Trash2,
  Bell,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Building2,
  Send,
  Download,
  Filter,
  RotateCw,
  Sparkles
} from 'lucide-react';

const LibrarianPortal = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();

  const [activeTab, setActiveTab] = useState('issued'); // 'issued' | 'overdue' | 'catalog' | 'timings' | 'journals'
  const [data, setData] = useState({
    stats: { totalBooksInCatalog: 0, totalIssued: 0, overdueCount: 0, totalJournals: 0 },
    issuedRecords: [],
    overdueRecords: [],
    booksCatalog: [],
    journals: [],
    librarySettings: {
      openTime: '08:00 AM',
      closeTime: '10:00 PM',
      weekendTimings: '09:00 AM - 06:00 PM',
      statusMessage: 'Regular Semester Hours Active',
    },
  });

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Book Form State
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    callNumber: 'LIB-CS-',
    edition: '1st Edition',
    publisher: '',
    publicationYear: 2024,
    category: 'Computer Science & Eng.',
    shelfLocation: 'Stack 4 • Section B (Row 1)',
    section: 'Section B (Computing & Systems)',
    totalCopies: 5,
    availableCopies: 5,
    coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
  });

  // Library Timings State
  const [timings, setTimings] = useState({
    openTime: '08:00 AM',
    closeTime: '10:00 PM',
    weekendTimings: '09:00 AM - 06:00 PM',
    statusMessage: 'Regular Semester Hours Active',
    broadcastNotice: '',
  });

  // Journal State
  const [newJournal, setNewJournal] = useState({
    title: '',
    authors: '',
    department: 'Computer Science & Engineering',
    publicationYear: 2026,
    volume: 'Vol. 18, Issue 1',
    issn: 'ISSN 2169-3536',
    publisher: 'IEEE Computer Society',
    section: 'Research Archival Bay 2',
    abstract: '',
  });

  const fetchRecords = async () => {
    try {
      const res = await api.get('/library/admin/records');
      if (res.data.success) {
        setData(res.data);
        if (res.data.librarySettings) {
          setTimings({
            openTime: res.data.librarySettings.openTime || '08:00 AM',
            closeTime: res.data.librarySettings.closeTime || '10:00 PM',
            weekendTimings: res.data.librarySettings.weekendTimings || '09:00 AM - 06:00 PM',
            statusMessage: res.data.librarySettings.statusMessage || 'Regular Semester Hours Active',
            broadcastNotice: '',
          });
        }
      }
    } catch (err) {
      console.warn('Librarian records notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/books', newBook);
      if (res.data.success) {
        addToast(`'${newBook.title}' added to catalog with shelf: ${newBook.shelfLocation}`, 'success');
        setNewBook({
          title: '',
          author: '',
          isbn: '',
          callNumber: 'LIB-CS-',
          edition: '1st Edition',
          publisher: '',
          publicationYear: 2024,
          category: 'Computer Science & Eng.',
          shelfLocation: 'Stack 4 • Section B (Row 1)',
          section: 'Section B (Computing & Systems)',
          totalCopies: 5,
          availableCopies: 5,
          coverImage: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400',
        });
        fetchRecords();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add book', 'error');
    }
  };

  const handleDeleteBook = async (bookId) => {
    if (!window.confirm('Remove this book from library catalog?')) return;
    try {
      const res = await api.delete(`/books/${bookId}`);
      if (res.data.success) {
        addToast('Book removed from catalog', 'info');
        fetchRecords();
      }
    } catch (err) {
      addToast('Delete failed', 'error');
    }
  };

  const handleUpdateTimings = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put('/library/admin/timings', timings);
      if (res.data.success) {
        addToast('Library timings updated & alert broadcasted to all students!', 'success');
        fetchRecords();
      }
    } catch (err) {
      addToast('Failed to update timings', 'error');
    }
  };

  const handleAddJournal = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/library/journals', newJournal);
      if (res.data.success) {
        addToast('Research journal added to repository!', 'success');
        setNewJournal({
          title: '',
          authors: '',
          department: 'Computer Science & Engineering',
          publicationYear: 2026,
          volume: 'Vol. 18, Issue 1',
          issn: 'ISSN 2169-3536',
          publisher: 'IEEE Computer Society',
          section: 'Research Archival Bay 2',
          abstract: '',
        });
        fetchRecords();
      }
    } catch (err) {
      addToast('Journal creation failed', 'error');
    }
  };

  const handleDeleteJournal = async (journalId) => {
    if (!window.confirm('Delete journal record?')) return;
    try {
      await api.delete(`/library/journals/${journalId}`);
      addToast('Journal archived', 'info');
      fetchRecords();
    } catch (err) {
      addToast('Failed to delete journal', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-600 animate-pulse"></span>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              CENTRAL KNOWLEDGE REPOSITORY • CHIEF LIBRARIAN CONSOLE
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Library Administration & Circulation
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Welcome, <strong className="text-brand-600">{user?.name || 'Dr. Sunita Kulkarni'}</strong> • Manage book holdings, student circulation, overdue fines, and research papers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-mono font-bold">
            OPAC Gateway v4.2 Connected
          </span>
        </div>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="campus-card p-5 space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Total Catalog Titles</span>
          <h3 className="text-2xl font-black text-slate-900 font-mono">
            {data.stats.totalBooksInCatalog} <span className="text-xs text-slate-500 font-normal">Books</span>
          </h3>
          <span className="text-[10px] text-brand-600 font-semibold">Indexed in Stacks 1-8</span>
        </div>

        <div className="campus-card p-5 space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Currently Issued</span>
          <h3 className="text-2xl font-black text-brand-600 font-mono">
            {data.stats.totalIssued} <span className="text-xs text-slate-500 font-normal">Loans</span>
          </h3>
          <span className="text-[10px] text-slate-500 font-semibold">Active borrower circulation</span>
        </div>

        <div className="campus-card p-5 space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Overdue Records</span>
          <h3 className="text-2xl font-black text-rose-600 font-mono">
            {data.stats.overdueCount} <span className="text-xs text-slate-500 font-normal">Students</span>
          </h3>
          <span className="text-[10px] text-rose-500 font-semibold">Daily fines accumulating</span>
        </div>

        <div className="campus-card p-5 space-y-1">
          <span className="text-xs font-bold text-slate-400 uppercase">Journals & Archives</span>
          <h3 className="text-2xl font-black text-emerald-600 font-mono">
            {data.stats.totalJournals} <span className="text-xs text-slate-500 font-normal">IEEE/ACM</span>
          </h3>
          <span className="text-[10px] text-emerald-600 font-semibold">Research bay records</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl overflow-x-auto text-xs font-bold">
        {[
          { id: 'issued', label: `📚 Issued Books & Students (${data.issuedRecords.length})` },
          { id: 'overdue', label: `🚨 Overdue Records (${data.overdueRecords.length})` },
          { id: 'catalog', label: `🗄️ Books Catalog & Shelving (${data.booksCatalog.length})` },
          { id: 'timings', label: '⏰ Library Hours & Student Broadcast' },
          { id: 'journals', label: `📑 College Journals & IEEE (${data.journals.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl transition shrink-0 ${
              activeTab === tab.id
                ? 'bg-[#111827] text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Issued Books & Student Borrower Records */}
      {activeTab === 'issued' && (
        <div className="campus-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">Active Issued Books & Student Borrowers</h3>
              <p className="text-xs text-slate-500">Live circulation records of students with book location, issue, and due dates.</p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search student or book..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="pb-3">Student Name & Roll No</th>
                  <th className="pb-3">Book Title & Call No</th>
                  <th className="pb-3">Shelf & Section Location</th>
                  <th className="pb-3">Issue Date</th>
                  <th className="pb-3">Due Date</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Fine</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {data.issuedRecords
                  .filter((r) =>
                    r.student?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    r.book?.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    r.student?.enrollmentNo?.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((rec) => (
                    <tr key={rec._id}>
                      <td className="py-3.5">
                        <span className="font-bold text-slate-900 block">{rec.student?.name || 'Aarav Patel'}</span>
                        <span className="text-[11px] font-mono text-slate-500">{rec.student?.enrollmentNo || '21BCE0491'} • {rec.student?.phone}</span>
                      </td>
                      <td className="py-3.5">
                        <span className="font-bold text-slate-900 block">{rec.book?.title}</span>
                        <span className="text-[10px] font-mono text-brand-600 font-semibold">{rec.book?.callNumber}</span>
                      </td>
                      <td className="py-3.5">
                        <span className="text-slate-800 font-semibold block">{rec.book?.shelfLocation}</span>
                        <span className="text-[10px] text-slate-400">{rec.book?.section}</span>
                      </td>
                      <td className="py-3.5">{new Date(rec.issueDate).toLocaleDateString('en-GB')}</td>
                      <td className="py-3.5 font-bold text-slate-900">
                        {new Date(rec.dueDate).toLocaleDateString('en-GB')}
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.isOverdue
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {rec.isOverdue ? `OVERDUE (${Math.abs(rec.remainingDays)}d)` : `${rec.remainingDays}d Left`}
                        </span>
                      </td>
                      <td className="py-3.5 text-right font-mono font-bold text-slate-900">
                        ₹{rec.fine}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Overdue Records */}
      {activeTab === 'overdue' && (
        <div className="campus-card p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>Overdue Student Records & Pending Fines</span>
              </h3>
              <p className="text-xs text-slate-500">Auto-calculated fine penalty: ₹10 / day after deadline.</p>
            </div>
          </div>

          {data.overdueRecords.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs font-semibold">
              🎉 No overdue books recorded! All loans are in good standing.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="pb-3">Student</th>
                    <th className="pb-3">Contact Email & Phone</th>
                    <th className="pb-3">Book Title</th>
                    <th className="pb-3">Due Date</th>
                    <th className="pb-3">Days Elapsed</th>
                    <th className="pb-3">Calculated Fine</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {data.overdueRecords.map((ov) => (
                    <tr key={ov._id}>
                      <td className="py-3.5 font-bold text-slate-900">{ov.student?.name}</td>
                      <td className="py-3.5 font-mono text-slate-500">{ov.student?.email} • {ov.student?.phone}</td>
                      <td className="py-3.5 font-bold text-brand-600">{ov.book?.title}</td>
                      <td className="py-3.5 text-rose-600 font-bold">{new Date(ov.dueDate).toLocaleDateString('en-GB')}</td>
                      <td className="py-3.5 font-mono text-rose-700 font-bold">{Math.abs(ov.remainingDays)} Days Late</td>
                      <td className="py-3.5 font-mono font-black text-rose-700">₹{ov.fine}</td>
                      <td className="py-3.5 text-right">
                        <button
                          onClick={() => addToast(`Reminder dispatch sent to ${ov.student?.name} (${ov.student?.email})!`, 'success')}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
                        >
                          Send Due Warning
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Books Catalog & Shelving */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          
          {/* Add Book Form */}
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-brand-600" />
              <span>Catalog New Book & Assign Shelf Location</span>
            </h3>

            <form onSubmit={handleAddBook} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Book Title</label>
                <input
                  type="text"
                  required
                  value={newBook.title}
                  onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                  placeholder="e.g. Distributed Algorithms"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Author(s)</label>
                <input
                  type="text"
                  required
                  value={newBook.author}
                  onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                  placeholder="e.g. Nancy Lynch"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Call Number</label>
                <input
                  type="text"
                  required
                  value={newBook.callNumber}
                  onChange={(e) => setNewBook({ ...newBook, callNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Publisher</label>
                <input
                  type="text"
                  required
                  value={newBook.publisher}
                  onChange={(e) => setNewBook({ ...newBook, publisher: e.target.value })}
                  placeholder="e.g. MIT Press / Morgan Kaufmann"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Publication Year</label>
                <input
                  type="number"
                  value={newBook.publicationYear}
                  onChange={(e) => setNewBook({ ...newBook, publicationYear: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Shelf & Section Location</label>
                <input
                  type="text"
                  required
                  value={newBook.shelfLocation}
                  onChange={(e) => setNewBook({ ...newBook, shelfLocation: e.target.value })}
                  placeholder="e.g. Stack 4 • Section B (Row 2)"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                className="sm:col-span-3 py-2.5 bg-[#111827] hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm"
              >
                + Catalog Book to Library Database
              </button>
            </form>
          </div>

          {/* Books List */}
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Library Catalog Database ({data.booksCatalog.length} Titles)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="pb-3">Accession Title</th>
                    <th className="pb-3">Author</th>
                    <th className="pb-3">Publisher & Year</th>
                    <th className="pb-3">Section & Shelf Location</th>
                    <th className="pb-3">Available / Total</th>
                    <th className="pb-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {data.booksCatalog.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 font-bold text-slate-900">
                        {b.title}
                        <span className="text-[10px] font-mono text-slate-400 block">{b.callNumber}</span>
                      </td>
                      <td className="py-3 text-slate-600">{b.author}</td>
                      <td className="py-3 text-slate-600">{b.publisher} ({b.publicationYear || 2024})</td>
                      <td className="py-3 font-semibold text-brand-600">{b.shelfLocation}</td>
                      <td className="py-3 font-mono font-bold text-emerald-600">
                        {b.availableCopies} / {b.totalCopies}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => handleDeleteBook(b._id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                          title="Delete Book"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Set Timings & Send Broadcast */}
      {activeTab === 'timings' && (
        <div className="campus-card p-6 space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand-600" />
              <span>Set Library Operational Hours & Timetable</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Updating timings automatically sends a high-priority alert notification to all registered campus students.
            </p>
          </div>

          <form onSubmit={handleUpdateTimings} className="space-y-4 text-xs max-w-xl">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Weekday Opening Time</label>
                <input
                  type="text"
                  value={timings.openTime}
                  onChange={(e) => setTimings({ ...timings, openTime: e.target.value })}
                  placeholder="08:00 AM"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Weekday Closing Time</label>
                <input
                  type="text"
                  value={timings.closeTime}
                  onChange={(e) => setTimings({ ...timings, closeTime: e.target.value })}
                  placeholder="10:00 PM"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-bold"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Weekend & Holiday Timetable</label>
              <input
                type="text"
                value={timings.weekendTimings}
                onChange={(e) => setTimings({ ...timings, weekendTimings: e.target.value })}
                placeholder="09:00 AM - 06:00 PM"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Broadcast Status Headline</label>
              <input
                type="text"
                value={timings.statusMessage}
                onChange={(e) => setTimings({ ...timings, statusMessage: e.target.value })}
                placeholder="e.g. Extended Final Exams 24/7 Hours Active"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Custom Broadcast Notification Text</label>
              <textarea
                rows={2}
                value={timings.broadcastNotice}
                onChange={(e) => setTimings({ ...timings, broadcastNotice: e.target.value })}
                placeholder="Notice text sent directly to students' notification bells..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-[#111827] hover:bg-slate-800 text-white rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-slate-900/10"
            >
              <Send className="w-4 h-4" />
              <span>Apply Hours & Broadcast Notification to Students</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 5: College Journals & IEEE Archives */}
      {activeTab === 'journals' && (
        <div className="space-y-6">
          
          {/* Add Journal Form */}
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-600" />
              <span>Record Research Journal / Conference Paper</span>
            </h3>

            <form onSubmit={handleAddJournal} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">Publication Title</label>
                <input
                  type="text"
                  required
                  value={newJournal.title}
                  onChange={(e) => setNewJournal({ ...newJournal, title: e.target.value })}
                  placeholder="e.g. IEEE Transactions on Autonomous Edge Computing"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Authors</label>
                <input
                  type="text"
                  required
                  value={newJournal.authors}
                  onChange={(e) => setNewJournal({ ...newJournal, authors: e.target.value })}
                  placeholder="e.g. Dr. Sunita Kulkarni, Aarav Patel"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Department</label>
                <input
                  type="text"
                  value={newJournal.department}
                  onChange={(e) => setNewJournal({ ...newJournal, department: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Volume / Issue / ISSN</label>
                <input
                  type="text"
                  value={newJournal.volume}
                  onChange={(e) => setNewJournal({ ...newJournal, volume: e.target.value })}
                  placeholder="Vol. 18, Issue 3"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Archival Bay & Shelf</label>
                <input
                  type="text"
                  value={newJournal.section}
                  onChange={(e) => setNewJournal({ ...newJournal, section: e.target.value })}
                  placeholder="Research Archival Bay 3 • Shelf J-10"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="sm:col-span-3">
                <label className="block font-bold text-slate-700 mb-1">Abstract</label>
                <textarea
                  rows={2}
                  required
                  value={newJournal.abstract}
                  onChange={(e) => setNewJournal({ ...newJournal, abstract: e.target.value })}
                  placeholder="Abstract summary of research paper..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <button
                type="submit"
                className="sm:col-span-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition shadow-sm"
              >
                + Record Research Publication
              </button>
            </form>
          </div>

          {/* Journals List */}
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Archived College Research Journals ({data.journals.length} Publications)</h3>
            <div className="space-y-3">
              {data.journals.map((j) => (
                <div key={j._id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase">
                      {j.department} • {j.publicationYear}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">{j.title}</h4>
                    <p className="text-xs text-slate-600">Authors: <strong>{j.authors}</strong> • Publisher: {j.publisher}</p>
                    <p className="text-[11px] font-mono text-brand-600">Location: {j.section}</p>
                    <p className="text-xs text-slate-500 leading-relaxed pt-1">{j.abstract}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteJournal(j._id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default LibrarianPortal;
