import React, { useState } from 'react';
import { Bell, Send, CheckCircle2, Users, AlertCircle, Sparkles } from 'lucide-react';

export default function SuperAdminNotificationsPage() {
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [targetAudience, setTargetAudience] = useState('all');
  const [sentLogs, setSentLogs] = useState([
    {
      id: 'notif-1',
      title: 'End-Semester Examination Schedule Published',
      recipientGroup: 'All Students & Teachers',
      channel: 'Push Notification + Banner',
      sentAt: 'Today at 09:30 AM',
      deliveredCount: 1420
    },
    {
      id: 'notif-2',
      title: 'Campus Emergency Maintenance - Server Room',
      recipientGroup: 'Super Admins & IT Staff',
      channel: 'Push Notification',
      sentAt: 'Yesterday at 11:15 PM',
      deliveredCount: 12
    },
    {
      id: 'notif-3',
      title: 'Library Extended Hours Activated',
      recipientGroup: 'All Students',
      channel: 'Push Notification',
      sentAt: 'Apr 02, 2026',
      deliveredCount: 1250
    }
  ]);
  const [statusMsg, setStatusMsg] = useState(null);

  const handleSendNotification = (e) => {
    e.preventDefault();
    if (!broadcastMessage.trim()) return;

    const newLog = {
      id: 'notif-' + Date.now(),
      title: broadcastMessage,
      recipientGroup: targetAudience === 'all' ? 'Entire Campus Community' : targetAudience.toUpperCase(),
      channel: 'Push Notification',
      sentAt: 'Just now',
      deliveredCount: targetAudience === 'all' ? 1432 : 120
    };

    setSentLogs([newLog, ...sentLogs]);
    setStatusMsg(`Notification successfully pushed to ${newLog.recipientGroup}!`);
    setBroadcastMessage('');
    setTimeout(() => setStatusMsg(null), 4000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Bell className="w-6 h-6 text-red-500" />
          System Push Notification Center
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Broadcast instant push notifications and alerts to all or targeted campus demographic segments.
        </p>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3 text-sm animate-fade-in">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Dispatch form */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Send className="w-4 h-4 text-red-400" />
          Create Direct Push Notification
        </h3>

        <form onSubmit={handleSendNotification} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">Notification Message</label>
              <input
                type="text"
                required
                placeholder="e.g. Tomorrow's 9:00 AM assembly rescheduled to Auditorium 2"
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-red-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">Target Audience</label>
              <select
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-red-500"
              >
                <option value="all">Entire Campus (All Users)</option>
                <option value="students">Students Only</option>
                <option value="teachers">Faculty / Teachers Only</option>
                <option value="librarians">Librarians</option>
                <option value="canteens">Canteen Vendors</option>
                <option value="clubs">Club Administrators</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-red-500/25 flex items-center gap-2 transition-all"
            >
              <Send className="w-4 h-4" />
              Dispatch Notification Now
            </button>
          </div>
        </form>
      </div>

      {/* Broadcast History */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h3 className="text-base font-bold text-white mb-4">Notification Broadcast History</h3>
        <div className="space-y-3">
          {sentLogs.map((log) => (
            <div key={log.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-white text-sm">{log.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">Target: <span className="text-slate-200">{log.recipientGroup}</span> &bull; {log.channel}</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                <span className="text-emerald-400">{log.deliveredCount} Delivered</span>
                <span className="text-slate-500">{log.sentAt}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
