import React, { useState, useEffect, useCallback } from 'react';
import { Activity, ShieldAlert, Search, Download } from 'lucide-react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { exportToCsv } from '../../utils/exportCsv';

export default function SuperAdminAuditLogsPage() {
  const { socket } = useSocket();
  const [logs, setLogs] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterModule, setFilterModule] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (filterModule !== 'All') params.set('module', filterModule);
      if (searchTerm.trim()) params.set('search', searchTerm.trim());
      const res = await api.get(`/admin/audit-logs?${params.toString()}`);
      if (res.data.success) {
        setLogs(res.data.logs || []);
      }
    } catch (err) {
      console.warn('Audit logs fetch notice:', err.message);
    } finally {
      setLoading(false);
    }
  }, [filterModule, searchTerm]);

  useEffect(() => {
    const timer = setTimeout(fetchLogs, 200);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  useEffect(() => {
    if (!socket) return;
    const onNewLog = (newLog) => {
      setLogs((prev) => [newLog, ...prev]);
    };
    socket.on('audit:new', onNewLog);
    return () => socket.off('audit:new', onNewLog);
  }, [socket]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Activity className="w-6 h-6 text-rose-500" />
            Real-Time Campus Audit & Activity Logs
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Immutable database trail of book issues/returns, canteen verifications, club actions, proposals, and announcements.
          </p>
        </div>

        <button
          onClick={() =>
            exportToCsv(
              'campusplus-audit-logs',
              ['Action', 'Actor', 'Role', 'Module', 'Summary', 'Status', 'Timestamp'],
              logs.map((l) => [
                l.action,
                l.actorName || l.actorEmail,
                l.actorRole,
                l.module,
                l.summary,
                l.status,
                new Date(l.createdAt).toLocaleString(),
              ])
            )
          }
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 self-start cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export Audit CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search action, actor name/email, or summary..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
          />
        </div>
        <select
          value={filterModule}
          onChange={(e) => setFilterModule(e.target.value)}
          className="px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white"
        >
          <option value="All">All Modules</option>
          <option value="LIBRARY">Library</option>
          <option value="CANTEEN">Canteen</option>
          <option value="CLUB">Club</option>
          <option value="EVENT">Events</option>
          <option value="UPDATES">Updates</option>
          <option value="AUTH">Auth & Roles</option>
        </select>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/70 text-slate-400 uppercase text-xs tracking-wider border-b border-slate-800">
              <tr>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4">Actor & Role</th>
                <th className="px-6 py-4">Module</th>
                <th className="px-6 py-4">Summary</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-slate-500 text-xs">
                    Loading activity audit logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-10 text-center text-slate-500 text-xs">
                    No activity logs recorded for this filter yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs font-bold text-white">{log.action}</td>
                    <td className="px-6 py-4">
                      <p className="text-xs font-bold text-slate-200">{log.actorName || log.actorEmail}</p>
                      <p className="text-[11px] font-mono text-slate-400 uppercase">{log.actorRole}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 bg-slate-800 text-slate-300 rounded text-xs font-mono">
                        {log.module}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-300 max-w-md">{log.summary}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          log.status === 'Success'
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : log.status === 'Warning'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                        }`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right text-xs font-mono text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-4 bg-rose-500/5 border border-rose-500/20 rounded-xl flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400 leading-relaxed">
          All library circulation actions, canteen hand-overs, club recruitment decisions, event approvals, and official circulars write automatically to the <code className="text-rose-300">ActivityLog</code> collection.
        </p>
      </div>
    </div>
  );
}
