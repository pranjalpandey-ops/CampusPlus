import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import {
  UserPlus,
  CheckCircle2,
  XCircle,
  Calendar,
  Briefcase,
  Sparkles,
  Clock,
  Check,
  X,
} from 'lucide-react';

const ClubRecruitmentPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [club, setClub] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const [config, setConfig] = useState({
    recruitmentStatus: 'Closed',
    recruitmentStartDate: '',
    recruitmentEndDate: '',
    recruitmentDescription: '',
    openPositionsText: 'Technical Associate, Content & Design, Event Coordinator',
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const clubsRes = await api.get('/clubs');
      const allClubs = clubsRes.data.clubs || [];
      const myClub =
        allClubs.find((c) => c._id === user?.clubId || c.slug === user?.clubSlug) || allClubs[0];
      if (!myClub) return;
      setClub(myClub);
      setConfig({
        recruitmentStatus: myClub.recruitmentStatus || 'Closed',
        recruitmentStartDate: myClub.recruitmentStartDate
          ? new Date(myClub.recruitmentStartDate).toISOString().split('T')[0]
          : '',
        recruitmentEndDate: myClub.recruitmentEndDate
          ? new Date(myClub.recruitmentEndDate).toISOString().split('T')[0]
          : '',
        recruitmentDescription: myClub.recruitmentDescription || '',
        openPositionsText: (myClub.openPositions || []).join(', '),
      });

      const appRes = await api.get(`/clubs/${myClub._id}/applications`);
      if (appRes.data.success) {
        setApplications(appRes.data.applications || []);
      }
    } catch (err) {
      console.warn('Recruitment load notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.clubId, user?.clubSlug]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!socket) return;
    const onClubUpdate = () => loadData();
    socket.on('club:updated', onClubUpdate);
    return () => socket.off('club:updated', onClubUpdate);
  }, [socket, loadData]);

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!club) return;
    try {
      setSaving(true);
      const positions = config.openPositionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await api.put(`/clubs/${club._id}/recruitment`, {
        recruitmentStatus: config.recruitmentStatus,
        recruitmentStartDate: config.recruitmentStartDate || null,
        recruitmentEndDate: config.recruitmentEndDate || null,
        recruitmentDescription: config.recruitmentDescription,
        openPositions: positions,
      });

      if (res.data.success) {
        showToast(
          `Recruitment ${config.recruitmentStatus === 'Open' ? 'OPENED' : 'CLOSED'} & synced to student portals!`
        );
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update recruitment settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReviewApplication = async (appId, status) => {
    if (!club) return;
    try {
      const note = window.prompt(
        status === 'ACCEPTED'
          ? 'Optional welcome note for the selected student:'
          : 'Optional feedback note for the applicant:',
        status === 'ACCEPTED' ? 'Welcome to the team!' : 'Thank you for applying.'
      );
      if (note === null) return;

      const res = await api.put(`/clubs/${club._id}/applications/${appId}`, {
        status,
        reviewNote: note,
      });
      if (res.data.success) {
        showToast(
          status === 'ACCEPTED'
            ? 'Applicant accepted & automatically added to Club Members!'
            : 'Application declined and student notified.'
        );
        loadData();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to review application');
    }
  };

  const filteredApps = applications.filter(
    (a) => filterStatus === 'ALL' || a.status === filterStatus
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold uppercase mb-2">
            <UserPlus className="w-3.5 h-3.5" /> Live Student Intake Control
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {club?.name || 'Club'} Recruitment & Applications
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Open or close student recruitment windows, list open positions, and accept/reject incoming applicants.
          </p>
        </div>

        <span
          className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-wider border ${
            config.recruitmentStatus === 'Open'
              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
              : 'bg-slate-800 text-slate-400 border-slate-700'
          }`}
        >
          Drive Status: {config.recruitmentStatus}
        </span>
      </div>

      {/* Recruitment Config Form */}
      <form
        onSubmit={handleSaveConfig}
        className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
              Recruitment Gate
            </label>
            <select
              value={config.recruitmentStatus}
              onChange={(e) => setConfig({ ...config, recruitmentStatus: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white font-semibold"
            >
              <option value="Open">OPEN — Accepting Student Applications</option>
              <option value="Closed">CLOSED — Applications Paused</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
              Start Date
            </label>
            <input
              type="date"
              value={config.recruitmentStartDate}
              onChange={(e) => setConfig({ ...config, recruitmentStartDate: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
              Application Deadline
            </label>
            <input
              type="date"
              value={config.recruitmentEndDate}
              onChange={(e) => setConfig({ ...config, recruitmentEndDate: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
            Available Positions (Comma Separated)
          </label>
          <input
            type="text"
            value={config.openPositionsText}
            onChange={(e) => setConfig({ ...config, openPositionsText: e.target.value })}
            placeholder="Frontend Developer, Robotics Engineer, Event Coordinator"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
          />
        </div>

        <div>
          <label className="text-xs font-bold uppercase text-slate-400 block mb-1.5">
            Recruitment Brief & Eligibility
          </label>
          <textarea
            rows={2}
            value={config.recruitmentDescription}
            onChange={(e) => setConfig({ ...config, recruitmentDescription: e.target.value })}
            placeholder="Describe expectations, interview schedule, and prerequisites..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-white"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold shadow-lg cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Publish Recruitment Settings'}
          </button>
        </div>
      </form>

      {/* Applications List */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-violet-400" />
            Student Applications ({filteredApps.length})
          </h2>
          <div className="flex gap-2">
            {['ALL', 'PENDING', 'ACCEPTED', 'REJECTED'].map((st) => (
              <button
                key={st}
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                  filterStatus === st
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-950 text-slate-400 border border-slate-800'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-8 text-center">Loading student applications...</p>
        ) : filteredApps.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            No student recruitment applications match this filter yet.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredApps.map((app) => (
              <div
                key={app._id}
                className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">{app.student?.name}</span>
                    <span className="font-mono text-[11px] text-violet-300">
                      {app.student?.enrollmentNo}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      • {app.student?.branch} ({app.student?.year})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        app.status === 'ACCEPTED'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : app.status === 'REJECTED'
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-cyan-400">Role Applied: {app.position}</p>
                  {app.statement && <p className="text-xs text-slate-300">{app.statement}</p>}
                  {app.skills?.length > 0 && (
                    <p className="text-[11px] text-slate-400">Skills: {app.skills.join(', ')}</p>
                  )}
                </div>

                {app.status === 'PENDING' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleReviewApplication(app._id, 'ACCEPTED')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      onClick={() => handleReviewApplication(app._id, 'REJECTED')}
                      className="px-3.5 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/30 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClubRecruitmentPage;
