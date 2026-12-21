import React, { useState, useEffect, useCallback } from 'react';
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
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Library,
  BookOpen,
  BookCheck,
  AlertTriangle,
  FileText,
  BookUp,
  RotateCcw,
  Plus,
  ShieldAlert,
  Calendar,
  Clock,
  ArrowUpRight,
  BarChart3,
  IndianRupee,
  PieChart as PieChartIcon,
  RefreshCw,
} from 'lucide-react';

// Consistent blue, cyan & teal palette
const CHART_PALETTE = ['#0284C7', '#0EA5E9', '#06B6D4', '#14B8A6', '#0D9488', '#38BDF8', '#2563EB'];

const LibrarianDashboard = () => {
  const { socket } = useSocket();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [fineFilter, setFineFilter] = useState('monthly'); // 'monthly' | 'yearly'

  const [data, setData] = useState({
    stats: {
      totalBooksInCatalog: 0,
      totalCopiesCount: 0,
      totalAvailableCopies: 0,
      totalIssued: 0,
      overdueCount: 0,
      activeBorrowersCount: 0,
      totalJournals: 0,
      availableJournals: 0,
      collectedFines: 0,
      pendingFines: 0,
    },
    subjectWiseIssues: [],
    fineAnalytics: { monthly: [], yearly: [], totalCollected: 0 },
    categoryDistribution: [],
    recentTransactions: [],
    activeLoans: [],
    librarySettings: {
      isOpen: true,
      openTime: '08:00 AM',
      closeTime: '10:00 PM',
      weekendTimings: '09:00 AM - 06:00 PM',
    },
  });

  const fetchDashboard = useCallback(async () => {
    try {
      setErrorMsg('');
      const res = await api.get('/library/admin/records');
      if (res.data?.success) {
        setData({
          stats: res.data.stats || {},
          subjectWiseIssues: res.data.subjectWiseIssues || [],
          fineAnalytics: res.data.fineAnalytics || { monthly: [], yearly: [], totalCollected: 0 },
          categoryDistribution: res.data.categoryDistribution || [],
          recentTransactions: res.data.recentTransactions || [],
          activeLoans: res.data.activeLoans || [],
          librarySettings: res.data.librarySettings || {
            isOpen: true,
            openTime: '08:00 AM',
            closeTime: '10:00 PM',
          },
        });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load live library records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => fetchDashboard();
    socket.on('library:updated', refresh);
    return () => socket.off('library:updated', refresh);
  }, [socket, fetchDashboard]);

  const {
    stats,
    subjectWiseIssues,
    fineAnalytics,
    categoryDistribution,
    recentTransactions,
    activeLoans,
    librarySettings,
  } = data;

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const availabilityPct =
    stats.totalCopiesCount > 0
      ? Math.round((stats.totalAvailableCopies / stats.totalCopiesCount) * 100)
      : 0;

  // 5 Real KPI Cards
  const kpiCards = [
    {
      label: 'Total Books',
      value: stats.totalCopiesCount ?? 0,
      sub: `${stats.totalBooksInCatalog ?? 0} unique titles`,
      icon: Library,
      tone: 'text-sky-600 dark:text-cyan-400 bg-sky-50 dark:bg-cyan-500/10 border-sky-200/70 dark:border-cyan-500/20',
      to: '/librarian/inventory',
    },
    {
      label: 'Available Books',
      value: stats.totalAvailableCopies ?? 0,
      sub: `${availabilityPct}% on shelves`,
      icon: BookCheck,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200/70 dark:border-emerald-500/20',
      to: '/librarian/sections',
    },
    {
      label: 'Issued Books',
      value: stats.totalIssued ?? 0,
      sub: `${stats.activeBorrowersCount ?? 0} active borrowers`,
      icon: BookOpen,
      tone: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10 border-blue-200/70 dark:border-blue-500/20',
      to: '/librarian/issued',
    },
    {
      label: 'Overdue Books',
      value: stats.overdueCount ?? 0,
      sub: stats.pendingFines > 0 ? `₹${stats.pendingFines} pending fines` : 'All fines settled',
      icon: AlertTriangle,
      tone:
        (stats.overdueCount || 0) > 0
          ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-200/70 dark:border-rose-500/20'
          : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
      valueClass: (stats.overdueCount || 0) > 0 ? 'text-rose-600 dark:text-rose-400' : '',
      to: '/librarian/overdue',
    },
    {
      label: 'Total Journals',
      value: stats.totalJournals ?? 0,
      sub: `${stats.availableJournals ?? 0} available for issue`,
      icon: FileText,
      tone: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border-amber-200/70 dark:border-amber-500/20',
      to: '/librarian/journals',
    },
  ];

  // Fine collection series & category totals from MongoDB
  const fineSeries = fineAnalytics?.[fineFilter] || [];
  const totalCatBooks = categoryDistribution.reduce((sum, c) => sum + (c.count || 0), 0);
  const categoryData = categoryDistribution.map((c, idx) => ({
    ...c,
    color: CHART_PALETTE[idx % CHART_PALETTE.length],
    pct: c.percentage ?? (totalCatBooks > 0 ? Number(((c.count / totalCatBooks) * 100).toFixed(1)) : 0),
  }));

  // Sort Upcoming Due Dates (soonest / overdue first)
  const upcomingDueList = [...activeLoans]
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 6);

  return (
    <PageTransition className="max-w-[1440px] w-full mx-auto space-y-6">
      {/* Error Banner */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-medium flex items-center justify-between gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={fetchDashboard}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-500/30 font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 4. DASHBOARD HERO */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <div className="space-y-3 flex-1 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Library Overview
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>{todayFormatted}</span>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  librarySettings.isOpen !== false
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    librarySettings.isOpen !== false ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                />
                {librarySettings.isOpen !== false ? 'Open' : 'Closed'}
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {librarySettings.openTime || '08:00 AM'} – {librarySettings.closeTime || '10:00 PM'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={fetchDashboard}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition cursor-pointer"
            title="Refresh Live Metrics"
            aria-label="Refresh Live Metrics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-sky-600' : ''}`} />
          </button>

          <Link
            to="/librarian/issue-return?mode=ISSUE"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-white text-xs sm:text-sm font-semibold shadow-xs transition"
          >
            <BookUp className="w-4 h-4" />
            <span>Issue Book</span>
          </Link>
        </div>
      </section>

      {/* 5. FIVE REAL-TIME STATISTICS CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-[96px] rounded-xl bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 p-4 animate-pulse space-y-3"
              >
                <div className="h-3 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-7 w-16 bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            ))
          : kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="librarian-kpi-card group bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-cyan-500/40 rounded-xl p-4 shadow-2xs transition-[border-color,box-shadow] flex flex-col justify-between min-h-[96px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>
                    <div className={`w-7 h-7 rounded-lg border flex items-center justify-center ${card.tone}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div
                      className={`text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white ${
                        card.valueClass || ''
                      }`}
                    >
                      {card.value}
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-sky-600 dark:text-cyan-400 transition shrink-0" />
                  </div>
                </Link>
              );
            })}
      </section>

      {/* 6. ANALYTICS SECTION — STRICTLY 3 RECHARTS VISUALIZATIONS */}
      <section className="space-y-4">
        {/* Top Row: Subject-wise Book Issue Analytics (Larger) + Total Fine Collected (Beside it) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Chart 1: Subject-wise Book Issue Analytics (7 cols) */}
          <div className="lg:col-span-7 bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-sky-600 dark:text-cyan-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Subject-wise Book Issue Analytics
                </h2>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
                {subjectWiseIssues.reduce((s, item) => s + (item.issuedCount || 0), 0)} total issues
              </span>
            </div>

            {loading ? (
              <div className="h-60 rounded-lg bg-slate-100 dark:bg-slate-900 animate-pulse" />
            ) : subjectWiseIssues.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                No subject-wise book transactions recorded yet.
              </div>
            ) : (
              <div className="w-full h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectWiseIssues} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                    <XAxis
                      dataKey="subject"
                      tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(14, 165, 233, 0.08)' }}
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                      formatter={(value) => [`${value} issued`, 'Total Issues']}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                    <Bar
                      dataKey="issuedCount"
                      name="Books Issued"
                      fill="#0284C7"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Chart 2: Total Fine Collected (5 cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Total Fine Collected
                </h2>
              </div>

              <div className="inline-flex p-0.5 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
                {[
                  { key: 'monthly', label: 'Monthly' },
                  { key: 'yearly', label: 'Yearly' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFineFilter(tab.key)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      fineFilter === tab.key
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="h-60 rounded-lg bg-slate-100 dark:bg-slate-900 animate-pulse" />
            ) : fineSeries.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                No collected fines recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs px-1">
                  <span className="text-slate-500 dark:text-slate-400">Successfully Collected:</span>
                  <span className="font-mono font-bold text-teal-600 dark:text-teal-400">
                    ₹{(fineAnalytics.totalCollected ?? stats.collectedFines ?? 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="w-full h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={fineSeries} margin={{ top: 8, right: 8, left: -12, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#64748b', fontSize: 11 }}
                        tickFormatter={(v) => `₹${v}`}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgba(20, 184, 166, 0.08)' }}
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: '#1E293B',
                          borderRadius: '10px',
                          fontSize: '12px',
                          color: '#F8FAFC',
                        }}
                        labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ''}
                        formatter={(value) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Fine Collected']}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
                      <Bar
                        dataKey="collected"
                        name="Collected Fines (INR)"
                        fill="#0D9488"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={36}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Balanced Card: Chart 3 — Book Category Distribution (Donut Chart) */}
        <div className="bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <PieChartIcon className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Book Category Distribution
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 self-start">
              {totalCatBooks} total copies across {categoryData.length} categories
            </span>
          </div>

          {loading ? (
            <div className="h-52 rounded-lg bg-slate-100 dark:bg-slate-900 animate-pulse" />
          ) : categoryData.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
              No categorized books in inventory yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-5 relative h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="count"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.category} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                      formatter={(value, name, props) => [
                        `${value} copies (${props?.payload?.pct ?? 0}%)`,
                        name,
                      ]}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {totalCatBooks}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Copies
                  </span>
                </div>
              </div>

              <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categoryData.map((cat) => (
                  <div
                    key={cat.category}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3 h-3 rounded-xs shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {cat.category}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {cat.titles} {cat.titles === 1 ? 'title' : 'titles'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">{cat.count} books</p>
                      <p className="text-[11px] font-semibold text-sky-600 dark:text-cyan-400">{cat.pct}%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 7. QUICK ACTIONS (4 COMPACT ACTION CARDS) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            title: 'Issue Book',
            desc: 'Assign book via Roll No or QR scan',
            to: '/librarian/issue-return?mode=ISSUE',
            icon: BookUp,
            accent: 'text-sky-600 dark:text-cyan-400 bg-sky-50 dark:bg-cyan-500/10',
          },
          {
            title: 'Return Book',
            desc: 'Check-in loan & settle overdue fine',
            to: '/librarian/issue-return?mode=RETURN',
            icon: RotateCcw,
            accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10',
          },
          {
            title: 'Add New Book',
            desc: 'Register ISBN, rack & shelf copies',
            to: '/librarian/inventory?action=add',
            icon: Plus,
            accent: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10',
          },
          {
            title: 'Manage Overdue Records',
            desc: 'Send alerts & mark fines paid',
            to: '/librarian/overdue',
            icon: ShieldAlert,
            accent: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10',
          },
        ].map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.title}
              to={act.to}
              className="librarian-kpi-card group bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-cyan-500/40 rounded-xl p-3.5 shadow-2xs transition-[border-color,box-shadow] flex items-center gap-3"
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${act.accent}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-cyan-400 leading-snug">
                  {act.title}
                </h3>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-300 dark:text-slate-600 group-hover:text-sky-600 dark:group-hover:text-cyan-400 transition shrink-0" />
            </Link>
          );
        })}
      </section>

      {/* 8. LOWER DASHBOARD SECTION (2 COLUMNS) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Recent Transactions Table (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Transactions</h2>
            <Link
              to="/librarian/records"
              className="text-xs font-semibold text-sky-600 dark:text-cyan-400 hover:underline shrink-0"
            >
              View ledger →
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/80 text-slate-500 dark:text-slate-400 uppercase text-[10px] font-semibold tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Book</th>
                  <th className="px-4 py-2.5">Transaction Type</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan="5" className="px-4 py-3">
                        <div className="h-4 bg-slate-100 dark:bg-slate-800/70 rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : recentTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-10 text-center text-slate-500 dark:text-slate-400">
                      No circulation transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentTransactions.slice(0, 7).map((tx) => (
                    <tr key={tx._id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition">
                      <td className="px-4 py-2.5">
                        <div className="font-semibold text-slate-900 dark:text-white truncate max-w-[140px]">
                          {tx.user?.name || 'Student'}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {tx.user?.enrollmentNo || '—'}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[180px]">
                          {tx.book?.title || 'Catalog Book'}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-slate-600 dark:text-slate-300">
                          {tx.transactionType}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {tx.date ? new Date(tx.date).toLocaleDateString('en-GB') : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                            tx.status === 'Returned'
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                              : tx.status === 'Overdue'
                              ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                              : 'bg-sky-50 dark:bg-cyan-500/10 text-sky-700 dark:text-cyan-400 border-sky-200 dark:border-cyan-500/25'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Upcoming Due Dates (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D1526] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xs overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Upcoming Due Dates</h2>
            <Link
              to="/librarian/overdue"
              className="text-xs font-semibold text-sky-600 dark:text-cyan-400 hover:underline shrink-0"
            >
              Overdue desk →
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 flex-1">
            {loading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-11 bg-slate-100 dark:bg-slate-800/70 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : upcomingDueList.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
                All books are currently returned. No active due dates.
              </div>
            ) : (
              upcomingDueList.map((loan) => {
                const daysLeft = loan.daysRemaining ?? loan.remainingDays ?? 0;
                const isOverdue = daysLeft < 0 || loan.isOverdue;
                const isDueSoon = !isOverdue && daysLeft <= 3;

                return (
                  <div
                    key={loan._id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {loan.book?.title || 'Library Book'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {loan.user?.name || 'Student'} • Due{' '}
                        <span className="font-mono">
                          {new Date(loan.dueDate).toLocaleDateString('en-GB')}
                        </span>
                      </p>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                        isOverdue
                          ? 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/25'
                          : isDueSoon
                          ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/25'
                          : 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/25'
                      }`}
                    >
                      {isOverdue
                        ? `Overdue (${Math.abs(daysLeft)}d)`
                        : daysLeft === 0
                        ? 'Due Today'
                        : `${daysLeft}d left`}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
};

export default LibrarianDashboard;
