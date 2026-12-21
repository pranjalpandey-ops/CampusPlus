import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import {
  Users,
  Calendar,
  MapPin,
  ArrowLeft,
  ExternalLink,
  Megaphone,
  Award,
  Clock,
} from 'lucide-react';

const ClubDetailPage = () => {
  const { id } = useParams();
  const [clubData, setClubData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchClubDetail = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/clubs/${id}`);
        if (res.data.success) {
          setClubData(res.data);
        }
      } catch (err) {
        console.warn('Club detail notice:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchClubDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-[var(--accent-highlight)] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!clubData?.club) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center space-y-3">
        <h3 className="text-lg font-bold text-[var(--heading)]">Club record not found</h3>
        <Link to="/clubs" className="text-[var(--accent-highlight)] font-semibold text-sm inline-block hover:underline">
          Return to Clubs
        </Link>
      </div>
    );
  }

  const { club, events = [], updates = [], members = [] } = clubData;
  const coreMembers = members.filter(
    (m) => m.isCoreMember || ['Lead', 'Core Team', 'Coordinator'].includes(m.role)
  );
  const regularMembers = members.filter(
    (m) => !m.isCoreMember && !['Lead', 'Core Team', 'Coordinator'].includes(m.role)
  );

  return (
    <div className="min-h-screen flowstate-ambient-bg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <Link
          to="/clubs"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--body-muted)] hover:text-[var(--heading)] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Clubs</span>
        </Link>

        {/* Hero Banner */}
        <div className="flowstate-card overflow-hidden">
          <div className="relative h-56 w-full overflow-hidden bg-slate-900">
            <img
              src={club.bannerImage}
              alt={club.name}
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/50 to-transparent" />

            <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 text-white">
              <div className="flex items-center gap-4">
                <img
                  src={club.logo}
                  alt={club.name}
                  className="w-16 h-16 rounded-2xl object-cover ring-4 ring-white/80 shadow-lg bg-white"
                />
                <div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500 text-white uppercase tracking-wider">
                    {club.category}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">{club.name}</h1>
                  <p className="text-xs sm:text-sm text-slate-300">{club.tagline}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-5 bg-[var(--bg-elevated)] border-t border-[var(--glass-border)] text-center">
            <div>
              <span className="text-[11px] font-mono text-[var(--body-muted)] uppercase block">Total Members</span>
              <span className="text-xl font-bold text-[var(--heading)] font-mono">
                {members.length > 0 ? members.length : club.membersCount || 0}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-mono text-[var(--body-muted)] uppercase block">Events Listed</span>
              <span className="text-xl font-bold text-[var(--heading)] font-mono">
                {events.length || club.eventsCount || 0}
              </span>
            </div>
            <div>
              <span className="text-[11px] font-mono text-[var(--body-muted)] uppercase block">Projects Built</span>
              <span className="text-xl font-bold text-[var(--heading)] font-mono">{club.projectsCount || 14}</span>
            </div>
            <div>
              <span className="text-[11px] font-mono text-[var(--body-muted)] uppercase block">Coordinator</span>
              <span className="text-xs sm:text-sm font-semibold text-[var(--heading)] truncate block mt-1">
                {club.coordinatorName || 'Faculty & Lead Advisor'}
              </span>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Columns: About, Events, Core Team & Members Roster */}
          <div className="lg:col-span-8 space-y-6">
            {/* Club Details */}
            <div className="flowstate-card p-6 space-y-3">
              <h2 className="text-base font-semibold text-[var(--heading)]">About {club.name}</h2>
              <p className="text-sm text-[var(--body-muted)] leading-relaxed">{club.description}</p>
            </div>

            {/* Club Events */}
            <div className="flowstate-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[var(--accent-highlight)]" />
                  <h2 className="text-base font-semibold text-[var(--heading)]">
                    Club Events ({events.length})
                  </h2>
                </div>
                <Link
                  to="/events"
                  className="text-xs font-semibold text-[var(--accent-highlight)] hover:underline"
                >
                  Open Events Directory →
                </Link>
              </div>
              {events.length === 0 ? (
                <p className="text-sm text-[var(--body-muted)]">No events scheduled for this club yet.</p>
              ) : (
                <div className="space-y-3">
                  {events.map((ev) => (
                    <div
                      key={ev._id}
                      className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-semibold text-[var(--heading)]">{ev.title}</h3>
                          {ev.status && (
                            <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[var(--glass-fill)] border border-[var(--glass-border)] text-[var(--accent-highlight)]">
                              {ev.status}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[var(--body-muted)] flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {ev.venue || 'Campus Venue'}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />{' '}
                            {ev.eventDate
                              ? new Date(ev.eventDate).toLocaleDateString('en-GB', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })
                              : ev.dateDisplay || 'Upcoming'}
                            {ev.startTime ? ` (${ev.startTime})` : ''}
                          </span>
                        </p>
                      </div>
                      <Link
                        to="/events"
                        className="flowstate-pill-btn h-8 px-4 text-xs shrink-0"
                      >
                        View Event
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Core Team Leadership */}
            <div className="flowstate-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[var(--accent-highlight)]" />
                <h2 className="text-base font-semibold text-[var(--heading)]">
                  Core Team & Leadership ({coreMembers.length})
                </h2>
              </div>
              {coreMembers.length === 0 ? (
                <p className="text-sm text-[var(--body-muted)]">No core team officers recorded yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {coreMembers.map((m) => (
                    <div
                      key={m._id}
                      className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex items-center gap-3"
                    >
                      <div className="w-10 h-10 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-[var(--accent-highlight)] flex items-center justify-center font-bold overflow-hidden shrink-0">
                        {m.photo || m.user?.avatar ? (
                          <img
                            src={m.photo || m.user?.avatar}
                            alt={m.user?.name || 'Member'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (m.user?.name || 'C').charAt(0)
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--heading)] truncate">
                          {m.user?.name || 'Club Officer'}
                        </p>
                        <p className="text-xs text-[var(--accent-highlight)] font-medium truncate">
                          {m.designation || m.role}
                        </p>
                        {(m.user?.enrollmentNo || m.user?.branch) && (
                          <p className="text-[11px] font-mono text-[var(--body-muted)] truncate">
                            {[m.user?.enrollmentNo, m.user?.branch, m.user?.year ? `Yr ${m.user.year}` : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Full Club Members Roster */}
            <div className="flowstate-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--accent-highlight)]" />
                  <h2 className="text-base font-semibold text-[var(--heading)]">
                    Club Members Roster ({members.length})
                  </h2>
                </div>
                <span className="text-xs font-mono text-[var(--body-muted)]">
                  Verified Directory
                </span>
              </div>
              {members.length === 0 ? (
                <p className="text-sm text-[var(--body-muted)]">
                  No members currently assigned to this club roster.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[var(--glass-border)] text-[11px] font-mono uppercase tracking-wider text-[var(--body-muted)]">
                        <th className="py-2.5 pr-4">Member</th>
                        <th className="py-2.5 pr-4">Roll / ID</th>
                        <th className="py-2.5 pr-4">Department</th>
                        <th className="py-2.5">Role / Designation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--glass-border)]">
                      {[...coreMembers, ...regularMembers].map((m) => (
                        <tr key={m._id} className="hover:bg-[var(--bg-elevated)]/60 transition">
                          <td className="py-2.5 pr-4 font-medium text-[var(--heading)]">
                            {m.user?.name || 'Student Member'}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-xs text-[var(--body-muted)]">
                            {m.user?.enrollmentNo || '—'}
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-[var(--body-muted)]">
                            {m.department || m.user?.branch || '—'}
                            {m.user?.year ? ` · Yr ${m.user.year}` : ''}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                m.isCoreMember
                                  ? 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
                                  : 'bg-[var(--glass-fill)] text-[var(--body-muted)] border-[var(--glass-border)]'
                              }`}
                            >
                              {m.designation || m.role || 'Member'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right 4 Columns: Club Details & Recent Announcements */}
          <div className="lg:col-span-4 space-y-6">
            <div className="flowstate-card p-5 space-y-3">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--accent-highlight)]">
                Club Schedule & Details
              </h3>
              <p className="text-sm text-[var(--heading)] font-medium">
                {club.meetingSchedule || 'Every Thursday, 5:30 PM • Seminar Hall B'}
              </p>
              <div className="pt-3 border-t border-[var(--glass-border)] space-y-2 text-xs text-[var(--body-muted)]">
                <div className="flex justify-between">
                  <span>Category</span>
                  <span className="font-semibold text-[var(--heading)]">{club.category}</span>
                </div>
                <div className="flex justify-between">
                  <span>Faculty / Lead Coordinator</span>
                  <span className="font-semibold text-[var(--heading)]">{club.coordinatorName || 'Assigned Lead'}</span>
                </div>
              </div>
              {club.discordLink && (
                <a
                  href={club.discordLink}
                  target="_blank"
                  rel="noreferrer"
                  className="pt-2 border-t border-[var(--glass-border)] flex items-center justify-between text-xs text-[var(--accent-highlight)] font-semibold hover:underline"
                >
                  <span>Community Channel</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <div className="flowstate-card p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[var(--accent-highlight)]" />
                <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--heading)]">
                  Club Announcements ({updates.length})
                </h3>
              </div>
              {updates.length === 0 ? (
                <p className="text-xs text-[var(--body-muted)]">No active announcements for this club.</p>
              ) : (
                <div className="space-y-2.5">
                  {updates.slice(0, 4).map((upd) => (
                    <div
                      key={upd._id}
                      className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] space-y-1"
                    >
                      <p className="text-xs font-semibold text-[var(--heading)]">{upd.title}</p>
                      <p className="text-[11px] text-[var(--body-muted)] line-clamp-2">{upd.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClubDetailPage;
