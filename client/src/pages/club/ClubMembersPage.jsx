import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import { exportToCsv } from '../../utils/exportCsv';
import {
  Users,
  Search,
  UserPlus,
  Trash2,
  Award,
  CheckCircle2,
  Download,
  ShieldCheck,
} from 'lucide-react';

const ClubMembersPage = () => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const clubId = user?.clubId;

  const [club, setClub] = useState(null);
  const [members, setMembers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('ALL'); // 'ALL' | 'CORE'
  const [loading, setLoading] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  // Add Member Search Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');
  const [studentResults, setStudentResults] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [memberForm, setMemberForm] = useState({
    role: 'Member',
    designation: 'Member',
    isCoreMember: false,
  });

  // Edit / Promote Core Member Modal
  const [editMember, setEditMember] = useState(null);
  const [editForm, setEditForm] = useState({
    designation: '',
    isCoreMember: true,
    photo: '',
    contactPhone: '',
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/clubs');
      if (res.data.success) {
        const myClub =
          (res.data.clubs || []).find((c) => c._id === clubId || c.slug === user?.clubSlug) ||
          res.data.clubs?.[0];
        setClub(myClub);

        if (myClub) {
          const detailRes = await api.get(`/clubs/${myClub._id}`);
          if (detailRes.data.success) {
            setMembers(detailRes.data.members || []);
          }
        }
      }
    } catch (err) {
      console.warn('Club members load notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, [clubId, user?.clubSlug]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  useEffect(() => {
    if (!socket) return;
    const onClubUpdated = () => fetchMembers();
    socket.on('club:updated', onClubUpdated);
    return () => socket.off('club:updated', onClubUpdated);
  }, [socket, fetchMembers]);

  useEffect(() => {
    if (!addModalOpen || !club || studentQuery.trim().length < 2) {
      setStudentResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(
          `/clubs/${club._id}/search-students?q=${encodeURIComponent(studentQuery.trim())}`
        );
        if (res.data.success) {
          setStudentResults(res.data.students || []);
        }
      } catch (err) {
        console.warn('Student search notice:', err.message);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [studentQuery, addModalOpen, club]);

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!club || !selectedStudent) return;
    try {
      const res = await api.post(`/clubs/${club._id}/members`, {
        userId: selectedStudent._id,
        role: memberForm.isCoreMember ? 'Core Team' : 'Member',
        designation: memberForm.designation,
        isCoreMember: memberForm.isCoreMember,
      });
      if (res.data.success) {
        showToast(`${selectedStudent.name} added to ${club.name} & synced to student profile!`);
        setAddModalOpen(false);
        setSelectedStudent(null);
        setStudentQuery('');
        fetchMembers();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not add member');
    }
  };

  const handleRemoveMember = async (memberId, name) => {
    if (!club || !window.confirm(`Remove ${name} from ${club.name}?`)) return;
    try {
      await api.delete(`/clubs/${club._id}/members/${memberId}`);
      showToast(`${name} removed from club roster`);
      fetchMembers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleSaveCoreEdit = async (e) => {
    e.preventDefault();
    if (!club || !editMember) return;
    try {
      await api.put(`/clubs/${club._id}/members/${editMember._id}`, {
        isCoreMember: editForm.isCoreMember,
        role: editForm.isCoreMember ? 'Core Team' : 'Member',
        designation: editForm.designation,
        photo: editForm.photo,
        contactPhone: editForm.contactPhone,
      });
      showToast('Member role & Core Team details updated!');
      setEditMember(null);
      fetchMembers();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed');
    }
  };

  const filtered = members.filter((m) => {
    const matchesTab =
      activeTab === 'ALL' || m.isCoreMember || ['President', 'Secretary', 'Coordinator', 'Core Team', 'Lead'].includes(m.role);
    const matchesSearch =
      !searchTerm ||
      m.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.user?.enrollmentNo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.user?.branch?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.designation?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesTab && matchesSearch;
  });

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
            <Users className="w-3.5 h-3.5" /> Live Member & Core Team Synchronization
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {club?.name || 'Club'} Members & Core Team
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Add existing students by roll number, promote Core Team leaders, and sync memberships directly to student profiles.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() =>
              exportToCsv(
                'campusplus-club-members',
                ['Name', 'Enrollment No', 'Branch', 'Year', 'Email', 'Core Team', 'Designation'],
                filtered.map((m) => [
                  m.user?.name || '',
                  m.user?.enrollmentNo || '',
                  m.user?.branch || '',
                  m.user?.year || '',
                  m.user?.email || '',
                  m.isCoreMember ? 'Yes' : 'No',
                  m.designation || m.role || 'Member',
                ])
              )
            }
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>

          <button
            onClick={() => setAddModalOpen(true)}
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> Add Student Member
          </button>
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search member name, roll no, designation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200"
          />
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-950 border border-slate-800">
          <button
            onClick={() => setActiveTab('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              activeTab === 'ALL' ? 'bg-violet-600 text-white' : 'text-slate-400'
            }`}
          >
            All Members ({members.length})
          </button>
          <button
            onClick={() => setActiveTab('CORE')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              activeTab === 'CORE' ? 'bg-amber-600 text-white' : 'text-slate-400'
            }`}
          >
            Core Team ({members.filter((m) => m.isCoreMember).length})
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Student</th>
                <th className="p-4">Roll Number</th>
                <th className="p-4">Department & Year</th>
                <th className="p-4">Designation</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center py-10 text-slate-500">
                    Loading club roster...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center py-10 text-slate-500">
                    No matching club members found.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-violet-500/20 text-violet-300 flex items-center justify-center font-bold overflow-hidden">
                          {m.photo || m.user?.profileImage ? (
                            <img
                              src={m.photo || m.user?.profileImage}
                              alt={m.user?.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (m.user?.name || 'S').charAt(0)
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-white text-sm">{m.user?.name}</div>
                          <div className="text-[11px] text-slate-400">{m.user?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 font-mono font-bold text-violet-300">
                      {m.user?.enrollmentNo || 'N/A'}
                    </td>
                    <td className="p-4">
                      {m.department || m.user?.branch || 'General'} • Year {m.user?.year || '-'}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1.5">
                        {m.isCoreMember && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold uppercase flex items-center gap-1">
                            <Award className="w-3 h-3" /> CORE
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-violet-500/20 text-violet-300 border border-violet-500/30">
                          {m.designation || m.role || 'Member'}
                        </span>
                      </div>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => {
                          setEditMember(m);
                          setEditForm({
                            designation: m.designation || m.role || 'Core Lead',
                            isCoreMember: !!m.isCoreMember,
                            photo: m.photo || '',
                            contactPhone: m.contactPhone || m.user?.phone || '',
                          });
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[11px] cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 inline mr-1 text-amber-400" />
                        Core / Role
                      </button>
                      <button
                        onClick={() => handleRemoveMember(m._id, m.user?.name)}
                        className="p-1.5 rounded-lg bg-rose-950/40 text-rose-400 hover:bg-rose-900/60 cursor-pointer align-middle"
                        title="Remove Member"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Student Member Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMember}
            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-black text-white">Add Existing Student to {club?.name}</h3>
            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                Search Student by Name, Roll Number or Email
              </label>
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => {
                  setStudentQuery(e.target.value);
                  setSelectedStudent(null);
                }}
                placeholder="Type at least 2 characters..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white"
              />
              {studentResults.length > 0 && !selectedStudent && (
                <div className="mt-2 max-h-40 overflow-y-auto rounded-xl bg-slate-950 border border-slate-800 divide-y divide-slate-800">
                  {studentResults.map((s) => (
                    <button
                      type="button"
                      key={s._id}
                      onClick={() => {
                        setSelectedStudent(s);
                        setStudentQuery(`${s.name} (${s.enrollmentNo})`);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-slate-800 text-xs flex justify-between"
                    >
                      <span className="font-bold text-white">{s.name}</span>
                      <span className="font-mono text-violet-400">{s.enrollmentNo}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                  Designation
                </label>
                <input
                  value={memberForm.designation}
                  onChange={(e) => setMemberForm({ ...memberForm, designation: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={memberForm.isCoreMember}
                    onChange={(e) => setMemberForm({ ...memberForm, isCoreMember: e.target.checked })}
                  />
                  Promote directly to Core Team
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedStudent}
                className="px-5 py-2 rounded-xl bg-violet-600 text-xs font-bold text-white disabled:opacity-50"
              >
                Add & Sync Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit / Core Team Modal */}
      {editMember && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCoreEdit}
            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-base font-black text-white">
              Core Team Role: {editMember.user?.name}
            </h3>
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={editForm.isCoreMember}
                onChange={(e) => setEditForm({ ...editForm, isCoreMember: e.target.checked })}
              />
              Include in Club Core Team Directory
            </label>
            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                Designation
              </label>
              <input
                required
                value={editForm.designation}
                onChange={(e) => setEditForm({ ...editForm, designation: e.target.value })}
                placeholder="e.g. Vice President / Tech Lead"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-400 block mb-1">
                Member Photo URL (Optional)
              </label>
              <input
                value={editForm.photo}
                onChange={(e) => setEditForm({ ...editForm, photo: e.target.value })}
                placeholder="https://..."
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditMember(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-amber-600 text-xs font-bold text-white">
                Save Core Info
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ClubMembersPage;
