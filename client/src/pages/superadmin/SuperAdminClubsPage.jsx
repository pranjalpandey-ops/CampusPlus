import React, { useState, useEffect, useCallback } from 'react';
import { Award, CheckCircle, XCircle, AlertCircle, Calendar, MapPin, Users, DollarSign } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';

export default function SuperAdminClubsPage() {
  const { socket } = useSocket();
  const [clubs, setClubs] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [reviewModal, setReviewModal] = useState(null); // { proposalId, title, status, note }

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [clubsRes, propRes] = await Promise.all([api.get('/clubs'), api.get('/admin/proposals')]);
      if (clubsRes.data.success) setClubs(clubsRes.data.clubs || []);
      if (propRes.data.success) setProposals(propRes.data.proposals || []);
    } catch (err) {
      console.warn('SuperAdmin clubs load notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchData();
    socket.on('proposal:updated', refresh);
    socket.on('club:updated', refresh);
    return () => {
      socket.off('proposal:updated', refresh);
      socket.off('club:updated', refresh);
    };
  }, [socket, fetchData]);

  const openReviewModal = (proposal, status) => {
    setReviewModal({
      proposalId: proposal._id,
      title: proposal.title,
      status,
      note:
        status === 'APPROVED'
          ? 'Approved and scheduled on official campus calendar.'
          : '',
    });
  };

  const handleConfirmReview = async (e) => {
    e.preventDefault();
    if (!reviewModal) return;
    try {
      const res = await api.put(`/admin/proposals/${reviewModal.proposalId}`, {
        status: reviewModal.status,
        reviewNotes: reviewModal.note,
      });
      if (res.data.success) {
        showToast(res.data.message || `Proposal ${reviewModal.status}`);
        setReviewModal(null);
        fetchData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update proposal');
    }
  };

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-purple-600 text-white px-5 py-3 rounded-xl shadow-2xl text-sm font-semibold">
          {toastMsg}
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Award className="w-6 h-6 text-purple-400" />
          Student Clubs & Event Proposal Approvals
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Approve club event proposals to publish them into the official campus Events portal & calendar.
        </p>
      </div>

      {/* Event Proposals Review Queue */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        <h2 className="text-base font-bold text-white">
          Club Event Proposal Approval Queue ({proposals.length})
        </h2>
        {loading ? (
          <p className="text-xs text-slate-500">Loading proposals...</p>
        ) : proposals.length === 0 ? (
          <p className="text-xs text-slate-500">No club event proposals submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {proposals.map((p) => (
              <div
                key={p._id}
                className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-purple-400">{p.club?.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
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
                  <h3 className="text-sm font-bold text-white">{p.title}</h3>
                  <p className="text-xs text-slate-400">{p.description}</p>
                  <div className="flex flex-wrap gap-4 text-[11px] text-slate-300">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                      {new Date(p.proposedDate).toLocaleDateString()} • {p.startTime}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-purple-400" /> {p.venue}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-emerald-400" /> {p.expectedParticipants} seats
                    </span>
                    <span className="flex items-center gap-1">
                      <DollarSign className="w-3.5 h-3.5 text-amber-400" /> ₹{p.estimatedBudget}
                    </span>
                  </div>
                </div>

                {p.status !== 'APPROVED' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => openReviewModal(p, 'APPROVED')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Approve & Publish
                    </button>
                    <button
                      onClick={() => openReviewModal(p, 'CHANGES_REQUESTED')}
                      className="px-3 py-2 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <AlertCircle className="w-3.5 h-3.5" /> Changes
                    </button>
                    <button
                      onClick={() => openReviewModal(p, 'REJECTED')}
                      className="px-3 py-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Clubs Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/70 text-slate-400 uppercase text-xs tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Club Entity</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Coordinator</th>
                <th className="px-6 py-4">Members</th>
                <th className="px-6 py-4">Recruitment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {clubs.map((c) => (
                <tr key={c._id} className="hover:bg-slate-800/40">
                  <td className="px-6 py-4 font-semibold text-white">{c.name}</td>
                  <td className="px-6 py-4 text-xs">{c.category}</td>
                  <td className="px-6 py-4 text-xs">{c.coordinator?.name || 'Assigned Admin'}</td>
                  <td className="px-6 py-4 font-mono">{c.membersCount || 0}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        c.recruitmentStatus === 'Open'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {c.recruitmentStatus || 'Closed'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {reviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmReview}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-white">
              {reviewModal.status === 'APPROVED'
                ? 'Approve & Publish Proposal'
                : reviewModal.status === 'CHANGES_REQUESTED'
                ? 'Request Changes'
                : 'Reject Event Proposal'}
            </h3>
            <p className="text-xs text-slate-400">
              Proposal: <strong className="text-white">{reviewModal.title}</strong>
            </p>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
                Review Note for Club Coordinator
              </label>
              <textarea
                rows={3}
                value={reviewModal.note}
                onChange={(e) => setReviewModal({ ...reviewModal, note: e.target.value })}
                placeholder="Optional feedback, scheduling notes, or revision guidance..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-white text-xs font-bold cursor-pointer"
                style={{ backgroundColor: 'var(--role-primary, #A855F7)' }}
              >
                Confirm {reviewModal.status.replace('_', ' ')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
