import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useDrawer } from '../context/DrawerContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../services/api';
import { Headphones, X, Sparkles, Calendar, Lock, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

const CLUSTER_PODS = {
  'Deep Focus Pod Cluster A': ['201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '212'],
  'Monastic Quiet Carrels': ['301', '302', '303', '304', '305', '306', '307', '308'],
};

const StudyPodModal = ({ onReserved }) => {
  const { podModalOpen, setPodModalOpen } = useDrawer();
  const { addToast } = useNotifications();

  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [zone, setZone] = useState('Deep Focus Pod Cluster A');
  const [bookingDate, setBookingDate] = useState(todayIso);
  const [podNumber, setPodNumber] = useState('204');
  const [timeSlot, setTimeSlot] = useState('6:00 PM - 7:30 PM');
  const [bookings, setBookings] = useState([]);
  const [myBookings, setMyBookings] = useState([]);
  const [loadingPods, setLoadingPods] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchPodAvailability = useCallback(async () => {
    if (!podModalOpen) return;
    try {
      setLoadingPods(true);
      const res = await api.get('/library/pods', {
        params: { date: bookingDate, zone },
      });
      if (res.data?.success) {
        setBookings(res.data.bookings || []);
        setMyBookings(res.data.myBookings || []);
      }
    } catch {
      // Keep UI functional even if listing endpoint experiences transient network error
    } finally {
      setLoadingPods(false);
    }
  }, [podModalOpen, bookingDate, zone]);

  useEffect(() => {
    fetchPodAvailability();
  }, [fetchPodAvailability]);

  const zonePods = CLUSTER_PODS[zone] || CLUSTER_PODS['Deep Focus Pod Cluster A'];

  const bookedSet = useMemo(() => {
    const set = new Set();
    bookings.forEach((b) => {
      if (b.zone === zone && b.timeSlot === timeSlot && (b.bookingDate || todayIso) === bookingDate) {
        set.add(String(b.podNumber));
      }
    });
    return set;
  }, [bookings, zone, timeSlot, bookingDate, todayIso]);

  useEffect(() => {
    if (bookedSet.has(podNumber) || !zonePods.includes(podNumber)) {
      const firstOpen = zonePods.find((p) => !bookedSet.has(p));
      if (firstOpen) setPodNumber(firstOpen);
    }
  }, [bookedSet, podNumber, zonePods]);

  if (!podModalOpen) return null;

  const handleBooking = async (e) => {
    e.preventDefault();
    if (loading || bookedSet.has(podNumber)) return;
    setLoading(true);
    try {
      const res = await api.post('/library/reserve-pod', {
        podNumber,
        zone,
        timeSlot,
        bookingDate,
      });
      if (res.data.success) {
        addToast(`Study Pod #${podNumber} confirmed! Pass code: ${res.data.booking.instantPassCode}`, 'success');
        await fetchPodAvailability();
        if (onReserved) onReserved();
        setPodModalOpen(false);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to reserve pod', 'error');
      fetchPodAvailability();
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPod = async (bookingId) => {
    try {
      const res = await api.delete(`/library/pods/${bookingId}`);
      if (res.data?.success) {
        addToast(res.data.message || 'Pod reservation cancelled', 'info');
        fetchPodAvailability();
        if (onReserved) onReserved();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to cancel reservation', 'error');
    }
  };

  const availableCount = zonePods.filter((p) => !bookedSet.has(p)).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overlay-themed overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6"
      >
        <div
          className="p-5 text-white flex items-center justify-between"
          style={{ backgroundColor: 'var(--role-sidebar, #064E3B)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Study Pod Reservation Calendar</h3>
              <p className="text-[11px] text-white/80">
                Live slot locking · {loadingPods ? 'Syncing...' : `${availableCount} of ${zonePods.length} pods open`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPodModalOpen(false)}
            className="p-1.5 rounded-xl hover:bg-white/10 text-white/80 cursor-pointer"
            aria-label="Close Pod Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleBooking} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Silent Zone
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                { name: 'Deep Focus Pod Cluster A', desc: 'Level 02 • East Wing (12 Pods)' },
                { name: 'Monastic Quiet Carrels', desc: 'Level 03 • Silent Sanctum (8 Pods)' },
              ].map((z) => (
                <button
                  key={z.name}
                  type="button"
                  onClick={() => setZone(z.name)}
                  className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                    zone === z.name
                      ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20 text-emerald-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <p className="text-xs font-bold">{z.name}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{z.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Reservation Date
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="date"
                  min={todayIso}
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-semibold text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Time Window
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="4:30 PM - 6:00 PM">4:30 PM - 6:00 PM</option>
                <option value="6:00 PM - 7:30 PM">6:00 PM - 7:30 PM</option>
                <option value="7:30 PM - 9:00 PM">7:30 PM - 9:00 PM</option>
                <option value="9:00 PM - 11:00 PM">9:00 PM - 11:00 PM</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Select Pod Number
              </label>
              <span className="text-[11px] font-medium text-slate-500">
                Locked pods are already reserved
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {zonePods.map((p) => {
                const isBooked = bookedSet.has(p);
                const selected = podNumber === p && !isBooked;
                return (
                  <button
                    key={p}
                    type="button"
                    disabled={isBooked}
                    onClick={() => setPodNumber(p)}
                    title={isBooked ? `Pod #${p} is already reserved for this slot` : `Select Pod #${p}`}
                    className={`py-2 text-xs font-mono font-bold rounded-xl border transition flex items-center justify-center gap-1 ${
                      isBooked
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 cursor-not-allowed opacity-70'
                        : selected
                        ? 'text-white shadow-sm cursor-pointer'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 cursor-pointer'
                    }`}
                    style={
                      selected
                        ? { backgroundColor: 'var(--role-primary, #059669)', borderColor: 'var(--role-primary, #059669)' }
                        : undefined
                    }
                  >
                    {isBooked && <Lock className="w-3 h-3" />}
                    <span>{p}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || bookedSet.has(podNumber) || availableCount === 0}
            className="w-full py-3 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: 'var(--role-primary, #059669)', color: 'var(--role-primary-fg, #FFFFFF)' }}
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : availableCount === 0 ? (
              <span>All Pods Booked in This Slot</span>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Confirm Pod #{podNumber} ({bookingDate})</span>
              </>
            )}
          </button>

          {myBookings.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Your Active Pod Reservations
              </p>
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {myBookings.map((mb) => (
                  <div
                    key={mb._id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        Pod #{mb.podNumber} · {mb.zone}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {mb.bookingDate || todayIso} · {mb.timeSlot} · Pass: {mb.instantPassCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCancelPod(mb._id)}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer shrink-0"
                      title="Cancel Reservation"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </motion.div>
    </div>
  );
};

export default StudyPodModal;
