import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useDrawer } from '../context/DrawerContext';
import api from '../services/api';
import Tilt3DCard from '../components/Tilt3DCard';
import {
  BookOpen,
  Search,
  Clock,
  CheckCircle2,
  RotateCw,
  Download,
  ShieldCheck,
  MapPin,
  LogIn,
  Headphones,
} from 'lucide-react';

const LibraryPage = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const { setPodModalOpen } = useDrawer();

  const [activeTab, setActiveTab] = useState(() => (user ? 'active' : 'catalog'));
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All Resources');
  const [libraryData, setLibraryData] = useState({
    stats: {
      booksIssued: 0,
      maxQuota: 5,
      dueSoon: 0,
      overdue: 0,
      fine: 0,
    },
    activeBooks: [],
    pastBooks: [],
    librarySettings: {
      openTime: '08:00 AM',
      closeTime: '09:30 PM',
      workingDays: 'Monday to Saturday',
      statusMessage: 'Silent study pods and research terminal desks open.',
    },
  });

  const [catalogBooks, setCatalogBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [renewingId, setRenewingId] = useState(null);
  const [issuingId, setIssuingId] = useState(null);

  const fetchLibraryData = async () => {
    setLoading(true);
    try {
      const booksPromise = api.get('/books').catch(() => null);
      const myPromise = user ? api.get('/library/my-books').catch(() => null) : Promise.resolve(null);

      const [booksRes, myRes] = await Promise.all([booksPromise, myPromise]);

      if (booksRes?.data?.success) {
        setCatalogBooks(booksRes.data.books || []);
        if (booksRes.data.librarySettings) {
          setLibraryData((prev) => ({
            ...prev,
            librarySettings: booksRes.data.librarySettings,
          }));
        }
      }

      if (myRes?.data?.success) {
        setLibraryData((prev) => ({
          stats: myRes.data.stats || prev.stats,
          activeBooks: myRes.data.activeBooks || [],
          pastBooks: myRes.data.pastBooks || [],
          librarySettings: myRes.data.librarySettings || prev.librarySettings,
        }));
      }
    } catch (err) {
      console.warn('Library data notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setActiveTab(user ? 'active' : 'catalog');
    fetchLibraryData();
  }, [user]);

  const handleRenew = async (txId, bookTitle) => {
    if (!user) {
      addToast('Sign in first to renew your issued books.', 'info');
      return;
    }
    setRenewingId(txId);
    try {
      const res = await api.post(`/library/renew/${txId}`);
      if (res.data.success) {
        addToast(`Loan renewed! +14 days added for '${bookTitle}'`, 'success');
        fetchLibraryData();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Could not renew loan', 'error');
    } finally {
      setRenewingId(null);
    }
  };

  const handleIssueFromCatalog = async (bookId, title) => {
    if (!user) {
      addToast('Please sign in to borrow books from the catalog.', 'info');
      return;
    }
    setIssuingId(bookId);
    try {
      const res = await api.post('/library/issue', { bookId, days: 14 });
      if (res.data.success) {
        addToast(`'${title}' issued successfully!`, 'success');
        fetchLibraryData();
        setActiveTab('active');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Issue failed', 'error');
    } finally {
      setIssuingId(null);
    }
  };

  const filterCategories = useMemo(() => {
    const dynamicCats = Array.from(new Set(catalogBooks.map((b) => b.category).filter(Boolean)));
    return ['All Resources', ...dynamicCats.slice(0, 4), 'Available Only'];
  }, [catalogBooks]);

  const filteredCatalog = useMemo(() => {
    return catalogBooks.filter((b) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        b.title?.toLowerCase().includes(q) ||
        b.author?.toLowerCase().includes(q) ||
        b.isbn?.toLowerCase().includes(q) ||
        b.shelfLocation?.toLowerCase().includes(q);

      if (!matchesSearch) return false;
      if (categoryFilter === 'All Resources') return true;
      if (categoryFilter === 'Available Only') return (b.availableCopies || 0) > 0;
      return b.category?.toLowerCase() === categoryFilter.toLowerCase();
    });
  }, [catalogBooks, searchQuery, categoryFilter]);

  const urgentBook = libraryData.activeBooks.find((b) => b.remainingDays <= 7);

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header + Live Hours */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono font-semibold text-cyan-300 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              Open Today: {libraryData.librarySettings?.openTime || '08:00 AM'} –{' '}
              {libraryData.librarySettings?.closeTime || '09:30 PM'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--heading)] tracking-tight">
            My Library & Digital Catalog
          </h1>
          <p className="text-[var(--text-secondary)] text-sm sm:text-base mt-1">
            {libraryData.librarySettings?.statusMessage ||
              'Track borrowed books, renew loans in 1 click, and search the digital repository.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setActiveTab('catalog');
              document.getElementById('catalog-search-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs font-bold rounded-full transition flex items-center gap-2 shadow-2xs"
          >
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <span>Browse Catalog ({catalogBooks.length})</span>
          </button>
          <button
            onClick={() => document.getElementById('past-history-section')?.scrollIntoView({ behavior: 'smooth' })}
            className="px-5 py-2.5 bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold rounded-full transition flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5 text-cyan-300" />
            <span>View Borrow History</span>
          </button>
          <button
            type="button"
            onClick={() => setPodModalOpen(true)}
            className="px-5 py-2.5 text-xs font-bold rounded-full transition flex items-center gap-2 shadow-sm cursor-pointer hover:opacity-90"
            style={{ backgroundColor: 'var(--role-primary, #059669)', color: 'var(--role-primary-fg, #FFFFFF)' }}
          >
            <Headphones className="w-3.5 h-3.5" />
            <span>Reserve Study Pod</span>
          </button>
        </div>
      </div>

      {/* 4 Top 3D Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Tilt3DCard className="p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Books Issued
              </span>
              <BookOpen className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 tabular-nums">
                {libraryData.stats.booksIssued}{' '}
                <span className="text-sm text-slate-400 font-semibold">/ {libraryData.stats.maxQuota}</span>
              </h3>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                <div
                  className="h-full bg-indigo-600 rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, (libraryData.stats.booksIssued / (libraryData.stats.maxQuota || 5)) * 100)}%`,
                  }}
                />
              </div>
              <span className="text-[11px] text-slate-400 font-medium block mt-1.5">
                {user ? 'Quota active for current term' : 'Sign in to view personal loans'}
              </span>
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Due Soon
              </span>
              <Clock className="w-4 h-4 text-rose-500" />
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 tabular-nums">
                {libraryData.stats.dueSoon}{' '}
                <span className="text-sm text-slate-400 font-semibold">
                  {libraryData.stats.dueSoon === 1 ? 'Book' : 'Books'}
                </span>
              </h3>
              <p className={`text-xs font-bold mt-2 truncate ${urgentBook ? 'text-rose-600' : 'text-slate-500'}`}>
                {urgentBook
                  ? `${urgentBook.book?.title} (${urgentBook.remainingDays <= 0 ? 'Overdue' : `${urgentBook.remainingDays}d left`})`
                  : 'All loans on schedule'}
              </p>
              <span className="text-[11px] text-slate-400 font-medium block mt-1">Auto-reminder active</span>
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Overdue Books
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 tabular-nums">
                {libraryData.stats.overdue}{' '}
                <span className="text-sm text-slate-400 font-semibold">
                  {libraryData.stats.overdue === 1 ? 'Book' : 'Books'}
                </span>
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-md mt-2 ${
                  libraryData.stats.overdue > 0
                    ? 'text-rose-700 bg-rose-50'
                    : 'text-emerald-700 bg-emerald-50'
                }`}
              >
                {libraryData.stats.overdue > 0 ? 'Action needed at desk' : '✓ In good standing'}
              </span>
            </div>
          </div>
        </Tilt3DCard>

        <Tilt3DCard className="p-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Outstanding Fine
              </span>
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 font-mono tabular-nums">
                ₹{Number(libraryData.stats.fine || 0).toFixed(2)}
              </h3>
              <p className={`text-xs font-bold mt-2 ${libraryData.stats.fine > 0 ? 'text-rose-600' : 'text-slate-600'}`}>
                {libraryData.stats.fine > 0 ? 'Pay fine at library desk' : 'No dues pending'}
              </p>
              <span className="text-[11px] text-slate-400 font-medium block mt-1">₹10 / overdue day</span>
            </div>
          </div>
        </Tilt3DCard>
      </div>

      {/* Central Knowledge Repository Search Bar */}
      <div id="catalog-search-section" className="campus-card p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900">Central Knowledge Repository</h3>
            <p className="text-xs text-slate-500">
              Search books by title, author, ISBN, or rack location across central wings.
            </p>
          </div>
          <span className="text-[11px] font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg self-start">
            • OPAC Connected
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by book title, author, keyword, or ISBN..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== 'catalog') setActiveTab('catalog');
              }}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            onClick={() => setActiveTab('catalog')}
            className="px-6 py-3 bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold rounded-2xl transition shadow-sm shrink-0"
          >
            Search Repository →
          </button>
        </div>

        {/* Quick Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            FILTERS:
          </span>
          {filterCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategoryFilter(cat);
                setActiveTab('catalog');
              }}
              className={`px-3 py-1.5 rounded-xl font-bold transition shrink-0 ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Currently Issued Books vs Full Catalog Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {activeTab === 'active'
                ? user
                  ? `Issued to ${user.name}`
                  : 'My Issued Books'
                : 'Central Library Catalog'}
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              {user
                ? `${user.enrollmentNo || 'CAMPUS-ID'} • ${user.branch || 'Academic Member'}`
                : 'Live inventory · Sign in to borrow & renew'}
            </p>
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold self-start">
            <button
              onClick={() => setActiveTab('active')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'active' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              My Loans ({libraryData.activeBooks.length})
            </button>
            <button
              onClick={() => setActiveTab('catalog')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'catalog' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Catalog ({filteredCatalog.length})
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="campus-card p-5 h-52 animate-pulse bg-slate-100/70" />
            ))}
          </div>
        ) : activeTab === 'active' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {!user ? (
              <div className="col-span-full p-8 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
                <BookOpen className="w-10 h-10 text-indigo-500 mx-auto" />
                <h3 className="text-base font-bold text-slate-900">Sign in to manage your borrowed books</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  View active due dates, fines, 1-click renewals, or browse {catalogBooks.length} available books in the catalog.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <Link
                    to="/login"
                    className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl inline-flex items-center gap-1.5"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </Link>
                  <button
                    onClick={() => setActiveTab('catalog')}
                    className="px-4 py-2 bg-slate-100 text-slate-800 text-xs font-bold rounded-xl"
                  >
                    Browse Catalog
                  </button>
                </div>
              </div>
            ) : libraryData.activeBooks.length === 0 ? (
              <div className="col-span-full p-8 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-700">No books currently checked out</p>
                <button
                  onClick={() => setActiveTab('catalog')}
                  className="mt-2 px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl"
                >
                  Explore Catalog
                </button>
              </div>
            ) : (
              libraryData.activeBooks.map((item, idx) => (
                <div
                  key={item._id || idx}
                  className="campus-card p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <img
                        src={
                          item.book?.coverImage ||
                          'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=200'
                        }
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src =
                            'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=200';
                        }}
                        alt={item.book?.title}
                        className="w-16 h-22 rounded-xl object-cover shadow-sm ring-1 ring-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md uppercase tracking-wider inline-block mb-1 ${
                            item.remainingDays <= 0
                              ? 'bg-rose-100 text-rose-700'
                              : item.remainingDays <= 6
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {item.remainingDays <= 0
                            ? `Overdue ${Math.abs(item.remainingDays)}d`
                            : `${item.remainingDays} Days Left`}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {item.book?.title}
                        </h4>
                        <p className="text-xs text-slate-500 truncate mt-0.5">{item.book?.author}</p>
                        <p className="text-[10px] font-mono text-indigo-600 font-semibold mt-1">
                          {item.book?.callNumber || item.book?.shelfLocation}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-500 text-[11px]">
                        <span>
                          Issued:{' '}
                          {item.issueDate ? new Date(item.issueDate).toLocaleDateString('en-GB') : 'Recent'}
                        </span>
                        <span className="font-bold text-slate-900">
                          Due: {new Date(item.dueDate).toLocaleDateString('en-GB')}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            item.remainingDays <= 6 ? 'bg-rose-500' : 'bg-indigo-600'
                          }`}
                          style={{ width: `${item.progressPercent ?? 45}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
                        <span>
                          {item.remainingDays <= 0
                            ? `Fine: ₹${item.fine || 0}`
                            : `${item.remainingDays} Days Remaining`}
                        </span>
                        <span>{item.progressPercent ?? 45}% elapsed</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRenew(item._id, item.book?.title)}
                    disabled={renewingId === item._id}
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
                  >
                    {renewingId === item._id ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <RotateCw className="w-3.5 h-3.5 text-cyan-300" />
                        <span>Renew (+14 Days)</span>
                      </>
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCatalog.length === 0 ? (
              <div className="col-span-full p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-500">
                No books match your search filter.
              </div>
            ) : (
              filteredCatalog.map((b) => (
                <div key={b._id} className="campus-card p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={
                        b.coverImage ||
                        'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=200'
                      }
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=200';
                      }}
                      alt={b.title}
                      className="w-16 h-22 rounded-xl object-cover shadow-sm ring-1 ring-slate-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                        {b.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 truncate mt-1">{b.title}</h4>
                      <p className="text-xs text-slate-500 truncate">{b.author}</p>
                      <p className="text-[11px] font-mono text-slate-600 mt-1 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 text-indigo-500 shrink-0" />
                        <span>{b.shelfLocation || b.section || 'Central Wing'}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className={`font-semibold ${b.availableCopies > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                      {b.availableCopies > 0 ? `${b.availableCopies} copies available` : 'All copies issued'}
                    </span>
                    <button
                      onClick={() => handleIssueFromCatalog(b._id, b.title)}
                      disabled={b.availableCopies <= 0 || issuingId === b._id}
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition shadow-sm disabled:opacity-50"
                    >
                      {issuingId === b._id ? 'Issuing...' : 'Issue Book'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Past Borrowing History Table (real backend data) */}
      <div id="past-history-section" className="campus-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">Past Borrowing History</h3>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {libraryData.pastBooks.length} Returned Records
          </span>
        </div>

        {libraryData.pastBooks.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 text-center">
            {user
              ? 'No returned book history recorded yet.'
              : 'Sign in to view your returned book history.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="pb-3">Book & Call No.</th>
                  <th className="pb-3">Author</th>
                  <th className="pb-3">Issued</th>
                  <th className="pb-3">Returned</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {libraryData.pastBooks.map((tx) => (
                  <tr key={tx._id}>
                    <td className="py-3.5">
                      <span className="font-bold text-slate-900 block">{tx.book?.title || 'Book'}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {tx.book?.callNumber || 'LIB-REF'}
                      </span>
                    </td>
                    <td className="py-3.5">{tx.book?.author || '—'}</td>
                    <td className="py-3.5">
                      {tx.issueDate ? new Date(tx.issueDate).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="py-3.5">
                      {tx.returnDate ? new Date(tx.returnDate).toLocaleDateString('en-GB') : '—'}
                    </td>
                    <td className="py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                        ✓ Returned
                      </span>
                    </td>
                    <td className="py-3.5 text-right">
                      <button
                        onClick={() => addToast('Digital return receipt downloaded', 'success')}
                        className="text-indigo-600 hover:underline font-bold inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>Receipt</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default LibraryPage;
