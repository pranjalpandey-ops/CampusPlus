import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  Shield,
  UserPlus,
  AlertTriangle,
  Calendar,
  Lock,
  CheckCircle2,
  XCircle,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Info
} from 'lucide-react';

const ClubAdminPortal = () => {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [selectedClub, setSelectedClub] = useState(null);
  const [subAdminEmail, setSubAdminEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchClubs = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://localhost:5000/api/clubs');
      const allClubs = res.data.clubs || [];
      setClubs(allClubs);
      if (allClubs.length > 0 && !selectedClub) {
        setSelectedClub(allClubs[0]);
      } else if (selectedClub) {
        const updated = allClubs.find(c => c._id === selectedClub._id);
        if (updated) setSelectedClub(updated);
      }
    } catch (err) {
      console.error('Error fetching clubs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubs();
  }, []);

  // Add Sub-Admin
  const handleAddSubAdmin = async (e) => {
    e.preventDefault();
    if (!subAdminEmail.trim() || !selectedClub) return;
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await axios.post(`http://localhost:5000/api/clubs/${selectedClub._id}/sub-admins`, {
        email: subAdminEmail.trim()
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast(`User ${subAdminEmail} assigned as Club Sub-Admin!`);
      setSubAdminEmail('');
      fetchClubs();
    } catch (err) {
      console.error('Error assigning sub-admin:', err);
      showToast(err.response?.data?.message || 'Failed to assign sub-admin. Ensure email exists.');
    } finally {
      setActionLoading(false);
    }
  };

  // Remove Sub-Admin
  const handleRemoveSubAdmin = async (subAdminId) => {
    if (!selectedClub) return;
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:5000/api/clubs/${selectedClub._id}/sub-admins/${subAdminId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast('Sub-admin removed successfully');
      fetchClubs();
    } catch (err) {
      console.error('Error removing sub-admin:', err);
      showToast('Failed to remove sub-admin');
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle Recruitment State
  const handleToggleRecruitment = async (currentStatus) => {
    if (!selectedClub) return;
    try {
      setActionLoading(true);
      const token = localStorage.getItem('token');
      await axios.patch(`http://localhost:5000/api/clubs/${selectedClub._id}/recruitment`, {
        isRecruitmentOpen: !currentStatus
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast(`Recruitment status updated to ${!currentStatus ? 'OPEN' : 'LOCKED'}`);
      fetchClubs();
    } catch (err) {
      console.error('Error updating recruitment:', err);
      showToast('Failed to toggle recruitment status');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Toast Notification */}
        {toastMsg && (
          <div className="fixed top-5 right-5 z-50 bg-indigo-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
            <CheckCircle2 className="w-5 h-5" />
            <span className="font-semibold text-sm">{toastMsg}</span>
          </div>
        )}

        {/* Header Banner */}
        <div className="bg-gradient-to-r from-violet-900/60 via-purple-900/40 to-slate-900 border border-violet-500/20 rounded-3xl p-6 sm:p-8 mb-8 shadow-2xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 relative z-10">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 border border-violet-400/30 text-violet-300 text-xs font-bold uppercase tracking-wider mb-3">
                <Users className="w-3.5 h-3.5" />
                Club Governance & Roster Portal
              </div>
              <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                Student Organization Administration
              </h1>
              <p className="text-slate-400 text-sm sm:text-base mt-1.5 flex items-center gap-2">
                <span>Manage Sub-Admins</span>
                <span>•</span>
                <span>Recruitment Gates</span>
                <span>•</span>
                <span className="text-purple-400">Authenticated: {user?.email}</span>
              </p>
            </div>

            {/* Club Selector */}
            {clubs.length > 0 && (
              <div className="bg-slate-900/90 border border-slate-700/80 p-3 rounded-2xl shadow-xl flex items-center gap-3">
                <span className="text-xs text-slate-400 font-bold uppercase">Club:</span>
                <select
                  value={selectedClub?._id || ''}
                  onChange={(e) => {
                    const c = clubs.find(cl => cl._id === e.target.value);
                    if (c) setSelectedClub(c);
                  }}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white font-bold focus:outline-none focus:border-violet-500 cursor-pointer"
                >
                  {clubs.map(c => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.category})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {selectedClub && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column: Sub-Admin Roster */}
            <div className="lg:col-span-2 space-y-6">
              {/* Add Sub-Admin Card */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Shield className="w-5 h-5 text-violet-400" />
                      Assign Club Sub-Admin
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Grant club management privileges to trusted core coordinators
                    </p>
                  </div>
                </div>

                <form onSubmit={handleAddSubAdmin} className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <UserPlus className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                    <input
                      type="email"
                      placeholder="Enter student campus email (e.g. rohan.deshmukh@campusplus.edu)"
                      value={subAdminEmail}
                      onChange={(e) => setSubAdminEmail(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={actionLoading || !subAdminEmail.trim()}
                    className="bg-violet-600 hover:bg-violet-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-md disabled:opacity-50 text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Authorize Sub-Admin
                  </button>
                </form>
              </div>

              {/* Existing Sub-Admins List */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Users className="w-4 h-4 text-violet-400" />
                    Active Sub-Admins Roster ({selectedClub.subAdmins?.length || 0})
                  </h3>
                  <button onClick={fetchClubs} className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
                    <RefreshCw className="w-3 h-3" /> Refresh
                  </button>
                </div>

                {(!selectedClub.subAdmins || selectedClub.subAdmins.length === 0) ? (
                  <div className="p-8 text-center bg-slate-950/50 rounded-xl border border-dashed border-slate-800 text-slate-500 text-sm">
                    No sub-admins appointed yet. Add members above to delegate club roles.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedClub.subAdmins.map((sub) => (
                      <div key={sub._id} className="bg-slate-950/70 border border-slate-800/80 p-4 rounded-xl flex items-center justify-between">
                        <div className="flex items-center gap-3.5">
                          <div className="w-10 h-10 rounded-full bg-violet-500/20 text-violet-300 font-bold flex items-center justify-center border border-violet-500/30 text-sm">
                            {sub.name?.charAt(0) || 'U'}
                          </div>
                          <div>
                            <div className="font-bold text-slate-200 text-sm">{sub.name}</div>
                            <div className="text-xs text-slate-400">{sub.email}</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-0.5 rounded-md bg-violet-500/20 border border-violet-500/30 text-violet-300 text-xs font-bold">
                            Sub-Admin
                          </span>
                          <button
                            onClick={() => handleRemoveSubAdmin(sub._id)}
                            disabled={actionLoading}
                            className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all cursor-pointer"
                            title="Revoke Sub-Admin Access"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Recruitment and Events Gates Notice */}
            <div className="space-y-6">
              {/* Recruitment Gate Status */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 shadow-xl">
                <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-400" />
                  Membership Recruitment Gate
                </h3>
                <p className="text-xs text-slate-400 mb-4">
                  Control whether prospective students can apply for membership in {selectedClub.name}.
                </p>

                <div className="bg-slate-950/80 border border-slate-800 p-4 rounded-xl mb-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-300">Status:</span>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-black ${
                      selectedClub.isRecruitmentOpen
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      {selectedClub.isRecruitmentOpen ? 'OPEN FOR APPLICATIONS' : 'LOCKED / DISABLED'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => handleToggleRecruitment(selectedClub.isRecruitmentOpen)}
                  disabled={actionLoading}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                    selectedClub.isRecruitmentOpen
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30'
                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
                  }`}
                >
                  {selectedClub.isRecruitmentOpen ? 'Lock Recruitment (Disable Applications)' : 'Open Membership Recruitment'}
                </button>
              </div>

              {/* Event Creation Disabled Notice Box */}
              <div className="bg-amber-950/30 border border-amber-500/30 rounded-2xl p-6 shadow-xl">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-amber-200 text-sm">Event Creation Governance Notice</h4>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      New public event publishing for student organizations is currently centralized and governed by the Office of Student Affairs & Super Admin.
                    </p>
                    <div className="mt-3 p-3 bg-slate-950/60 rounded-xl border border-amber-500/20 text-[11px] text-amber-300 flex items-center gap-2">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>Contact Super Admin at admin@campusplus.edu for inter-college festival approvals.</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Club Quick Info */}
              <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Club Metadata</h4>
                <div className="space-y-2 text-xs text-slate-300">
                  <div className="flex justify-between"><span className="text-slate-500">Lead Admin:</span> <span className="font-semibold text-white">{selectedClub.leadAdmin?.name || 'Assigned Admin'}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Category:</span> <span className="font-semibold text-violet-300">{selectedClub.category}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Total Enrolled:</span> <span className="font-semibold text-white">{selectedClub.membersCount || 0} Students</span></div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClubAdminPortal;
