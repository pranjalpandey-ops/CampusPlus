import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Shield,
  UserPlus,
  Trash2,
  CheckCircle2,
  Sliders,
  Check,
  X,
  Plus,
  Users
} from 'lucide-react';

const ClubSubAdminsPage = () => {
  const { user } = useAuth();
  const clubId = user?.clubId;

  const [club, setClub] = useState(null);
  const [emailInput, setEmailInput] = useState('');
  const [permissions, setPermissions] = useState({
    canManageMembers: true,
    canManageUpdates: true,
    canManageClubInfo: false,
    canViewReports: true,
  });

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchClub = async () => {
    try {
      setLoading(true);
      const res = await api.get('/clubs');
      if (res.data.success) {
        const myClub =
          (res.data.clubs || []).find((c) => c._id === clubId || c.slug === user?.clubSlug) ||
          res.data.clubs?.[0];
        setClub(myClub);
      }
    } catch (err) {
      console.warn('Sub-admins load notice:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClub();
  }, [clubId]);

  const handleAddSubAdmin = async (e) => {
    e.preventDefault();
    if (!emailInput.trim() || !club) return;

    try {
      setActionLoading(true);
      const res = await api.post(`/clubs/${club._id}/sub-admins`, {
        email: emailInput.trim(),
        permissions,
      });

      if (res.data.success) {
        showToast(`Authorized ${emailInput} as Club Sub-Admin!`);
        setEmailInput('');
        fetchClub();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to authorize sub-admin');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveSubAdmin = async (subAdminUserId) => {
    if (!window.confirm('Revoke sub-admin authorization for this user?')) return;
    try {
      setActionLoading(true);
      const res = await api.delete(`/clubs/${club._id}/sub-admins/${subAdminUserId}`);
      if (res.data.success) {
        showToast('Sub-admin access revoked');
        fetchClub();
      }
    } catch (err) {
      showToast('Failed to revoke sub-admin');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold uppercase mb-2">
          <Shield className="w-3.5 h-3.5" />
          Delegated Authority System
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Club Sub-Admins & Permissions Roster
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Appoint trusted core coordinators and assign granular access permissions to govern {club?.name || 'the club'}.
        </p>
      </div>

      {/* Appoint Sub-Admin Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-violet-400" />
          Authorize New Sub-Admin
        </h3>

        <form onSubmit={handleAddSubAdmin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">
              Student Campus Email
            </label>
            <input
              type="email"
              required
              placeholder="e.g. rohan.sub@campusplus.edu"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* Granular Permissions Checkboxes */}
          <div className="bg-slate-950/80 p-4 rounded-2xl border border-slate-800 space-y-3">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              Granular Permission Grants
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissions.canManageMembers}
                  onChange={(e) => setPermissions({ ...permissions, canManageMembers: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
                />
                <span>canManageMembers (Review & roster members)</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissions.canManageUpdates}
                  onChange={(e) => setPermissions({ ...permissions, canManageUpdates: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
                />
                <span>canManageUpdates (Publish club news)</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissions.canManageClubInfo}
                  onChange={(e) => setPermissions({ ...permissions, canManageClubInfo: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
                />
                <span>canManageClubInfo (Edit meeting times & bio)</span>
              </label>

              <label className="flex items-center gap-2.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={permissions.canViewReports}
                  onChange={(e) => setPermissions({ ...permissions, canViewReports: e.target.checked })}
                  className="rounded text-violet-600 focus:ring-violet-500 w-4 h-4"
                />
                <span>canViewReports (Export attendance analytics)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={actionLoading || !emailInput.trim()}
              className="bg-violet-600 hover:bg-violet-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-violet-900/30 flex items-center gap-2 text-xs cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading ? 'Granting Access...' : 'Authorize Sub-Admin'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Existing Sub-Admins List */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-violet-400" />
          Active Authorized Sub-Admins ({club?.subAdmins?.length || 0})
        </h3>

        {(!club?.subAdmins || club.subAdmins.length === 0) ? (
          <div className="text-center py-10 text-slate-500 text-xs">
            No sub-admins appointed yet. Appoint trusted club members above.
          </div>
        ) : (
          <div className="space-y-3">
            {club.subAdmins.map((s, idx) => (
              <div
                key={idx}
                className="bg-slate-950/70 border border-slate-800/80 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/20 text-violet-300 font-bold flex items-center justify-center text-sm border border-violet-500/30">
                    {s.name?.charAt(0) || 'S'}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{s.name}</h4>
                    <p className="text-xs text-slate-400 font-mono">{s.email}</p>
                  </div>
                </div>

                {/* Permissions Badge Badges */}
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                  {s.permissions?.canManageMembers && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      Members ✓
                    </span>
                  )}
                  {s.permissions?.canManageUpdates && (
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      Updates ✓
                    </span>
                  )}
                  {s.permissions?.canManageClubInfo && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Info ✓
                    </span>
                  )}
                  {s.permissions?.canViewReports && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Reports ✓
                    </span>
                  )}
                </div>

                <div>
                  <button
                    onClick={() => handleRemoveSubAdmin(s.user || s._id)}
                    className="p-2 bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 rounded-xl transition border border-rose-900/50 cursor-pointer"
                    title="Revoke Sub-Admin Access"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ClubSubAdminsPage;
