import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../services/api';
import ShareBloomButton from '../components/ShareBloomButton';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Search,
  CheckCircle2,
  Sparkles,
  Zap,
  Bookmark,
  Plus,
  Radio,
  AlertTriangle,
  ArrowRight,
  ChevronRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

const EventsPage = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();

  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'ongoing' | 'schedule'
  const [fastTrack, setFastTrack] = useState('All Tracks');
  const [events, setEvents] = useState([]);
  const [venueSchedule, setVenueSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookVenueModal, setBookVenueModal] = useState(false);

  // New venue booking state
  const [venueName, setVenueName] = useState('Main Auditorium');
  const [eventTitle, setEventTitle] = useState('');
  const [startTime, setStartTime] = useState('04:30 PM');
  const [endTime, setEndTime] = useState('06:00 PM');
  const [bookingDate, setBookingDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [conflictError, setConflictError] = useState('');

  const fetchEventsData = async () => {
    try {
      const [evRes, schRes] = await Promise.all([
        api.get(`/events?category=${fastTrack}`),
        api.get('/venues/schedule'),
      ]);

      if (evRes.data.success) {
        setEvents(evRes.data.events);
      }
      if (schRes.data.success) {
        setVenueSchedule(schRes.data.schedule);
      }
    } catch (err) {
      console.warn('Events fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEventsData();
  }, [fastTrack]);

  const handleRegisterEvent = async (eventId, eventTitle) => {
    try {
      const res = await api.post(`/events/${eventId}/register`);
      if (res.data.success) {
        confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
        addToast(`Pass confirmed for '${eventTitle}'! Ticket: ${res.data.registration.qrTicket}`, 'success');
        fetchEventsData();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Registration failed', 'error');
    }
  };

  const handleBookVenue = async (e) => {
    e.preventDefault();
    setConflictError('');
    try {
      const res = await api.post('/venues/book', {
        venueName,
        eventTitle,
        startTime,
        endTime,
        date: bookingDate,
      });

      if (res.data.success) {
        addToast(res.data.message, 'success');
        setBookVenueModal(false);
        setEventTitle('');
        fetchEventsData();
      }
    } catch (err) {
      setConflictError(err.response?.data?.message || 'Venue booking clash detected');
    }
  };

  const tracks = ['All Tracks', 'Hackathons', 'Workshops', 'Cultural', 'Technical', 'Sports'];

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono font-bold text-violet-400 uppercase tracking-wider block mb-1">
            CAMPUS LIFE & RESOURCE GRID
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--heading)] tracking-tight">
            Campus Events & Master Schedule
          </h1>
          <p className="text-[var(--text-secondary)] text-sm sm:text-base mt-1">
            Discover hackathons, guest lectures, cultural fests, and book campus venues seamlessly.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => addToast('Synced 8 events to your personal Google Calendar!', 'success')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-2xl transition flex items-center gap-2"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500" />
            <span>Sync to Google Calendar</span>
          </button>

          <button
            onClick={() => setBookVenueModal(true)}
            className="px-5 py-2.5 bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold rounded-2xl transition flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 text-brand-300" />
            <span>+ Propose Event</span>
          </button>
        </div>
      </div>

      {/* Primary Tabs & Fast Track Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-4">
        <div className="flex items-center gap-2 bg-slate-100/80 p-1 rounded-2xl text-xs font-bold">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`px-4 py-2 rounded-xl transition ${
              activeTab === 'upcoming' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Upcoming Events ({events.length})
          </button>
          <button
            onClick={() => setActiveTab('ongoing')}
            className={`px-4 py-2 rounded-xl transition ${
              activeTab === 'ongoing' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Ongoing & Live (3)
          </button>
          <button
            onClick={() => {
              const el = document.getElementById('venue-schedule-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-4 py-2 rounded-xl text-slate-600 hover:text-slate-900 transition"
          >
            Campus Venue Schedule
          </button>
        </div>

        {/* Fast Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1">
            FAST FILTER:
          </span>
          {tracks.map((track) => (
            <button
              key={track}
              onClick={() => setFastTrack(track)}
              className={`px-3 py-1.5 rounded-xl font-bold transition shrink-0 ${
                fastTrack === track
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {track}
            </button>
          ))}
        </div>
      </div>

      {/* Featured High Priority Events Cards matching Stitch Image 5 */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-slate-400 uppercase tracking-wider">
            FEATURED HIGH PRIORITY
          </span>
          <span className="text-slate-500 font-medium">3 of {events.length} displaying</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {events.slice(0, 3).map((ev, idx) => (
            <div
              key={ev._id || idx}
              className="campus-card overflow-hidden flex flex-col justify-between group hover:border-brand-500/40"
            >
              <div>
                {/* Banner Image with Badges */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <img
                    src={ev.bannerImage}
                    alt={ev.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>

                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-black bg-brand-600 text-white uppercase tracking-wider shadow-sm">
                      {ev.trackBadge || 'TECHNICAL WORKSHOP'}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-xs">
                      {ev.clubName}
                    </span>
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-[11px] font-bold">
                    <span>{ev.prizePool || 'Certificate of Merit'}</span>
                    <span className="font-mono bg-black/40 px-2 py-0.5 rounded backdrop-blur-xs">
                      {ev.startsIn || 'Starts Soon'}
                    </span>
                  </div>
                </div>

                {/* Body Content */}
                <div className="p-5 space-y-3">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">
                    {ev.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {ev.description}
                  </p>

                  <div className="space-y-1.5 pt-2 border-t border-slate-100 text-xs text-slate-600 font-medium">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                      <span>
                        {ev.eventDate
                          ? new Date(ev.eventDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                          : (ev.dateDisplay || 'Upcoming')}{' '}
                        • {ev.startTime && ev.endTime ? `${ev.startTime} - ${ev.endTime}` : (ev.timeDisplay || 'All Day')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span>{ev.venue}</span>
                    </div>
                  </div>

                  {/* Registered Capacity Bar */}
                  <div className="pt-2">
                    <div className="flex justify-between text-[11px] font-semibold mb-1">
                      <span className="text-slate-500">Registered Capacity</span>
                      <span className="font-bold text-slate-900 font-mono">
                        {ev.registeredCount} / {ev.capacity} Seats ({ev.percentFull || 85}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          (ev.percentFull || 85) >= 90 ? 'bg-rose-500' : 'bg-brand-600'
                        }`}
                        style={{ width: `${ev.percentFull || 85}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-5 pt-0 flex items-center gap-2">
                {ev.isRegistered ? (
                  <button
                    disabled
                    className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Pass Confirmed</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleRegisterEvent(ev._id, ev.title)}
                    className="flex-1 py-2.5 bg-[#111827] hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm group"
                  >
                    <span>Register Now</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}

                <ShareBloomButton
                  title={ev.title}
                  text={`${ev.clubName || 'Campus+'} • ${ev.venue}`}
                />

                <button
                  onClick={() => addToast('Event bookmarked to your calendar watchlist!', 'info')}
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition"
                  title="Bookmark"
                >
                  <Bookmark className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Venue Schedule & Space Allocation matching Stitch Image 5 */}
      <div id="venue-schedule-section" className="space-y-4 pt-4">
        <div>
          <span className="text-[10px] font-bold text-brand-700 uppercase tracking-widest block">
            REAL-TIME FACILITY OPERATIONS
          </span>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Live Venue Schedule & Space Allocation
          </h2>
        </div>

        {/* Day Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-bold">
          <button className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600">Mon Oct 6</button>
          <button className="px-4 py-2 rounded-xl bg-[#111827] text-white shadow-sm">
            Tue Oct 7 • Today
          </button>
          <button className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600">Wed Oct 8</button>
          <button className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600">Thu Oct 9</button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left 8 cols: Timeline Allocation Grid */}
          <div className="lg:col-span-8 campus-card p-6 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Timeline Allocation Grid</h3>
              <span className="text-xs font-mono text-slate-500">Current Time: 05:45 PM IST</span>
            </div>

            <div className="space-y-4">
              {/* Time Block 1 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black font-mono text-slate-900">
                      04:30 PM - 06:00 PM
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-100 text-brand-700">
                      CONFIRMED
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Technical Workshop Rehearsal & Setup
                  </h4>
                  <p className="text-xs text-slate-500">
                    Main Auditorium • Booked by <strong className="text-slate-700">IGNITE Club</strong>
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 bg-white px-2.5 py-1 rounded-xl border border-slate-200 self-start sm:self-center">
                  Rehearsal Block
                </span>
              </div>

              {/* Time Block 2 */}
              <div className="p-4 rounded-2xl bg-indigo-50/50 border border-brand-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black font-mono text-brand-700">
                      05:30 PM - 07:30 PM
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-brand-600 text-white">
                      IN PROGRESS
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    DSA Intermediate Problem Solving Sprint
                  </h4>
                  <p className="text-xs text-slate-600">
                    Seminar Hall B • Booked by <strong className="text-slate-800">Coding Club</strong>
                  </p>
                </div>
                <button
                  onClick={() => addToast('Connected to Seminar Hall B live code stream!', 'success')}
                  className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition shadow-sm self-start sm:self-center"
                >
                  Join Stream
                </button>
              </div>

              {/* Time Block 3 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black font-mono text-slate-900">
                      07:00 PM - 08:30 PM
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-sky-100 text-sky-800">
                      SCHEDULED
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Football Inter-Department League Match
                  </h4>
                  <p className="text-xs text-slate-500">
                    Sports Ground • Booked by <strong className="text-slate-700">Sports Club</strong>
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 bg-white px-2.5 py-1 rounded-xl border border-slate-200 self-start sm:self-center">
                  Turf A1
                </span>
              </div>

              {/* Time Block 4 */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black font-mono text-slate-900">
                      08:00 PM - 10:00 PM
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                      OPEN FOR WALK-INS
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    Acoustic Jam Night
                  </h4>
                  <p className="text-xs text-slate-500">
                    Music Room • Booked by <strong className="text-slate-700">Symphony Club</strong>
                  </p>
                </div>
                <span className="text-xs font-mono text-slate-500 bg-white px-2.5 py-1 rounded-xl border border-slate-200 self-start sm:self-center">
                  Bring Instruments
                </span>
              </div>
            </div>
          </div>

          {/* Right 4 cols: Facility Quick Status + Maintenance Alert */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Facility Status Card */}
            <div className="campus-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Facility Quick Status</h3>
                <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Main Auditorium</span>
                  <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 font-bold text-[10px]">
                    Busy until 6:00 PM
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Seminar Hall B</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                    Available Now
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Sports Arena</span>
                  <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-700 font-bold text-[10px]">
                    Floodlights Active
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">Innovation Lab 4</span>
                  <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-brand-700 font-bold text-[10px]">
                    Available (12 PCs Free)
                  </span>
                </div>
              </div>

              <button
                onClick={() => setBookVenueModal(true)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
              >
                <span>Reserve a Venue Slot</span>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* Book Venue Modal with Strict Conflict Prevention */}
      {bookVenueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl space-y-4 border border-slate-200">
            <div>
              <h3 className="text-base font-bold text-slate-900">Reserve Campus Venue</h3>
              <p className="text-xs text-slate-500">Automated clash-detection will prevent overlapping sessions.</p>
            </div>

            {conflictError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{conflictError}</span>
              </div>
            )}

            <form onSubmit={handleBookVenue} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="e.g. AI Research Roundtable"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Select Facility / Venue</label>
                <select
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  <option value="Main Auditorium">Main Auditorium (Cap: 500)</option>
                  <option value="Seminar Hall B">Seminar Hall B (Cap: 200)</option>
                  <option value="Sports Arena">Sports Arena (Cap: 600)</option>
                  <option value="Innovation Lab 4">Innovation Lab 4 (Cap: 60)</option>
                  <option value="Music Room">Music Room (Cap: 40)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <input
                    type="text"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    placeholder="04:30 PM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Time</label>
                  <input
                    type="text"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    placeholder="06:00 PM"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setBookVenueModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111827] text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  Lock Allocation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default EventsPage;
