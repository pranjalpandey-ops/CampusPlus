import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import PageTransition from '../../components/PageTransition';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  ShieldAlert,
  Users,
  Award,
  Radio,
  Activity,
  ArrowRight,
  DollarSign,
  Calendar,
  FileCheck,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';

const ADMIN_COLORS = ['#F43F5E', '#3B82F6', '#F59E0B', '#8B5CF6', '#10B981'];

const SuperAdminDashboard = () => {
  const { socket } = useSocket();
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalStudents: 0,
    totalTeachers: 0,
    totalBooks: 0,
    issuedBooks: 0,
    totalOrders: 0,
    activeClubs: 0,
    activeEvents: 0,
    pendingProposals: 0,
    totalRevenue: 0,
  });
  const [dailyAnalytics, setDailyAnalytics] = useState([]);
  const [health, setHealth] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const [statsRes, healthRes, logsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/health').catch(() => null),
        api.get('/admin/audit-logs?limit=5').catch(() => null),
      ]);
      if (statsRes.data.success) {
        if (statsRes.data.stats) setStats(statsRes.data.stats);
        setDailyAnalytics(statsRes.data.dailyAnalytics || []);
      }
      if (healthRes?.data) setHealth(healthRes.data);
      if (logsRes?.data?.logs) setRecentLogs(logsRes.data.logs.slice(0, 5));
    } catch (err) {
      console.warn('Admin stats notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchStats();
    socket.on('proposal:updated', refresh);
    socket.on('audit:new', refresh);
    socket.on('canteen:order', refresh);
    socket.on('library:updated', refresh);
    return () => {
      socket.off('proposal:updated', refresh);
      socket.off('audit:new', refresh);
      socket.off('canteen:order', refresh);
      socket.off('library:updated', refresh);
    };
  }, [socket, fetchStats]);

  const trendChartData = useMemo(
    () =>
      (dailyAnalytics || []).map((d, idx) => ({
        label: d.day || (d.date ? String(d.date).slice(5) : `D${idx + 1}`),
        orders: d.orders || 0,
        revenue: d.revenue || 0,
      })),
    [dailyAnalytics]
  );

  const ecosystemMixData = useMemo(
    () =>
      [
        { name: 'Students', value: stats.totalStudents || 0 },
        { name: 'Teachers', value: stats.totalTeachers || 0 },
        { name: 'Books', value: stats.totalBooks || 0 },
        { name: 'Active Clubs', value: stats.activeClubs || 0 },
        { name: 'Events', value: stats.activeEvents || 0 },
      ].filter((d) => d.value > 0),
    [stats]
  );

  return (
    <PageTransition className="space-y-6 max-w-[1600px] w-full mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1226] via-[#131C3A] to-[#0D1528] border border-blue-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="space-y-2.5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 border border-blue-400/35 text-cyan-300 text-xs font-bold uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            Campus Administration · {loading ? 'Refreshing...' : 'Live Overview'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Campus Admin Dashboard
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
            Manage teachers, librarians, canteen owners, club event proposals, the campus calendar, and recent activity.
          </p>
        </div>
      </div>

      {/* Live Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Students / Teachers</span>
            <h3 className="text-xl font-black text-white mt-0.5">
              {stats.totalStudents} / {stats.totalTeachers}
            </h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4.5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Pending Proposals</span>
            <h3 className="text-2xl font-black text-purple-400 mt-0.5">{stats.pendingProposals}</h3>
          </div>
        </div>
      </div>

      {/* Real-Time Recharts Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="w-5 h-5 text-rose-400" />
              <div>
                <h3 className="text-base font-bold text-white">7-Day Canteen Orders & Aggregate Revenue</h3>
                <p className="text-xs text-slate-400">Aggregated from live MongoDB ledger</p>
              </div>
            </div>
          </div>
          <div className="h-64 w-full notranslate">
            {trendChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No order trend entries recorded in the last 7 days.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12, fill: '#10B981' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-hairline)',
                      borderRadius: '12px',
                      color: 'var(--heading)',
                    }}
                  />
                  <Bar yAxisId="left" dataKey="orders" name="Orders" fill="#F43F5E" radius={[6, 6, 0, 0]} />
                  <Bar yAxisId="right" dataKey="revenue" name="Revenue (₹)" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <PieChartIcon className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-base font-bold text-white">Campus Overview Mix</h3>
              <p className="text-xs text-slate-400">Students, faculty, books, clubs, and events across campus</p>
            </div>
          </div>
          <div className="h-56 w-full notranslate">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ecosystemMixData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {ecosystemMixData.map((_, idx) => (
                    <Cell key={idx} fill={ADMIN_COLORS[idx % ADMIN_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    border: '1px solid var(--border-hairline)',
                    borderRadius: '12px',
                    color: 'var(--heading)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-400">
            {ecosystemMixData.map((entry, idx) => (
              <span key={entry.name} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ADMIN_COLORS[idx % ADMIN_COLORS.length] }}
                />
                <span>{entry.name}: <strong className="text-white">{entry.value}</strong></span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* System Service Health & Recent Admin Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Activity className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Service Health Monitor</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-500/15 text-emerald-400 uppercase">
              {health?.status || 'Checking'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              { name: 'MongoDB', status: health?.services?.mongodb?.status || '—' },
              { name: 'Cache / Redis', status: health?.services?.redis?.mode || health?.services?.redis?.status || '—' },
              { name: 'Storage', status: health?.services?.storage?.provider || 'local' },
              { name: 'Realtime', status: health?.realtime || 'socket.io' },
            ].map((svc) => (
              <div key={svc.name} className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-1">
                <p className="text-[11px] text-slate-400 font-semibold">{svc.name}</p>
                <p className="text-[11px] font-mono font-bold text-white break-words">{svc.status}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-purple-400" />
              <h3 className="text-base font-bold text-white">Recent Administrative Activity</h3>
            </div>
            <Link to="/super-admin/audit-logs" className="text-xs font-bold text-purple-400 hover:underline">
              View All Logs →
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No recent audit activity logged.</p>
          ) : (
            <div className="space-y-2.5">
              {recentLogs.map((log) => (
                <div
                  key={log._id}
                  className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">{log.summary}</p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">
                      {log.actorName || 'System'} · {log.module || log.action}
                    </p>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 shrink-0">
                    {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Governance Modules Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/super-admin/clubs"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-purple-400 transition-colors">
            Club Event Proposals ({stats.pendingProposals} Pending)
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Review club proposals, approve official college events, and oversee {stats.activeClubs} clubs.
          </p>
        </Link>

        <Link
          to="/super-admin/updates"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-rose-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
              <Radio className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-rose-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-rose-400 transition-colors">
            Official Updates & Push Broadcasts
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Publish targeted campus-wide circulars with 60-day TTL and real-time push alerts.
          </p>
        </Link>

        <Link
          to="/super-admin/calendar"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-cyan-400 transition-colors">
            Academic Calendar & Holidays
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Configure exam windows, college holidays, and official events synced across roles.
          </p>
        </Link>
      </div>
    </PageTransition>
  );
};

export default SuperAdminDashboard;
