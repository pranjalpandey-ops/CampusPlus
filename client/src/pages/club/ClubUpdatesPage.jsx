import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import VoiceNoteRecorder from '../../components/VoiceNoteRecorder';
import { Radio, Send, CheckCircle2, Users, Link2 } from 'lucide-react';

const ClubUpdatesPage = () => {
  const { user } = useAuth();
  const [club, setClub] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [headline, setHeadline] = useState('');
  const [details, setDetails] = useState('');
  const [targetAudience, setTargetAudience] = useState('CLUB_MEMBERS');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [expiryDays, setExpiryDays] = useState(60);
  const [submitting, setSubmitting] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const loadUpdates = useCallback(async () => {
    try {
      const clubsRes = await api.get('/clubs');
      const allClubs = clubsRes.data.clubs || [];
      const myClub =
        allClubs.find((c) => c._id === user?.clubId || c.slug === user?.clubSlug) || allClubs[0];
      if (!myClub) return;
      setClub(myClub);

      const detailRes = await api.get(`/clubs/${myClub._id}`);
      if (detailRes.data.success) {
        setUpdates(detailRes.data.updates || []);
      }
    } catch (err) {
      console.warn('Club updates load notice:', err.message);
    }
  }, [user?.clubId, user?.clubSlug]);

  useEffect(() => {
    loadUpdates();
  }, [loadUpdates]);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!club) return;
    try {
      setSubmitting(true);
      const res = await api.post(`/clubs/${club._id}/updates`, {
        title: headline,
        description: details,
        targetAudience,
        attachmentUrl: attachmentUrl.trim(),
        expiryDays: Number(expiryDays) || 60,
      });
      if (res.data.success) {
        showToast(res.data.message || 'Targeted club announcement dispatched!');
        setHeadline('');
        setDetails('');
        setAttachmentUrl('');
        loadUpdates();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to dispatch club update');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold uppercase mb-2">
          <Radio className="w-3.5 h-3.5" /> Targeted Audience Dispatch
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          {club?.name || 'Club'} Announcements & Updates
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Broadcast targeted updates exclusively to All College Students, Club Members, or Core Team Members.
        </p>
      </div>

      <form
        onSubmit={handlePost}
        className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
              Target Notification Audience
            </label>
            <select
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white font-semibold"
            >
              <option value="CLUB_MEMBERS">Only Club Members</option>
              <option value="CORE_MEMBERS">Only Core Team Members</option>
              <option value="ALL_STUDENTS">All College Students</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
              Auto-Expiry (Days)
            </label>
            <input
              type="number"
              min="1"
              max="365"
              value={expiryDays}
              onChange={(e) => setExpiryDays(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
            Announcement Headline
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Weekly Systems Engineering Sync Tomorrow at 5:30 PM"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
            Details & Agenda
          </label>
          <textarea
            rows={4}
            required
            placeholder="Provide meeting link, room agenda, or project repo details..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-xs text-slate-200"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
            Attachment URL (Optional)
          </label>
          <div className="relative">
            <Link2 className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="url"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              placeholder="https://drive.google.com/..."
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white"
            />
          </div>
        </div>

        <VoiceNoteRecorder title="Optional Club Voice Briefing Preview" />

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="bg-violet-600 hover:bg-violet-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg flex items-center gap-2 text-xs cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Dispatching...' : 'Post Club Update & Notify Audience'}</span>
          </button>
        </div>
      </form>

      {/* Past Club Updates */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Users className="w-4 h-4 text-violet-400" /> Recent Dispatches ({updates.length})
        </h3>
        {updates.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">No club announcements dispatched yet.</p>
        ) : (
          updates.map((u) => (
            <div key={u._id} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-bold text-white text-sm">{u.title}</h4>
                <span className="px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 text-[10px] font-bold">
                  {u.targetAudience || 'CLUB_MEMBERS'}
                </span>
              </div>
              <p className="text-xs text-slate-400">{u.description}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ClubUpdatesPage;
