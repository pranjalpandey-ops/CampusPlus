import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import {
  Library,
  Plus,
  Search,
  Edit,
  Trash2,
  CheckCircle2,
  BookOpen,
  Filter,
  Layers,
  MapPin,
  Sparkles,
  QrCode,
  History,
  Download
} from 'lucide-react';
import QrBadgeModal from '../../components/QrBadgeModal';
import { exportToCsv } from '../../utils/exportCsv';

const BookInventoryPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [books, setBooks] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSection, setSelectedSection] = useState('All');
  const [sortBy, setSortBy] = useState('title_asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [qrBook, setQrBook] = useState(null);
  const [historyBook, setHistoryBook] = useState(null);
  const [toastMsg, setToastMsg] = useState('');

  // Form State
  const [form, setForm] = useState({
    bookId: '',
    isbn: '',
    title: '',
    author: '',
    publisher: '',
    edition: '10th Edition',
    publicationYear: 2024,
    category: 'Computer Science',
    section: 'Computer Science',
    rack: 'CS-01',
    shelf: '1',
    totalCopies: 5,
    availableCopies: 5,
    issuedCopies: 0,
    condition: 'Good',
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/books');
      if (res.data.success) {
        setBooks(res.data.books || []);
      }
    } catch (err) {
      console.warn('Books load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  useEffect(() => {
    if (searchParams.get('action') === 'add') {
      handleOpenAdd();
      const next = new URLSearchParams(searchParams);
      next.delete('action');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams]);

  const handleOpenAdd = () => {
    setEditingBook(null);
    setForm({
      bookId: 'BK-' + Math.floor(1000 + Math.random() * 9000),
      isbn: '978-' + Math.floor(1000000000 + Math.random() * 9000000000),
      title: '',
      author: '',
      publisher: 'Pearson Education',
      edition: '10th Edition',
      publicationYear: 2024,
      category: 'Computer Science',
      section: 'Computer Science',
      rack: 'CS-01',
      shelf: '1',
      totalCopies: 5,
      availableCopies: 5,
      issuedCopies: 0,
      condition: 'Good',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (b) => {
    setEditingBook(b);
    setForm({
      bookId: b.bookId || '',
      isbn: b.isbn || '',
      title: b.title || '',
      author: b.author || '',
      publisher: b.publisher || '',
      edition: b.edition || '',
      publicationYear: b.publicationYear || 2024,
      category: b.category || 'Computer Science',
      section: b.section || 'Computer Science',
      rack: b.rack || 'CS-01',
      shelf: b.shelf || '1',
      totalCopies: b.totalCopies || 1,
      availableCopies: b.availableCopies || 1,
      issuedCopies: b.issuedCopies || 0,
      condition: b.condition || 'Good',
    });
    setModalOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        shelfLocation: `Rack ${form.rack} • Shelf ${form.shelf}`,
      };

      if (editingBook) {
        await api.put(`/books/${editingBook._id}`, payload);
        showToast('Book details updated successfully!');
      } else {
        await api.post('/books', payload);
        showToast('New catalog book added into inventory!');
      }

      setModalOpen(false);
      fetchBooks();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error saving book');
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Remove this book from library catalog?')) return;
    try {
      await api.delete(`/books/${id}`);
      showToast('Book removed from library inventory.');
      fetchBooks();
    } catch (err) {
      showToast('Failed to delete book');
    }
  };

  const filtered = books
    .filter((b) => {
      const matchesCategory = selectedCategory === 'All' || b.category === selectedCategory;
      const matchesSection = selectedSection === 'All' || b.section === selectedSection;
      const matchesSearch =
        !searchTerm ||
        b.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.author?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.isbn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.bookId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.publisher?.toLowerCase().includes(searchTerm.toLowerCase());

      return matchesCategory && matchesSection && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'title_asc') return (a.title || '').localeCompare(b.title || '');
      if (sortBy === 'title_desc') return (b.title || '').localeCompare(a.title || '');
      if (sortBy === 'avail_desc') return (b.availableCopies || 0) - (a.availableCopies || 0);
      if (sortBy === 'year_desc') return (b.publicationYear || 0) - (a.publicationYear || 0);
      return 0;
    });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedBooks = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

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
            Library Book Inventory
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Complete management of catalog holdings, section mappings, rack shelves, and physical copy conditions.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-book-inventory',
                ['Book ID', 'ISBN', 'Title', 'Author', 'Publisher', 'Year', 'Section', 'Rack', 'Shelf', 'Total', 'Available', 'Issued', 'Condition'],
                filtered.map((b) => [
                  b.bookId || b.bookCode || '',
                  b.isbn || '',
                  b.title || '',
                  b.author || '',
                  b.publisher || '',
                  b.publicationYear || '',
                  b.section || '',
                  b.rack || '',
                  b.shelf || '',
                  b.totalCopies || 0,
                  b.availableCopies || 0,
                  b.issuedCopies || 0,
                  b.condition || 'Good',
                ])
              )
            }
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-4 py-2.5 rounded-xl border border-slate-700 flex items-center gap-2 text-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
          <button
            onClick={handleOpenAdd}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-blue-900/30 flex items-center gap-2 text-xs sm:text-sm cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Catalog Book
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by Title, Author, ISBN, Publisher..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <select
            value={selectedSection}
            onChange={(e) => {
              setSelectedSection(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-semibold"
          >
            <option value="All">All Sections (Engineering, CS, Math...)</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Engineering">Engineering</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Physics">Physics</option>
            <option value="Literature">Literature</option>
            <option value="Competitive Exams">Competitive Exams</option>
            <option value="Reference">Reference</option>
            <option value="Research">Research</option>
          </select>
        </div>

        <div>
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-semibold"
          >
            <option value="All">All Categories</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Engineering">Engineering</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Research">Research & Papers</option>
          </select>
        </div>

        <div>
          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Sort Books"
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer font-semibold"
          >
            <option value="title_asc">Sort: Title (A → Z)</option>
            <option value="title_desc">Sort: Title (Z → A)</option>
            <option value="avail_desc">Sort: Most Available</option>
            <option value="year_desc">Sort: Newest Edition</option>
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Book ID & ISBN</th>
                <th className="p-4">Title & Author</th>
                <th className="p-4">Publisher & Year</th>
                <th className="p-4">Section & Rack/Shelf</th>
                <th className="p-4">Copies (Tot / Avail / Issued)</th>
                <th className="p-4">Condition</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-slate-500">
                    No matching books found in inventory.
                  </td>
                </tr>
              ) : (
                paginatedBooks.map((b) => (
                  <tr key={b._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <div className="font-mono font-bold text-blue-400">{b.bookId || 'BK-CS-101'}</div>
                      <div className="font-mono text-slate-500 text-[11px]">{b.isbn || 'ISBN-N/A'}</div>
                    </td>

                    <td className="p-4 max-w-xs">
                      <div className="font-bold text-white text-sm truncate">{b.title}</div>
                      <div className="text-slate-400 text-xs truncate">{b.author}</div>
                    </td>

                    <td className="p-4">
                      <div className="text-slate-200 font-medium truncate max-w-[150px]">{b.publisher || 'Pearson'}</div>
                      <div className="font-mono text-slate-400 text-[11px]">
                        {b.edition || '10th Ed'} • {b.publicationYear || 2024}
                      </div>
                    </td>

                    <td className="p-4">
                      <div className="font-semibold text-indigo-300">{b.section || 'Computer Science'}</div>
                      <div className="font-mono text-slate-400 text-[11px]">
                        Rack {b.rack || 'CS-01'} • Shelf {b.shelf || '1'}
                      </div>
                    </td>

                    <td className="p-4 font-mono">
                      <span className="font-bold text-white">{b.totalCopies || 5}</span> total •{' '}
                      <span className="font-bold text-emerald-400">{b.availableCopies || 4}</span> avail •{' '}
                      <span className="font-bold text-indigo-400">{b.issuedCopies || 1}</span> issued
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          b.condition === 'New'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : b.condition === 'Good'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {b.condition || 'Good'}
                      </span>
                    </td>

                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        onClick={() => setQrBook(b)}
                        className="p-1.5 rounded-lg bg-cyan-950/50 text-cyan-400 hover:text-white hover:bg-cyan-700 transition cursor-pointer"
                        title="Generate Book QR Code"
                      >
                        <QrCode className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setHistoryBook(b)}
                        className="p-1.5 rounded-lg bg-indigo-950/50 text-indigo-400 hover:text-white hover:bg-indigo-700 transition cursor-pointer"
                        title="View Inventory Audit History"
                      >
                        <History className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(b)}
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition cursor-pointer"
                        title="Edit Book Details"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteBook(b._id)}
                        className="p-1.5 rounded-lg bg-rose-950/30 text-rose-400 hover:bg-rose-900/50 transition cursor-pointer"
                        title="Delete Book"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filtered.length > pageSize && (
          <div className="px-4 py-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>
              Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of{' '}
              {filtered.length} books
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-mono font-semibold text-white">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs overflow-y-auto">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 my-8">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-blue-400" />
              {editingBook ? 'Edit Book Metadata' : 'Add New Book into Catalog'}
            </h3>

            <form onSubmit={handleSaveBook} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Book Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Author(s)</label>
                <input
                  type="text"
                  required
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Book ID</label>
                <input
                  type="text"
                  required
                  value={form.bookId}
                  onChange={(e) => setForm({ ...form, bookId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">ISBN</label>
                <input
                  type="text"
                  value={form.isbn}
                  onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Publisher</label>
                <input
                  type="text"
                  value={form.publisher}
                  onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Publication Year</label>
                <input
                  type="number"
                  value={form.publicationYear}
                  onChange={(e) => setForm({ ...form, publicationYear: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Section</label>
                <select
                  value={form.section}
                  onChange={(e) => setForm({ ...form, section: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500"
                >
                  <option value="Computer Science">Computer Science</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Mathematics">Mathematics</option>
                  <option value="Physics">Physics</option>
                  <option value="Literature">Literature</option>
                  <option value="Competitive Exams">Competitive Exams</option>
                  <option value="Reference">Reference</option>
                  <option value="Research">Research</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Rack</label>
                  <input
                    type="text"
                    value={form.rack}
                    onChange={(e) => setForm({ ...form, rack: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Shelf</label>
                  <input
                    type="text"
                    value={form.shelf}
                    onChange={(e) => setForm({ ...form, shelf: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Total Copies</label>
                  <input
                    type="number"
                    min={1}
                    value={form.totalCopies}
                    onChange={(e) => setForm({ ...form, totalCopies: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Available</label>
                  <input
                    type="number"
                    min={0}
                    value={form.availableCopies}
                    onChange={(e) => setForm({ ...form, availableCopies: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Physical Condition</label>
                <select
                  value={form.condition}
                  onChange={(e) => setForm({ ...form, condition: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:border-blue-500"
                >
                  <option value="New">New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-900/30 cursor-pointer"
                >
                  {editingBook ? 'Save Changes' : 'Add to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <QrBadgeModal
        isOpen={!!qrBook}
        onClose={() => setQrBook(null)}
        title={qrBook?.title}
        subtitle={`ISBN: ${qrBook?.isbn || 'N/A'}`}
        qrValue={qrBook?.qrCodeValue || `CAMPUSPLUS:BOOK:${qrBook?.bookCode || qrBook?.bookId}`}
        badgeText={qrBook?.bookCode || qrBook?.bookId}
        details={[
          { label: 'Author', value: qrBook?.author },
          { label: 'Section & Rack', value: `${qrBook?.section || 'General'} • Rack ${qrBook?.rack || '-'}` },
          { label: 'Available Copies', value: `${qrBook?.availableCopies ?? 0} / ${qrBook?.totalCopies ?? 0}` },
        ]}
      />

      {historyBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white flex items-center gap-2">
                <History className="w-5 h-5 text-indigo-400" />
                Inventory Audit Trail: {historyBook.title}
              </h3>
              <button
                onClick={() => setHistoryBook(null)}
                className="text-xs text-slate-400 hover:text-white font-bold"
              >
                Close
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2">
              {(historyBook.inventoryHistory || []).length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  No modification entries logged for this book yet.
                </p>
              ) : (
                [...historyBook.inventoryHistory].reverse().map((h, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex justify-between font-bold text-indigo-300">
                      <span>{h.action}</span>
                      <span className="font-mono text-slate-400">
                        {new Date(h.changedAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-300 mt-1">{h.details}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">By: {h.changedByName || 'Librarian'}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookInventoryPage;
