import React, { useState, useEffect, useMemo } from 'react';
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
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Users,
  Shield,
  Radio,
  Calendar,
  Settings,
  ArrowRight,
  Info,
  CheckCircle2,
  Lock,
  Sparkles,
  BarChart3,
  PieChart as PieChartIcon,
} from 'lucide-react';

const CLUB_COLORS = ['#8B5CF6', '#EC4899', '#38BDF8', '#10B981', '#F59E0B'];

const ClubDashboard = () => {
  const { user } = useAuth();
  const clubId = user?.clubId;

  const [club, setClub] = useState(null);
  const [members, setMembers] = useState([]);
  const [eventsList, setEventsList] = useState([]);
  const [updatesList, setUpdatesList] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchClubData = async () => {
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
            setEventsList(detailRes.data.events || []);
            setUpdatesList(detailRes.data.updates || []);
          }
        }
      }
    } catch (err) {
      console.warn('Club dashboard fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClubData();
  }, [clubId]);

  const deptChartData = useMemo(() => {
    if (members.length > 0) {
      const grouped = {};
      members.forEach((m) => {
        const dept = m.department || m.user?.branch || 'General';
        grouped[dept] = (grouped[dept] || 0) + 1;
      });
      return Object.entries(grouped).map(([label, count]) => ({ label, count }));
    }
    return [
      { label: 'Members', count: club?.membersCount || 0 },
      { label: 'Sub-Admins', count: club?.subAdmins?.length || 0 },
      { label: 'Events', count: eventsList.length || club?.eventsCount || 0 },
      { label: 'Projects', count: club?.projectsCount || 0 },
      { label: 'Updates', count: updatesList.length },
    ];
  }, [members, club, eventsList.length, updatesList.length]);

  const engagementPieData = useMemo(() => {
    const coreCount = members.filter((m) => m.isCoreMember).length || club?.subAdmins?.length || 0;
    const regularCount = Math.max(0, (members.length || club?.membersCount || 0) - coreCount);
    return [
      { name: 'General Members', value: regularCount },
      { name: 'Core & Sub-Admins', value: coreCount },
      { name: 'Events Listed', value: eventsList.length || club?.eventsCount || 0 },
      { name: 'Club Updates', value: updatesList.length },
    ].filter((d) => d.value > 0);
  }, [members, club, eventsList.length, updatesList.length]);

  return (
    <PageTransition className="space-y-6 max-w-[1600px] w-full mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0B1226] via-violet-950/75 to-[#121735] border border-violet-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="space-y-2.5 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/20 border border-violet-400/35 text-violet-300 text-xs font-bold uppercase tracking-wider">
            <Shield className="w-4 h-4" />
            {club?.category || 'Technology & AI'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            {club ? club.name : 'IGNITE Technical Club'} Dashboard
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
            Organization roster, sub-admin delegation, permission governance, and member announcements.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-violet-500/10 text-violet-400 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Members</span>
            <h3 className="text-2xl font-black text-white mt-0.5">{members.length || club?.membersCount || 0}</h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Core Team</span>
            <h3 className="text-2xl font-black text-purple-400 mt-0.5">
              {members.filter((m) => m.isCoreMember).length || club?.subAdmins?.length || 0}
            </h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Recruitment</span>
            <h3 className={`text-sm font-black mt-1 ${club?.recruitmentStatus === 'Open' ? 'text-emerald-400' : 'text-amber-400'}`}>
              {club?.recruitmentStatus === 'Open' ? 'OPEN' : 'CLOSED'}
            </h3>
          </div>
        </div>

        <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4.5 shadow-lg flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Events</span>
            <h3 className="text-2xl font-black text-indigo-400 mt-0.5">{club?.eventsCount || 0}</h3>
          </div>
        </div>
      </div>

      {/* Club Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="w-5 h-5 text-violet-400" />
            <div>
              <h3 className="text-base font-bold text-white">
                {members.length > 0 ? 'Members by Department' : 'Club Footprint & Operations'}
              </h3>
              <p className="text-xs text-slate-400">Live roster & organization output metrics</p>
            </div>
          </div>
          <div className="h-64 w-full notranslate">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94A3B8' }} />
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
                  {deptChartData.map((_, idx) => (
                    <Cell key={idx} fill={CLUB_COLORS[idx % CLUB_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex items-center gap-2.5">
            <PieChartIcon className="w-5 h-5 text-pink-400" />
            <div>
              <h3 className="text-base font-bold text-white">Governance & Engagement Mix</h3>
              <p className="text-xs text-slate-400">Roster leadership vs events & bulletins</p>
            </div>
          </div>
          <div className="h-56 w-full notranslate">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={engagementPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={4}
                >
                  {engagementPieData.map((_, idx) => (
                    <Cell key={idx} fill={CLUB_COLORS[idx % CLUB_COLORS.length]} />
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
            {engagementPieData.map((entry, idx) => (
              <span key={entry.name} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: CLUB_COLORS[idx % CLUB_COLORS.length] }}
                />
                <span>{entry.name}: <strong className="text-white">{entry.value}</strong></span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Action Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/club/recruitment"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-emerald-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors">
            Manage Recruitment & Intake
          </h3>
        </Link>

        <Link
          to="/club/members"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-purple-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-purple-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-purple-400 transition-colors">
            Members & Core Team Sync
          </h3>
        </Link>

        <Link
          to="/club/events"
          className="bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 p-6 rounded-3xl transition-all group shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
          </div>
          <h3 className="text-base font-bold text-white group-hover:text-indigo-400 transition-colors">
            Event Proposals & Official Events
          </h3>
        </Link>
      </div>
    </PageTransition>
  );
};

export default ClubDashboard;
