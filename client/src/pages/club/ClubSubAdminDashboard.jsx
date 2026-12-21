import React, { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import PageTransition from '../../components/PageTransition';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  Shield,
  Users,
  Radio,
  Sliders,
  CheckCircle2,
  Lock,
  ArrowRight,
  Info,
  BarChart3,
} from 'lucide-react';

const SUBADMIN_COLORS = ['#A855F7', '#EC4899', '#38BDF8', '#10B981'];

const ClubSubAdminDashboard = () => {
  const { user } = useAuth();
  const perms = user?.subAdminPermissions || {
    canManageMembers: true,
    canManageUpdates: true,
    canManageClubInfo: false,
    canViewReports: true,
  };
  const [clubMetrics, setClubMetrics] = useState({ members: 0, core: 0, events: 0, updates: 0 });

  useEffect(() => {
    let active = true;
    const loadMetrics = async () => {
      try {
        const res = await api.get('/clubs');
        const list = res.data?.clubs || [];
        const myClub = list.find((c) => c._id === user?.clubId) || list[0];
        if (!myClub || !active) return;
        const det = await api.get(`/clubs/${myClub._id}`);
        if (!active || !det.data?.success) return;
        setClubMetrics({
          members: det.data.members?.length || myClub.membersCount || 0,
          core: det.data.coreMembers?.length || myClub.subAdmins?.length || 0,
          events: det.data.events?.length || myClub.eventsCount || 0,
          updates: det.data.updates?.length || 0,
        });
      } catch {
        // Silent fallback
      }
    };
    loadMetrics();
    return () => {
      active = false;
    };
  }, [user?.clubId]);

  const chartData = useMemo(
    () => [
      { metric: 'Total Members', count: clubMetrics.members },
      { metric: 'Core Officers', count: clubMetrics.core },
      { metric: 'Club Events', count: clubMetrics.events },
      { metric: 'Bulletins', count: clubMetrics.updates },
    ],
    [clubMetrics]
  );

  return (
    <PageTransition className="space-y-6 max-w-[1600px] w-full mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1226] via-violet-950/70 to-[#121735] border border-violet-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="space-y-2.5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/20 border border-violet-400/35 text-violet-300 text-xs font-bold uppercase tracking-wider">
            <Shield className="w-4 h-4" />
            Club Coordinator
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Club Sub-Admin Dashboard
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
            Helping manage <strong className="text-violet-300">{user?.clubName || 'IGNITE Technical Club'}</strong> with permissions assigned by your Club Lead.
          </p>
        </div>
      </div>

      {/* Permissions Breakdown Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Sliders className="w-4 h-4 text-purple-400" />
          Your Club Permissions
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">canManageMembers</span>
              <span className={`text-xs font-black ${perms.canManageMembers ? 'text-emerald-400' : 'text-rose-400'}`}>
                {perms.canManageMembers ? 'GRANTED ✓' : 'LOCKED ✕'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Roster coordination & member review</p>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">canManageUpdates</span>
              <span className={`text-xs font-black ${perms.canManageUpdates ? 'text-emerald-400' : 'text-rose-400'}`}>
                {perms.canManageUpdates ? 'GRANTED ✓' : 'LOCKED ✕'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Dispatch notices to club cohort</p>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">canManageClubInfo</span>
              <span className={`text-xs font-black ${perms.canManageClubInfo ? 'text-emerald-400' : 'text-rose-400'}`}>
                {perms.canManageClubInfo ? 'GRANTED ✓' : 'LOCKED ✕'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Edit room & schedule metadata</p>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-2xl border border-slate-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">canViewReports</span>
              <span className={`text-xs font-black ${perms.canViewReports ? 'text-emerald-400' : 'text-rose-400'}`}>
                {perms.canViewReports ? 'GRANTED ✓' : 'LOCKED ✕'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Review event attendance dockets</p>
          </div>
        </div>
      </div>

      {/* Club Activity Bar Chart */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 className="w-5 h-5 text-purple-400" />
          <div>
            <h3 className="text-base font-bold text-white">Delegated Club Activity Snapshot</h3>
            <p className="text-xs text-slate-400">Live roster, leadership, events, and active announcements</p>
          </div>
        </div>
        <div className="h-60 w-full notranslate">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#94A3B8' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: '12px',
                  color: 'var(--heading)',
                }}
              />
              <Bar dataKey="count" name="Count" radius={[8, 8, 0, 0]}>
                {chartData.map((_, idx) => (
                  <Cell key={idx} fill={SUBADMIN_COLORS[idx % SUBADMIN_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Action Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Link
          to="/club-sub-admin/members"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-purple-400 transition-colors">
            Review Club Members Roster
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Inspect enrolled students and attendance status for your organization.
          </p>
        </Link>

        <Link
          to="/club-sub-admin/updates"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Radio className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors">
            Dispatch Member Circulars
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Broadcast authorized project deadlines and weekly agenda updates.
          </p>
        </Link>
      </div>
    </PageTransition>
  );
};

export default ClubSubAdminDashboard;
