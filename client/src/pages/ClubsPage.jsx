import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ShareBloomButton from '../components/ShareBloomButton';
import { Search, ChevronRight } from 'lucide-react';

const ClubsPage = () => {
  const [clubs, setClubs] = useState([]);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchClubs = async () => {
    try {
      const res = await api.get(`/clubs?category=${category}&search=${searchQuery}`);
      if (res.data.success) {
        setClubs(res.data.clubs);
      }
    } catch (err) {
      console.warn('Clubs fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubs();
  }, [category, searchQuery]);

  const categories = ['All', 'Technical', 'Cultural', 'Sports', 'Entrepreneurship'];

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] mx-auto space-y-8">
        {/* Simplified Clean Header */}
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-medium text-[var(--heading)] tracking-tight">
            Campus Clubs & Societies
          </h1>
          <p className="text-sm sm:text-base text-[var(--body-muted)]">
            Explore engineering labs, creative collectives, athletic squads, and student communities, including club details, events, and member rosters.
          </p>
        </div>

        {/* Category Tabs & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1">
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] border-transparent'
                      : 'bg-[var(--glass-fill)] text-[var(--body-muted)] border-[var(--glass-border)] hover:text-[var(--heading)] hover:bg-[var(--glass-fill-hover)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[var(--body-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search clubs & societies..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[var(--glass-fill)] border border-[var(--glass-border)] rounded-full text-sm text-[var(--heading)] placeholder:text-[var(--body-muted)] focus:outline-none focus:border-[var(--border-strong)]"
            />
          </div>
        </div>

        {/* Clubs Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="flowstate-card h-72 animate-pulse" />
            ))}
          </div>
        ) : clubs.length === 0 ? (
          <div className="flowstate-card p-12 text-center space-y-2">
            <h3 className="text-lg font-medium text-[var(--heading)]">No clubs found</h3>
            <p className="text-sm text-[var(--body-muted)]">
              Try choosing another category or clearing your search filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clubs.map((club, idx) => (
              <div
                key={club._id || idx}
                className="flowstate-card p-6 flex flex-col justify-between space-y-5 group"
              >
                <div className="space-y-4">
                  {/* Top Row: Logo & Category */}
                  <div className="flex items-start justify-between gap-3">
                    <img
                      src={club.logo}
                      alt={club.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-[var(--glass-border)]"
                    />
                    {club.category && (
                      <span className="px-3 py-1 rounded-full text-xs font-mono uppercase bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-[var(--body-muted)]">
                        {club.category}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-medium text-[var(--heading)]">
                      {club.name}
                    </h2>
                    {club.tagline && (
                      <p className="text-xs sm:text-sm text-[var(--accent-highlight)] font-medium mt-0.5">
                        {club.tagline}
                      </p>
                    )}
                    <p className="text-xs sm:text-sm text-[var(--body-muted)] leading-relaxed mt-2 line-clamp-2">
                      {club.description}
                    </p>
                  </div>

                  {/* Stats Row (Members & Events only — Projects removed) */}
                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--glass-border)] text-center">
                    <div className="p-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)]">
                      <span className="text-[11px] font-mono text-[var(--body-muted)] uppercase block">
                        Members
                      </span>
                      <span className="font-mono font-medium text-base text-[var(--heading)]">
                        {club.membersCount}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)]">
                      <span className="text-[11px] font-mono text-[var(--body-muted)] uppercase block">
                        Events
                      </span>
                      <span className="font-mono font-medium text-base text-[var(--heading)]">
                        {club.eventsCount || 8}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Button & Share Bloom */}
                <div className="pt-2 flex items-center justify-between gap-2">
                  <ShareBloomButton
                    title={club.name}
                    text={club.tagline || club.category || 'Campus+ Club'}
                    url={
                      typeof window !== 'undefined'
                        ? `${window.location.origin}/clubs/${club.slug || club._id}`
                        : undefined
                    }
                  />
                  <Link
                    to={`/clubs/${club.slug || club._id}`}
                    className="flowstate-pill-btn h-9 px-4 text-xs sm:text-sm inline-flex items-center gap-1.5"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClubsPage;
