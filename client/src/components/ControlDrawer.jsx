import React, { useState } from 'react';
import { useDrawer } from '../context/DrawerContext';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import ElasticVolumeSlider from './ElasticVolumeSlider';
import {
  X,
  Clock,
  MapPin,
  BookOpen,
  Utensils,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ControlDrawer = () => {
  const { isControlDrawerOpen, closeControlDrawer, setPodModalOpen } = useDrawer();
  const { user } = useAuth();
  const { addToast } = useNotifications();

  const [selectedFacility, setSelectedFacility] = useState('Central Library - Quiet Pod 3B');
  const [timeSlot, setTimeSlot] = useState('6:00 PM - 7:30 PM');
  const [isBooking, setIsBooking] = useState(false);
  const [drawerVolume, setDrawerVolume] = useState(() => {
    try {
      const saved = localStorage.getItem('campusplus_notif_volume');
      return saved !== null ? Number(saved) : 75;
    } catch {
      return 75;
    }
  });

  const handleDrawerVolumeChange = (val) => {
    setDrawerVolume(val);
    try {
      localStorage.setItem('campusplus_notif_volume', String(val));
    } catch {
      // Ignore storage failures
    }
  };

  const handleInstantBooking = () => {
    setIsBooking(true);
    setTimeout(() => {
      setIsBooking(false);
      addToast(`Instant reservation locked for ${selectedFacility} (${timeSlot})!`, 'success');
      closeControlDrawer();
    }, 600);
  };

  return (
    <AnimatePresence>
      {isControlDrawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden overlay-themed">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeControlDrawer}
            className="absolute inset-0 bg-slate-900/30 backdrop-blur-xs transition-opacity"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="w-screen max-w-md bg-white shadow-2xl border-l border-slate-200 flex flex-col justify-between"
            >
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center font-black shadow-sm">
                    ⊞
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-tight">
                      Quick Room &amp; Pod Booking
                    </h3>
                    <p className="text-[10px] font-mono text-slate-500">
                      Reserve study rooms and campus facilities
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeControlDrawer}
                  className="p-1.5 rounded-xl hover:bg-slate-200/60 text-slate-500 hover:text-slate-900 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-5 space-y-6">
                
                {/* 1. Rapid Reservation */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Rapid Reservation
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700">
                      Instant Pass
                    </span>
                  </div>

                  <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/80 space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        Select Facility / Zone
                      </label>
                      <select
                        value={selectedFacility}
                        onChange={(e) => setSelectedFacility(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                      >
                        <option value="Central Library - Quiet Pod 3B">Central Library - Quiet Pod 3B</option>
                        <option value="Innovation Lab 4 - Hardware Bench">Innovation Lab 4 - Hardware Bench</option>
                        <option value="Seminar Hall B - Meeting Suite">Seminar Hall B - Meeting Suite</option>
                        <option value="Sports Complex - Badminton Court 2">Sports Complex - Badminton Court 2</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Time Slot
                        </label>
                        <input
                          type="text"
                          value={timeSlot}
                          onChange={(e) => setTimeSlot(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-800"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Department Access
                        </label>
                        <input
                          type="text"
                          readOnly
                          value="Level 4 CSE"
                          className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-semibold text-slate-600"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleInstantBooking}
                      disabled={isBooking}
                      className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-sm"
                    >
                      {isBooking ? (
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5 text-brand-300" />
                          <span>Confirm Instant Booking</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 2. Urgent Dispatch Feed */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Urgent Dispatch
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600">
                      2 Unread
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {/* Item 1 */}
                    <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex items-start gap-3">
                      <div className="w-7 h-7 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                        <BookOpen className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-slate-900">Library Return Reminder</h4>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          'Operating Systems Concepts, 10th Ed.' renewals due Friday before 5:00 PM.
                        </p>
                        <span className="text-[10px] text-brand-700 font-semibold mt-1 block">16m ago</span>
                      </div>
                    </div>

                    {/* Item 2 */}
                    <div className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-100 flex items-start gap-3">
                      <div className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                        <Utensils className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1">
                        <h4 className="text-xs font-bold text-slate-900">Main Canteen Order #4489</h4>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          Order confirmed. Meal tokens deducted: 85 credits. Ready in 4 mins.
                        </p>
                        <span className="text-[10px] text-amber-700 font-semibold mt-1 block">35m ago</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 3. Study Pods & Central Helpdesk Access */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Study Pods & Kiosk
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono">
                      Live Grid
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-sky-50 border border-indigo-100 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-brand-600" />
                        <span className="font-semibold text-slate-800">Quiet Zone • 12 Pods Available</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                        Operational
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-indigo-100/60">
                      <span className="text-slate-500">Noise Level: <strong className="text-slate-800 font-mono">22 dB (Silent)</strong></span>
                      <button
                        onClick={() => setPodModalOpen(true)}
                        className="text-brand-600 font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span>Reserve Pod</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. Notification Sound Settings */}
                <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                  <ElasticVolumeSlider
                    label="Notification Sound Volume"
                    value={drawerVolume}
                    onChange={handleDrawerVolumeChange}
                    accent="cyan"
                  />
                </div>

              </div>

              {/* Drawer Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Logged in as: <strong className="text-slate-900">{user ? user.name : 'Aarav Patel'}</strong></span>
                </div>
                <span className="text-[11px] font-mono text-emerald-600 font-bold">Network: OK</span>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ControlDrawer;
