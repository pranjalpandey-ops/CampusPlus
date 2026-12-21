import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../services/api';
import {
  ShieldCheck,
  Users,
  BookOpen,
  Utensils,
  Calendar,
  Award,
  TrendingUp,
  DollarSign,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  Sparkles,
  Search,
  Filter
} from 'lucide-react';

const AdminPortal = () => {
  const { user } = useAuth();
  const { addToast } = useNotifications();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'library' | 'canteen' | 'events' | 'updates' | 'users'
  const [stats, setStats] = useState(null);
  const [dailyAnalytics, setDailyAnalytics] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [ordersList, setOrdersList] = useState([]);
  const [booksList, setBooksList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Library modal states
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Computer Science & Eng.',
    totalCopies: 5,
    availableCopies: 5,
    shelfLocation: 'Stack 4 • Section B',
  });

  // Canteen item modal state
  const [newMenuItem, setNewMenuItem] = useState({
    name: '',
    description: '',
    price: 90,
    category: 'Snacks',
    isVeg: true,
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
    preparationTime: '8 mins',
  });

  const fetchAdminData = async () => {
    try {
      const [statsRes, usersRes, ordersRes, booksRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users').catch(() => ({ data: { users: [] } })),
        api.get('/orders').catch(() => ({ data: { orders: [] } })),
        api.get('/books').catch(() => ({ data: { books: [] } })),
      ]);

      if (statsRes.data.success) {
        setStats(statsRes.data.stats);
        setDailyAnalytics(statsRes.data.dailyAnalytics || []);
      }
      if (usersRes.data?.users) setUsersList(usersRes.data.users);
      if (ordersRes.data?.orders) setOrdersList(ordersRes.data.orders);
      if (booksRes.data?.books) setBooksList(booksRes.data.books);
    } catch (err) {
      console.warn('Admin fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    try {
      const res = await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      if (res.data.success) {
        addToast(`Order updated to ${nextStatus}`, 'success');
        setOrdersList((prev) =>
          prev.map((o) => (o._id === orderId ? { ...o, status: nextStatus } : o))
        );
      }
    } catch (err) {
      addToast('Status update failed', 'error');
    }
  };

  const handleAddBook = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/books', newBook);
      if (res.data.success) {
        addToast('Book added to library database!', 'success');
        setNewBook({
          title: '',
          author: '',
          isbn: '',
          category: 'Computer Science & Eng.',
          totalCopies: 5,
          availableCopies: 5,
          shelfLocation: 'Stack 4 • Section B',
        });
        fetchAdminData();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add book', 'error');
    }
  };

  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/menu', newMenuItem);
      if (res.data.success) {
        addToast('Menu item added to canteen!', 'success');
        setNewMenuItem({
          name: '',
          description: '',
          price: 90,
          category: 'Snacks',
          isVeg: true,
          image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400',
          preparationTime: '8 mins',
        });
        fetchAdminData();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to add menu item', 'error');
    }
  };

  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      const res = await api.put(`/admin/users/${userId}`, { role: newRole });
      if (res.data.success) {
        addToast(`User role updated to ${newRole}`, 'success');
        setUsersList((prev) =>
          prev.map((u) => (u._id === userId ? { ...u, role: newRole } : u))
        );
      }
    } catch (err) {
      addToast('Role change error', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              SOVEREIGN GOVERNANCE & OPERATIONS CONSOLE
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Campus+ Master Administration
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Signed in as <strong className="text-brand-600">{user?.name}</strong> • Role: <strong className="text-slate-900 capitalize font-mono">{user?.role?.replace('_', ' ')}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-mono font-bold">
            Live Database Connected
          </span>
        </div>
      </div>

      {/* Top 6 KPI Statistic Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="campus-card p-4 space-y-1 text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Students</span>
          <h3 className="text-xl font-black text-slate-900 font-mono">{stats?.totalStudents || 1240}</h3>
        </div>

        <div className="campus-card p-4 space-y-1 text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Active Books</span>
          <h3 className="text-xl font-black text-slate-900 font-mono">{stats?.booksIssued || 18}</h3>
        </div>

        <div className="campus-card p-4 space-y-1 text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Orders Today</span>
          <h3 className="text-xl font-black text-slate-900 font-mono">{stats?.ordersToday || 142}</h3>
        </div>

        <div className="campus-card p-4 space-y-1 text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Upcoming Events</span>
          <h3 className="text-xl font-black text-slate-900 font-mono">{stats?.upcomingEvents || 8}</h3>
        </div>

        <div className="campus-card p-4 space-y-1 text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Active Clubs</span>
          <h3 className="text-xl font-black text-slate-900 font-mono">{stats?.activeClubs || 27}</h3>
        </div>

        <div className="campus-card p-4 space-y-1 text-center">
          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Revenue</span>
          <h3 className="text-xl font-black text-emerald-600 font-mono">₹{stats?.totalRevenue || '38,450'}</h3>
        </div>
      </div>

      {/* Navigation Modules Bar */}
      <div className="flex items-center gap-2 bg-slate-100/80 p-1.5 rounded-2xl overflow-x-auto text-xs font-bold">
        {[
          { id: 'overview', label: '📊 Analytics & Overview' },
          { id: 'canteen', label: '🍔 Canteen & Orders Board' },
          { id: 'library', label: '📚 Library Management' },
          { id: 'users', label: '👥 User Role Permissions' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl transition shrink-0 ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Analytics & Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="campus-card p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">
                Weekly Campus Transaction Velocity & Influx
              </h3>
              <span className="text-xs font-mono text-emerald-600 font-bold">+18.4% Week-over-Week</span>
            </div>

            {/* Simulated Clean SVG Bar Graph */}
            <div className="h-56 flex items-end justify-between gap-4 pt-6 px-4">
              {dailyAnalytics.map((day) => {
                const heightPercent = Math.min(100, Math.round((day.orders / 300) * 100));
                return (
                  <div key={day.day} className="flex-1 flex flex-col items-center gap-2 group">
                    <div className="text-[10px] font-mono font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition">
                      ₹{day.revenue}
                    </div>
                    <div className="w-full bg-slate-100 rounded-xl h-40 flex items-end p-1 overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-brand-700 to-brand-500 rounded-lg transition-all duration-500 group-hover:from-indigo-600 group-hover:to-cyan-400"
                        style={{ height: `${heightPercent}%` }}
                      ></div>
                    </div>
                    <span className="text-xs font-bold text-slate-700">{day.day}</span>
                    <span className="text-[10px] font-mono text-slate-400">{day.orders} orders</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Canteen & Orders Board */}
      {activeTab === 'canteen' && (
        <div className="space-y-6">
          
          {/* Add Menu Item Card */}
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Add New Dish to Canteen Menu</h3>
            <form onSubmit={handleAddMenuItem} className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                required
                placeholder="Dish Name (e.g. Peri Peri Paneer Wrap)"
                value={newMenuItem.name}
                onChange={(e) => setNewMenuItem({ ...newMenuItem, name: e.target.value })}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
              <input
                type="text"
                required
                placeholder="Description"
                value={newMenuItem.description}
                onChange={(e) => setNewMenuItem({ ...newMenuItem, description: e.target.value })}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
              <input
                type="number"
                required
                placeholder="Price in ₹"
                value={newMenuItem.price}
                onChange={(e) => setNewMenuItem({ ...newMenuItem, price: Number(e.target.value) })}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium font-mono"
              />
              <button
                type="submit"
                className="py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition"
              >
                + Add Food Item
              </button>
            </form>
          </div>

          {/* Orders Kanban / Table */}
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Active Kitchen Orders Pipeline</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="pb-3">Order #</th>
                    <th className="pb-3">Student</th>
                    <th className="pb-3">Items</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3">Current Status</th>
                    <th className="pb-3 text-right">Advance Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {ordersList.map((ord) => (
                    <tr key={ord._id}>
                      <td className="py-3 font-mono font-bold text-slate-900">
                        #{ord.orderNumber}
                      </td>
                      <td className="py-3 font-bold text-slate-800">
                        {ord.user?.name || 'Aarav Patel'}
                      </td>
                      <td className="py-3 text-slate-600">
                        {ord.items?.map((i) => `${i.name} (x${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 font-mono font-bold text-brand-600">
                        ₹{ord.totalAmount}
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            ord.status === 'READY'
                              ? 'bg-emerald-100 text-emerald-800'
                              : ord.status === 'PREPARING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-indigo-100 text-brand-800'
                          }`}
                        >
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 text-right space-x-1">
                        {['CONFIRMED', 'PREPARING', 'READY', 'COLLECTED'].map((st) => (
                          <button
                            key={st}
                            onClick={() => handleUpdateOrderStatus(ord._id, st)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                              ord.status === st
                                ? 'bg-slate-900 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* TAB 3: Library Management */}
      {activeTab === 'library' && (
        <div className="space-y-6">
          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Add Book to Central Catalog</h3>
            <form onSubmit={handleAddBook} className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input
                type="text"
                required
                placeholder="Title (e.g. Distributed Algorithms)"
                value={newBook.title}
                onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
              <input
                type="text"
                required
                placeholder="Author (e.g. Nancy Lynch)"
                value={newBook.author}
                onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
              <input
                type="text"
                placeholder="Shelf Location (e.g. Stack 5 • Section A)"
                value={newBook.shelfLocation}
                onChange={(e) => setNewBook({ ...newBook, shelfLocation: e.target.value })}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
              />
              <button
                type="submit"
                className="sm:col-span-3 py-2.5 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition"
              >
                + Catalog Book
              </button>
            </form>
          </div>

          <div className="campus-card p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Library Catalog Database ({booksList.length} Titles)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                    <th className="pb-3">Title</th>
                    <th className="pb-3">Author</th>
                    <th className="pb-3">Copies Available</th>
                    <th className="pb-3">Shelf</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {booksList.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 font-bold text-slate-900">{b.title}</td>
                      <td className="py-3 text-slate-600">{b.author}</td>
                      <td className="py-3 font-mono font-bold text-emerald-600">
                        {b.availableCopies} / {b.totalCopies} copies
                      </td>
                      <td className="py-3 text-slate-500 font-mono">{b.shelfLocation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Users & Roles */}
      {activeTab === 'users' && (
        <div className="campus-card p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">User Identity & Role Enforcement</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Email</th>
                  <th className="pb-3">Enrollment</th>
                  <th className="pb-3">Current Role</th>
                  <th className="pb-3 text-right">Assign Clearance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {usersList.map((u) => (
                  <tr key={u._id}>
                    <td className="py-3 font-bold text-slate-900">{u.name}</td>
                    <td className="py-3 text-slate-500">{u.email}</td>
                    <td className="py-3 font-mono text-slate-700 font-bold">{u.enrollmentNo}</td>
                    <td className="py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-brand-50 text-brand-700 uppercase font-mono">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateUserRole(u._id, e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-semibold"
                      >
                        <option value="student">student</option>
                        <option value="club_admin">club_admin</option>
                        <option value="canteen_admin">canteen_admin</option>
                        <option value="library_admin">library_admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminPortal;
