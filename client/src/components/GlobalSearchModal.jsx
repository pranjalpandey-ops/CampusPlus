import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  X,
  BookOpen,
  Users,
  Sparkles,
  Calendar,
  Utensils,
  Receipt,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

function HighlightMatch({ text = '', query = '' }) {
  const value = String(text || '');
  const q = query.trim();
  if (!q || q.length < 2) return <>{value}</>;

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = value.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={idx}
            className="bg-cyan-500/25 text-cyan-700 dark:text-cyan-200 rounded px-0.5 font-semibold"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'books', label: 'Books' },
  { id: 'menuItems', label: 'Food' },
  { id: 'events', label: 'Events' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'students', label: 'Students' },
  { id: 'orders', label: 'Orders' },
];

const GlobalSearchModal = ({ isOpen, open, onClose }) => {
  const visible = Boolean(isOpen ?? open);
  const { user } = useAuth();
  const navigate = useNavigate();
  const inputRef = useRef(null);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(false);
  const [engineUsed, setEngineUsed] = useState('mongodb');
  const [activeIndex, setActiveIndex] = useState(0);
  const [results, setResults] = useState({
    books: [],
    students: [],
    clubs: [],
    events: [],
    menuItems: [],
    orders: [],
  });

  useEffect(() => {
    if (visible) {
      setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
      setCategory('all');
      setActiveIndex(0);
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const term = query.trim();
    if (term.length < 2) {
      setResults({ books: [], students: [], clubs: [], events: [], menuItems: [], orders: [] });
      setActiveIndex(0);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await api.get(`/search?q=${encodeURIComponent(term)}`);
        if (res.data.success) {
          setResults(res.data.results || {});
          setEngineUsed(res.data.engine || 'mongodb');
          setActiveIndex(0);
        }
      } catch (err) {
        console.warn('Global search failed:', err.message);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [query, visible]);

  const flatItems = useMemo(() => {
    const items = [];
    const role = user?.role;

    const allow = (key) => category === 'all' || category === key;

    if (allow('books')) {
      (results.books || []).forEach((b) =>
        items.push({
          key: `book-${b._id}`,
          group: 'books',
          groupLabel: 'Library Books',
          icon: BookOpen,
          iconClass: 'text-cyan-400',
          title: b.title,
          subtitle: `${b.author || 'Author'} • ${b.bookId || b.bookCode || 'Catalog'} • ${b.availableCopies ?? 0}/${b.totalCopies ?? 0} available`,
          path: role === 'librarian' ? '/librarian/inventory' : '/library',
        })
      );
    }
    if (allow('menuItems')) {
      (results.menuItems || []).forEach((m) =>
        items.push({
          key: `menu-${m._id}`,
          group: 'menuItems',
          groupLabel: 'Campus Dining',
          icon: Utensils,
          iconClass: 'text-orange-400',
          title: m.name,
          subtitle: `₹${m.price} • ${m.category} • ${m.isAvailable ? 'Available' : 'Out of Stock'}`,
          path: role === 'canteen_owner' ? '/canteen/menu' : '/canteen',
        })
      );
    }
    if (allow('events')) {
      (results.events || []).forEach((ev) => {
        const dt = ev.eventDate || ev.date;
        items.push({
          key: `event-${ev._id}`,
          group: 'events',
          groupLabel: 'Campus Events',
          icon: Calendar,
          iconClass: 'text-violet-400',
          title: ev.title,
          subtitle: `${ev.dateDisplay || (dt ? new Date(dt).toLocaleDateString() : 'Upcoming')} • ${ev.venue || 'Campus Venue'}`,
          path: '/events',
        });
      });
    }
    if (allow('clubs')) {
      (results.clubs || []).forEach((c) =>
        items.push({
          key: `club-${c._id}`,
          group: 'clubs',
          groupLabel: 'Clubs & Societies',
          icon: Sparkles,
          iconClass: 'text-violet-400',
          title: c.name,
          subtitle: `${c.category || 'Club'} • ${c.membersCount ?? 0} members`,
          path: `/clubs/${c._id}`,
        })
      );
    }
    if (allow('students')) {
      (results.students || []).forEach((s) =>
        items.push({
          key: `student-${s._id}`,
          group: 'students',
          groupLabel: 'Students',
          icon: Users,
          iconClass: 'text-blue-400',
          title: s.name,
          subtitle: `${s.enrollmentNo || 'ID'} • ${s.branch || 'General'} • ${s.email}`,
          path:
            role === 'librarian'
              ? '/librarian/issued'
              : role === 'club_admin'
              ? '/club/members'
              : '/super-admin/users',
        })
      );
    }
    if (allow('orders')) {
      (results.orders || []).forEach((o) =>
        items.push({
          key: `order-${o._id}`,
          group: 'orders',
          groupLabel: 'Canteen Orders',
          icon: Receipt,
          iconClass: 'text-emerald-400',
          title: `#${o.orderNumber}`,
          subtitle: `${o.canteenName || 'Canteen'} • ₹${o.totalAmount} • ${o.status || o.orderStatus || 'PLACED'}`,
          path: role === 'canteen_owner' ? '/canteen/orders' : '/canteen',
        })
      );
    }

    return items;
  }, [results, category, user?.role]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown' && flatItems.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % flatItems.length);
      } else if (e.key === 'ArrowUp' && flatItems.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      } else if (e.key === 'Enter' && flatItems[activeIndex]) {
        e.preventDefault();
        onClose();
        navigate(flatItems[activeIndex].path);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, onClose, flatItems, activeIndex, navigate]);

  const roleAllowedCategories = useMemo(() => {
    const role = user?.role;
    return CATEGORIES.filter((cat) => {
      if (cat.id === 'students') {
        return ['librarian', 'club_admin', 'teacher', 'super_admin', 'admin'].includes(role);
      }
      return true;
    });
  }, [user?.role]);

  const go = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-14 sm:pt-20 p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            className="w-full max-w-2xl rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl overflow-hidden text-[var(--text-primary)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Input Bar */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border-hairline)]">
              <Search className="w-5 h-5 text-cyan-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search books, food, events, clubs, orders..."
                className="flex-1 bg-transparent outline-none text-sm sm:text-base placeholder:text-[var(--text-muted)]"
              />
              {loading && <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close live search"
                className="p-1.5 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Category Filter Chips */}
            <div className="px-5 py-2.5 border-b border-[var(--border-hairline)] flex flex-wrap items-center gap-1.5 bg-[var(--bg-elevated)]/60">
              {roleAllowedCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id);
                    setActiveIndex(0);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    category === cat.id
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:border-cyan-400/40'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
              <span className="ml-auto text-[11px] font-mono text-[var(--body-muted)] hidden sm:inline">
                {engineUsed === 'elasticsearch' ? 'Elasticsearch' : 'Indexed Search'}
              </span>
            </div>

            {/* Results List */}
            <div className="max-h-[58vh] overflow-y-auto p-3.5 space-y-1.5">
              {query.trim().length < 2 && (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  Type at least 2 characters to search across your authorized Campus+ modules.
                </div>
              )}

              {query.trim().length >= 2 && loading && flatItems.length === 0 && (
                <div className="space-y-2 p-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-14 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
                  ))}
                </div>
              )}

              {query.trim().length >= 2 && !loading && flatItems.length === 0 && (
                <div className="py-10 text-center text-sm text-[var(--text-muted)]">
                  No matching records found for <span className="font-semibold text-[var(--heading)]">"{query}"</span>.
                </div>
              )}

              {flatItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => go(item.path)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl text-left transition cursor-pointer border ${
                      isSelected
                        ? 'bg-blue-500/12 border-cyan-400/40'
                        : 'border-transparent hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                        <Icon className={`w-4 h-4 ${item.iconClass}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold truncate">
                            <HighlightMatch text={item.title} query={query} />
                          </p>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--body-muted)] shrink-0">
                            {item.groupLabel}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] truncate mt-0.5">
                          <HighlightMatch text={item.subtitle} query={query} />
                        </p>
                      </div>
                    </div>
                    <ArrowRight className={`w-4 h-4 shrink-0 ${isSelected ? 'text-cyan-400' : 'text-[var(--text-muted)]'}`} />
                  </button>
                );
              })}
            </div>

            {/* Footer Keyboard Hints */}
            <div className="px-5 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 flex items-center justify-between text-xs text-[var(--body-muted)]">
              <span>↑↓ Navigate • Enter Open • Esc Close</span>
              <span className="font-mono">{flatItems.length} result{flatItems.length === 1 ? '' : 's'}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalSearchModal;
