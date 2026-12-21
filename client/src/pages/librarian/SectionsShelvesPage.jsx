import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  Layers,
  MapPin,
  BookOpen,
  Search,
  CheckCircle2,
  Library,
  Sparkles
} from 'lucide-react';

const SectionsShelvesPage = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState('Computer Science');
  const [searchTerm, setSearchTerm] = useState('');

  const sections = [
    { name: 'Computer Science', code: 'CS', color: 'blue', desc: 'Operating Systems, Algorithms, AI/ML, Compilers, Networks' },
    { name: 'Engineering', code: 'ENG', color: 'emerald', desc: 'Electronics, Electrical, Mechanical, VLSI, Robotics' },
    { name: 'Mathematics', code: 'MATH', color: 'indigo', desc: 'Linear Algebra, Discrete Mathematics, Statistics, Calculus' },
    { name: 'Physics', code: 'PHY', color: 'purple', desc: 'Quantum Mechanics, Solid State Physics, Optics' },
    { name: 'Literature', code: 'LIT', color: 'amber', desc: 'Classic Literature, Technical Writing, Humanities' },
    { name: 'Competitive Exams', code: 'EXAM', color: 'rose', desc: 'GATE, GRE, CAT, Civil Services Preparation' },
    { name: 'Reference', code: 'REF', color: 'sky', desc: 'Encyclopedias, Standards, IEEE Handbooks' },
    { name: 'Research', code: 'RES', color: 'cyan', desc: 'Conferences, Thesis, Journals, Faculty Publications' },
  ];

  const fetchBooks = async () => {
    try {
      setLoading(true);
      const res = await api.get('/books');
      if (res.data.success) {
        setBooks(res.data.books || []);
      }
    } catch (err) {
      console.warn('Sections books fetch notice:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const currentSectionBooks = books.filter((b) => {
    const matchesSection = b.section === selectedSection;
    const matchesSearch =
      !searchTerm ||
      b.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.author?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.rack?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSection && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase mb-2">
          <Layers className="w-3.5 h-3.5" />
          Physical Spatial Map
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Library Sections & Shelf Location Grid
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Exact spatial mapping for library staff and borrowers across 8 categorized campus stacks and shelves.
        </p>
      </div>

      {/* Sections Selector Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {sections.map((s) => {
          const isSelected = selectedSection === s.name;
          const count = books.filter((b) => b.section === s.name).length;
          return (
            <button
              key={s.name}
              onClick={() => setSelectedSection(s.name)}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-blue-600 text-white border-blue-400 shadow-lg shadow-blue-900/30'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'}`}>
                  {s.code}
                </span>
                <span className="text-xs font-mono font-bold">{count} Books</span>
              </div>
              <h3 className="font-bold text-sm mt-2">{s.name}</h3>
              <p className={`text-[11px] mt-1 line-clamp-1 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                {s.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Section Books & Rack Shelf Map */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-400" />
              {selectedSection} • Spatial Shelf Ledger ({currentSectionBooks.length} items)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Every book shows exact Section, Rack, Shelf, and live in-stock available copies.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
            <input
              type="text"
              placeholder="Search in this section..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Spatial Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentSectionBooks.length === 0 ? (
            <div className="col-span-3 text-center py-12 text-slate-500 text-xs">
              No catalog books recorded in {selectedSection} section yet.
            </div>
          ) : (
            currentSectionBooks.map((b) => (
              <div
                key={b._id}
                className="bg-slate-950/70 border border-slate-800/80 p-4 rounded-2xl space-y-3 hover:border-blue-500/40 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-mono text-blue-400 font-bold uppercase block">{b.bookId || 'BK-CS-101'}</span>
                    <h4 className="font-bold text-white text-sm truncate mt-0.5">{b.title}</h4>
                    <p className="text-xs text-slate-400 truncate">{b.author}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {b.availableCopies} Avail
                  </span>
                </div>

                {/* Exact Location Box */}
                <div className="bg-slate-900/90 border border-slate-800 p-3 rounded-xl flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="text-slate-500 block text-[10px]">SECTION</span>
                    <span className="font-bold text-slate-200">{b.section || selectedSection}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">RACK</span>
                    <span className="font-bold text-blue-300">{b.rack || 'CS-04'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px]">SHELF</span>
                    <span className="font-bold text-blue-300">{b.shelf || '2'}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default SectionsShelvesPage;
