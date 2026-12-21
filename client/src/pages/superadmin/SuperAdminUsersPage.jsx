import React, { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import HoldToDeleteButton from '../../components/HoldToDeleteButton';
import PageTransition from '../../components/PageTransition';
import {
  Users,
  Search,
  UserPlus,
  Edit3,
  UserCheck,
  UserX,
  RefreshCw,
  X,
  CheckCircle2,
  Building2,
} from 'lucide-react';

const ROLE_LABELS = {
  student: 'Student',
  teacher: 'Teacher',
  librarian: 'Librarian',
  canteen_owner: 'Canteen Owner',
  club_admin: 'Club Admin',
  club_sub_admin: 'Club Sub-Admin',
  super_admin: 'Super Admin',
};

const ROLE_BADGE_MAP = {
  student: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  teacher: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  librarian: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  canteen_owner: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  club_admin: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  club_sub_admin: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  super_admin: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const EMPTY_STAFF_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'teacher',
  enrollmentNo: '',
  branch: '',
  year: 'Staff',
  phone: '',
  bio: '',
  canteenId: '',
};

export default function SuperAdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const { addToast } = useNotifications();

  const [users, setUsers] = useState([]);
  const [canteens, setCanteens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const [addOpen, setAddOpen] = useState(false);
  const [staffForm, setStaffForm] = useState(EMPTY_STAFF_FORM);
  const [submitting, setSubmitting] = useState(false);

  const [editModal, setEditModal] = useState({ isOpen: false, user: null, form: {} });
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchUsersAndCanteens = useCallback(async () => {
    try {
      setLoading(true);
      const [usersRes, canteensRes] = await Promise.all([
        api.get('/admin/users'),
        api.get('/canteens').catch(() => null),
      ]);
      if (usersRes.data?.success) {
        setUsers(usersRes.data.users || []);
      }
      if (canteensRes?.data?.canteens) {
        const list = canteensRes.data.canteens;
        setCanteens(list);
        if (list.length > 0) {
          setStaffForm((prev) => (prev.canteenId ? prev : { ...prev, canteenId: list[0]._id }));
        }
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load user profiles', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchUsersAndCanteens();
  }, [fetchUsersAndCanteens]);

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    if (staffForm.role === 'canteen_owner' && !staffForm.canteenId) {
      addToast('Please select a canteen outlet for the Canteen Owner.', 'warning');
      return;
    }
    try {
      setSubmitting(true);
      const res = await api.post('/admin/users', staffForm);
      if (res.data?.success && res.data.user) {
        setUsers((prev) => [res.data.user, ...prev]);
        addToast(res.data.message || 'Staff profile created successfully', 'success');
        setAddOpen(false);
        setStaffForm({
          ...EMPTY_STAFF_FORM,
          canteenId: canteens[0]?._id || '',
        });
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create staff profile', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (u) => {
    setEditModal({
      isOpen: true,
      user: u,
      form: {
        name: u.name || '',
        email: u.email || '',
        enrollmentNo: u.enrollmentNo || '',
        branch: u.branch || '',
        year: u.year || '',
        phone: u.phone || '',
        bio: u.bio || '',
        role: u.role || 'student',
        canteenId: u.canteenId || canteens[0]?._id || '',
        activeStatus: u.activeStatus !== false,
        password: '',
      },
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editModal.user) return;
    try {
      setSavingEdit(true);
      const payload = { ...editModal.form };
      if (!payload.password) delete payload.password;
      if (payload.role !== 'canteen_owner') delete payload.canteenId;

      const res = await api.put(`/admin/users/${editModal.user._id}`, payload);
      if (res.data?.success && res.data.user) {
        setUsers((prev) => prev.map((u) => (u._id === editModal.user._id ? res.data.user : u)));
        addToast(`Updated profile for ${res.data.user.name}`, 'success');
        setEditModal({ isOpen: false, user: null, form: {} });
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update user profile', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleUserStatus = async (u) => {
    const nextStatus = u.activeStatus === false;
    try {
      const res = await api.put(`/admin/users/${u._id}`, { activeStatus: nextStatus });
      if (res.data?.success && res.data.user) {
        setUsers((prev) => prev.map((item) => (item._id === u._id ? res.data.user : item)));
        addToast(
          nextStatus ? `${u.name} account activated` : `${u.name} account suspended`,
          nextStatus ? 'success' : 'warning'
        );
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  const handleDeleteUser = async (u) => {
    try {
      const res = await api.delete(`/admin/users/${u._id}`);
      if (res.data?.success) {
        setUsers((prev) => prev.filter((item) => item._id !== u._id));
        addToast(`Removed ${u.name} from directory`, 'info');
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to remove profile', 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.enrollmentNo || '').toLowerCase().includes(q) ||
      (u.canteenName || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <PageTransition className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0D1528]/90 border border-slate-800 rounded-3xl p-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white flex items-center gap-3">
            <Users className="w-7 h-7 text-cyan-400" />
            <span>Profile &amp; Staff Directory</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Super Admin exclusively provisions Teachers, Librarians, and Canteen Owners, and manages all campus profiles.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={fetchUsersAndCanteens}
            className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
            title="Refresh Profiles"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-cyan-400' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:brightness-110 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 transition cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Teacher / Librarian / Canteen Owner</span>
          </button>
        </div>
      </div>

      {/* Role Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Students (Self Sign-Up)', value: users.filter((u) => u.role === 'student').length, accent: 'text-blue-400' },
          { label: 'Teachers', value: users.filter((u) => u.role === 'teacher').length, accent: 'text-cyan-400' },
          { label: 'Librarians', value: users.filter((u) => u.role === 'librarian').length, accent: 'text-sky-400' },
          { label: 'Canteen Owners', value: users.filter((u) => u.role === 'canteen_owner').length, accent: 'text-orange-400' },
        ].map((stat) => (
          <div key={stat.label} className="bg-[#0D1528]/80 border border-slate-800 rounded-2xl p-4">
            <span className="text-xs font-medium text-slate-400 block">{stat.label}</span>
            <span className={`text-2xl font-bold mt-1 block ${stat.accent}`}>{stat.value}</span>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, ID/roll number, or canteen..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#0D1528] border border-slate-800 rounded-xl text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-500"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-[#0D1528] border border-slate-800 text-white rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:border-cyan-500"
        >
          <option value="ALL">All Roles ({users.length})</option>
          <option value="student">Students</option>
          <option value="teacher">Teachers</option>
          <option value="librarian">Librarians</option>
          <option value="canteen_owner">Canteen Owners</option>
          <option value="club_admin">Club Admins</option>
          <option value="club_sub_admin">Club Sub-Admins</option>
          <option value="super_admin">Super Admins</option>
        </select>
      </div>

      {/* Users Table */}
      <div className="bg-[#0D1528]/90 border border-slate-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-6 py-4">Account &amp; ID</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Department / Outlet</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Manage Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {loading ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                    Loading campus directory...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                    No matching profiles found.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isActive = u.activeStatus !== false;
                  const isSelf = String(currentAdmin?._id) === String(u._id);
                  return (
                    <tr key={u._id} className="hover:bg-slate-900/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-white shrink-0">
                            {(u.name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-white">{u.name}</p>
                            <p className="text-xs text-slate-400">{u.email}</p>
                            <p className="text-[11px] font-mono text-cyan-400 mt-0.5">{u.enrollmentNo}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${ROLE_BADGE_MAP[u.role] || ROLE_BADGE_MAP.student}`}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-300">
                        {u.canteenName ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-500/10 border border-orange-500/25 text-orange-300 font-medium">
                            <Building2 className="w-3.5 h-3.5" />
                            {u.canteenName}
                          </span>
                        ) : u.clubName ? (
                          <span>{u.clubName}</span>
                        ) : (
                          <span>{u.branch || 'Campus General'}</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full ${
                          isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                          {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-white font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Edit Profile</span>
                          </button>
                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => toggleUserStatus(u)}
                                title={isActive ? 'Suspend Account' : 'Activate Account'}
                                className={`p-1.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                                  isActive
                                    ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20'
                                    : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20'
                                }`}
                              >
                                {isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                              </button>
                              <HoldToDeleteButton
                                compact
                                itemTitle={u.name}
                                holdDurationMs={900}
                                onConfirmDelete={() => handleDeleteUser(u)}
                              />
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Teacher / Librarian / Canteen Owner Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateStaff}
            className="bg-[#0D1528] border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-lg">Add Staff Account</h3>
                  <p className="text-xs text-slate-400">Provision Teacher, Librarian, or Canteen Owner dashboard access</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Role *</label>
                <select
                  value={staffForm.role}
                  onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                >
                  <option value="teacher">Teacher / Faculty</option>
                  <option value="librarian">Librarian</option>
                  <option value="canteen_owner">Canteen Owner</option>
                  <option value="club_admin">Club Admin</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Staff / ID Code</label>
                <input
                  type="text"
                  value={staffForm.enrollmentNo}
                  onChange={(e) => setStaffForm({ ...staffForm, enrollmentNo: e.target.value })}
                  placeholder="Auto-generated if empty"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono uppercase"
                />
              </div>
            </div>

            {staffForm.role === 'canteen_owner' && (
              <div className="text-sm">
                <label className="text-xs font-semibold text-orange-300 block mb-1">Assign Canteen Outlet *</label>
                <select
                  required
                  value={staffForm.canteenId}
                  onChange={(e) => setStaffForm({ ...staffForm, canteenId: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-orange-500/40 rounded-xl text-white"
                >
                  <option value="">Select Canteen Outlet...</option>
                  {canteens.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                  placeholder="e.g. Prof. Ananya Nair"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Campus Email *</label>
                <input
                  type="email"
                  required
                  value={staffForm.email}
                  onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
                  placeholder="name@campusplus.edu"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Initial Password *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={staffForm.password}
                  onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
                  placeholder="Min 6 characters"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Phone</label>
                <input
                  type="text"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  placeholder="+91 98..."
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>
            </div>

            <div className="text-sm">
              <label className="text-xs font-semibold text-slate-300 block mb-1">Department / Designation</label>
              <input
                type="text"
                value={staffForm.branch}
                onChange={(e) => setStaffForm({ ...staffForm, branch: e.target.value })}
                placeholder="e.g. Computer Science Department / Central Library"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-semibold text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Creating...' : 'Create Staff Account'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manage User Profile Modal */}
      {editModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveEdit}
            className="bg-[#0D1528] border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl my-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-white text-lg">Manage User Profile</h3>
                <p className="text-xs text-slate-400">{editModal.user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditModal({ isOpen: false, user: null, form: {} })}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editModal.form.name || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, name: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Role</label>
                <select
                  value={editModal.form.role || 'student'}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, role: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="librarian">Librarian</option>
                  <option value="canteen_owner">Canteen Owner</option>
                  <option value="club_admin">Club Admin</option>
                  <option value="club_sub_admin">Club Sub-Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
            </div>

            {editModal.form.role === 'canteen_owner' && (
              <div className="text-sm">
                <label className="text-xs font-semibold text-orange-300 block mb-1">Canteen Outlet</label>
                <select
                  value={editModal.form.canteenId || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, canteenId: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-orange-500/40 rounded-xl text-white"
                >
                  <option value="">Select Canteen Outlet...</option>
                  {canteens.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={editModal.form.email || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, email: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Roll / Staff ID</label>
                <input
                  type="text"
                  value={editModal.form.enrollmentNo || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, enrollmentNo: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white font-mono uppercase"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Department / Branch</label>
                <input
                  type="text"
                  value={editModal.form.branch || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, branch: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Phone</label>
                <input
                  type="text"
                  value={editModal.form.phone || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, phone: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Year / Designation</label>
                <input
                  type="text"
                  value={editModal.form.year || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, year: e.target.value } })}
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Reset Password (Optional)</label>
                <input
                  type="password"
                  minLength={6}
                  value={editModal.form.password || ''}
                  onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, password: e.target.value } })}
                  placeholder="Leave blank to keep unchanged"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white"
                />
              </div>
            </div>

            <div className="text-sm">
              <label className="text-xs font-semibold text-slate-300 block mb-1">Bio</label>
              <textarea
                rows={2}
                value={editModal.form.bio || ''}
                onChange={(e) => setEditModal({ ...editModal, form: { ...editModal.form, bio: e.target.value } })}
                className="w-full px-3.5 py-2 bg-slate-950 border border-slate-800 rounded-xl text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditModal({ isOpen: false, user: null, form: {} })}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 text-xs font-semibold text-white rounded-xl cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PageTransition>
  );
}
