import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  Clock,
  Radio,
  Send,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  Sparkles,
  Bell
} from 'lucide-react';

const LibraryTimingsPage = () => {
  const [openTime, setOpenTime] = useState('08:00 AM');
  const [closeTime, setCloseTime] = useState('09:30 PM');
  const [workingDays, setWorkingDays] = useState('Monday - Saturday');
  const [weekendTimings, setWeekendTimings] = useState('09:00 AM - 05:00 PM (Saturdays), Sundays Closed');
  const [specialNotice, setSpecialNotice] = useState('Silent study pods and research terminal desks fully open for Spring semester.');
  const [holidayNotice, setHolidayNotice] = useState('');
  const [broadcastNotice, setBroadcastNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchTimings = async () => {
    try {
      const res = await api.get('/library/my-books');
      if (res.data.success && res.data.librarySettings) {
        const s = res.data.librarySettings;
        if (s.openTime) setOpenTime(s.openTime);
        if (s.closeTime) setCloseTime(s.closeTime);
        if (s.weekendTimings) setWeekendTimings(s.weekendTimings);
        if (s.statusMessage) setSpecialNotice(s.statusMessage);
      }
    } catch (err) {
      console.warn('Timings load notice:', err.message);
    }
  };

  useEffect(() => {
    fetchTimings();
  }, []);

  const handleSaveTimings = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.put('/library/admin/timings', {
        openTime,
        closeTime,
        weekendTimings,
        statusMessage: holidayNotice ? `${specialNotice} [HOLIDAY NOTICE: ${holidayNotice}]` : specialNotice,
        broadcastNotice: broadcastNotice.trim() || `Library timings updated: The library will remain open from ${openTime} to ${closeTime} (${workingDays}).`,
      });

      showToast('Timings updated and push broadcast notification sent to all registered students!');
      setBroadcastNotice('');
      setHolidayNotice('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update timings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-blue-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold uppercase mb-2">
          <Clock className="w-3.5 h-3.5" />
          Operational Governance
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Library Operating Schedule & Live Broadcast
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Adjust daily opening and closing hours, holiday notices, and automatically dispatch broadcast alerts to all enrolled students.
        </p>
      </div>

      {/* Schedule Form */}
      <form onSubmit={handleSaveTimings} className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Opening Time</label>
            <input
              type="text"
              required
              placeholder="08:00 AM"
              value={openTime}
              onChange={(e) => setOpenTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Closing Time</label>
            <input
              type="text"
              required
              placeholder="09:30 PM"
              value={closeTime}
              onChange={(e) => setCloseTime(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Standard Working Days</label>
            <input
              type="text"
              placeholder="Monday - Friday"
              value={workingDays}
              onChange={(e) => setWorkingDays(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Weekend & Holiday Schedule</label>
            <input
              type="text"
              placeholder="09:00 AM - 05:00 PM (Sat), Sundays Closed"
              value={weekendTimings}
              onChange={(e) => setWeekendTimings(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Holiday / Special Closure Date Notice</label>
          <input
            type="text"
            placeholder="e.g. Library will remain closed on 10 October for National Holiday"
            value={holidayNotice}
            onChange={(e) => setHolidayNotice(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">General Status Notice</label>
          <textarea
            rows={2}
            value={specialNotice}
            onChange={(e) => setSpecialNotice(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Instant Broadcast Box */}
        <div className="bg-blue-950/30 border border-blue-500/30 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-300">
            <Radio className="w-4 h-4 text-blue-400 animate-pulse" />
            <span>Instant Student Push Broadcast Notification</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Saving these schedule changes will automatically dispatch a push broadcast to all registered students on Campus+.
          </p>
          <input
            type="text"
            placeholder={`Default: Library timings updated: Open ${openTime} to ${closeTime} (${workingDays}).`}
            value={broadcastNotice}
            onChange={(e) => setBroadcastNotice(e.target.value)}
            className="w-full bg-slate-950/80 border border-blue-500/40 rounded-xl px-3.5 py-2 text-xs text-blue-200 placeholder:text-slate-600 focus:outline-none focus:border-blue-400"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2 text-sm cursor-pointer disabled:opacity-50"
        >
          <Send className="w-4 h-4" />
          {saving ? 'Updating & Broadcasting...' : 'Save Schedule & Broadcast to Students'}
        </button>
      </form>
    </div>
  );
};

export default LibraryTimingsPage;
