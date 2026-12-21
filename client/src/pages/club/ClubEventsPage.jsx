import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import { exportToCsv } from '../../utils/exportCsv';
import DashboardCalendar from '../../components/DashboardCalendar';
import {
  Calendar,
  Plus,
  CheckCircle2,
  MapPin,
  Users,
  Send,
  FileText,
  Download,
  Clock,
  DollarSign,
} from 'lucide-react';

const ClubEventsPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [club, setClub] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [events, setEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('PROPOSALS'); // 'PROPOSALS' | 'EVENTS' | 'CALENDAR'
  const [showModal, setShowModal] = useState(false);

  const getCountdownLabel = (dateVal) => {
    if (!dateVal) return null;
    const diffDays = Math.ceil((new Date(dateVal).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    if (diffDays < 0) return 'Completed';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Tomorrow';
    return `In ${diffDays} days`;
  };
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    objective: '',
    category: 'Technical',
    proposedDate: '',
    startTime: '04:30 PM',
    endTime: '06:30 PM',
    venue: 'Main Auditorium',
    estimatedBudget: 5000,
    requiredResources: 'Projector, Sound System, 100 Chairs',
    expectedParticipants: 100,
    posterUrl: '',
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const clubsRes = await api.get('/clubs');
      const allClubs = clubsRes.data.clubs || [];
      const myClub =
        allClubs.find((c) => c._id === user?.clubId || c.slug === user?.clubSlug) || allClubs[0];
      if (!myClub) return;
      setClub(myClub);

      const res = await api.get(`/clubs/${myClub._id}/proposals`);
      if (res.data.success) {
        setProposals(res.data.proposals || []);
        setEvents(res.data.events || []);
      }
    } catch (err) {
      console.warn('Club events load notice:', err.message);
    }
  }, [user?.clubId, user?.clubSlug]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const onProposalUpdate = () => loadData();
    socket.on('proposal:updated', onProposalUpdate);
    socket.on('event:updated', onProposalUpdate);
    return () => {
      socket.off('proposal:updated', onProposalUpdate);
      socket.off('event:updated', onProposalUpdate);
    };
  }, [socket, loadData]);

  const handleSubmitProposal = async (e) => {
    e.preventDefault();
    if (!club) return;
    try {
      setSubmitting(true);
      const res = await api.post(`/clubs/${club._id}/proposals`, {
        ...form,
        estimatedBudget: Number(form.estimatedBudget) || 0,
        expectedParticipants: Number(form.expectedParticipants) || 50,
      });
      if (res.data.success) {
        showToast('Event Proposal submitted to Super Admin for review & approval!');
        setShowModal(false);
        setForm({
          ...form,
          title: '',
          description: '',
          objective: '',
          posterUrl: '',
        });
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit proposal');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold uppercase mb-2">
            <Calendar className="w-3.5 h-3.5" /> Event Proposals & Official Calendar
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {club?.name || 'Club'} Events & Proposals
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Submit event proposals to Super Admin for approval. Approved proposals automatically publish to the Student & Teacher Events Portal.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Submit Event Proposal
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex p-1 rounded-2xl bg-slate-900 border border-slate-800">
          <button
            onClick={() => setActiveTab('PROPOSALS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'PROPOSALS' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Event Proposals ({proposals.length})
          </button>
          <button
            onClick={() => setActiveTab('EVENTS')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'EVENTS' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Approved Club Events ({events.length})
          </button>
          <button
            onClick={() => setActiveTab('CALENDAR')}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
              activeTab === 'CALENDAR' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Event Calendar
          </button>
        </div>

        {activeTab === 'EVENTS' && events.length > 0 && (
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-club-events',
                ['Title', 'Date', 'Venue', 'Registered', 'Capacity', 'Status'],
                events.map((ev) => [
                  ev.title,
                  new Date(ev.date).toLocaleDateString('en-GB'),
                  ev.venue,
                  ev.registeredCount || 0,
                  ev.capacity || 0,
                  ev.status,
                ])
              )
            }
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Events CSV
          </button>
        )}
      </div>

      {/* Proposals List */}
      {activeTab === 'PROPOSALS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {proposals.length === 0 ? (
            <div className="md:col-span-2 p-12 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
              No event proposals submitted yet. Click "Submit Event Proposal" above to request Super Admin approval.
            </div>
          ) : (
            proposals.map((p) => (
              <div
                key={p._id}
                className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                      {p.category}
                    </span>
                    <h3 className="text-base font-bold text-white mt-1.5">{p.title}</h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                      p.status === 'APPROVED'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : p.status === 'REJECTED'
                        ? 'bg-rose-500/20 text-rose-400'
                        : p.status === 'CHANGES_REQUESTED'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {p.status}
                  </span>
                </div>

                <p className="text-xs text-slate-400">{p.description}</p>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-violet-400" />
                    {new Date(p.proposedDate).toLocaleDateString()} • {p.startTime}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {p.venue}
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-emerald-400" /> Est. {p.expectedParticipants} seats
                  </span>
                  <span className="flex items-center gap-1">
                    <DollarSign className="w-3.5 h-3.5 text-amber-400" /> Budget: ₹{p.estimatedBudget}
                  </span>
                </div>

                {p.reviewNotes && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <span className="font-bold text-slate-400">Super Admin Review Note: </span>
                    <span className="text-slate-200">{p.reviewNotes}</span>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Official Published Events */}
      {activeTab === 'EVENTS' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.length === 0 ? (
            <div className="md:col-span-2 p-12 rounded-3xl bg-slate-900/50 border border-slate-800 text-center text-xs text-slate-400">
              No approved events published yet. Approved proposals automatically appear here.
            </div>
          ) : (
            events.map((ev) => (
              <div
                key={ev._id}
                className="bg-slate-900/60 border border-slate-800 rounded-3xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white">{ev.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{ev.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold uppercase">
                      {ev.status}
                    </span>
                    {getCountdownLabel(ev.date || ev.eventDate) && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-mono font-bold">
                        {getCountdownLabel(ev.date || ev.eventDate)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-300">
                  <span>📅 {new Date(ev.date).toLocaleDateString()} ({ev.startTime})</span>
                  <span>📍 {ev.venue}</span>
                  <span>
                    👥 {ev.registeredCount || 0} / {ev.capacity} Registered
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Interactive Club Event Calendar */}
      {activeTab === 'CALENDAR' && (
        <DashboardCalendar
          events={events}
          calendarEntries={proposals.map((p) => ({
            _id: p._id,
            title: `${p.title} (${p.status})`,
            date: p.proposedDate,
            type: p.status === 'APPROVED' ? 'CLUB_EVENT' : 'EVENT',
            venue: p.venue,
          }))}
          calendarLink="/club/events"
        />
      )}

      {/* Submit Proposal Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitProposal}
            className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl my-8"
          >
            <h3 className="text-lg font-black text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-violet-400" /> Submit Official Event Proposal
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Event Name
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. National AI & Robotics Symposium"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Category
                </label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                >
                  <option value="Technical">Technical</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Sports">Sports</option>
                  <option value="Workshop">Workshop</option>
                  <option value="Hackathon">Hackathon</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                Event Description & Objective
              </label>
              <textarea
                required
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Summary of event activities, speakers, and learning outcomes..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Proposed Date
                </label>
                <input
                  type="date"
                  required
                  value={form.proposedDate}
                  onChange={(e) => setForm({ ...form, proposedDate: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Start Time
                </label>
                <input
                  required
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Est. Budget (₹)
                </label>
                <input
                  type="number"
                  value={form.estimatedBudget}
                  onChange={(e) => setForm({ ...form, estimatedBudget: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Max Participants
                </label>
                <input
                  type="number"
                  value={form.expectedParticipants}
                  onChange={(e) => setForm({ ...form, expectedParticipants: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Requested Venue
                </label>
                <input
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Required Resources
                </label>
                <input
                  value={form.requiredResources}
                  onChange={(e) => setForm({ ...form, requiredResources: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? 'Submitting...' : 'Submit for Approval'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ClubEventsPage;
