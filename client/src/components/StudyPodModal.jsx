import React, { useState } from 'react';
import { useDrawer } from '../context/DrawerContext';
import { useNotifications } from '../context/NotificationContext';
import api from '../services/api';
import { Headphones, X, CheckCircle2, Shield, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

const StudyPodModal = ({ onReserved }) => {
  const { podModalOpen, setPodModalOpen } = useDrawer();
  const { addToast } = useNotifications();

  const [zone, setZone] = useState('Deep Focus Pod Cluster A');
  const [podNumber, setPodNumber] = useState('204');
  const [timeSlot, setTimeSlot] = useState('6:00 PM - 7:30 PM');
  const [loading, setLoading] = useState(false);

  if (!podModalOpen) return null;

  const pods = ['201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '212'];

  const handleBooking = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/library/reserve-pod', {
        podNumber,
        zone,
        timeSlot,
      });
      if (res.data.success) {
        addToast(`Study Pod #${podNumber} confirmed! Pass code: ${res.data.booking.instantPassCode}`, 'success');
        if (onReserved) onReserved();
        setPodModalOpen(false);
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to reserve pod', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overlay-themed">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="p-5 bg-gradient-to-r from-brand-900 via-indigo-900 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-brand-500/30 border border-brand-400/40 flex items-center justify-center">
              <Headphones className="w-5 h-5 text-brand-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Instant Study Pod Reservation</h3>
              <p className="text-[10px] text-brand-200">Acoustic Damping 45dB • Air Quality 28 AQI</p>
            </div>
          </div>
          <button onClick={() => setPodModalOpen(false)} className="p-1 rounded-xl hover:bg-white/10 text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleBooking} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Silent Zone
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { name: 'Deep Focus Pod Cluster A', desc: 'Level 02 • East Wing (8 Available)' },
                { name: 'Monastic Quiet Carrels', desc: 'Level 03 • Silent Sanctum (3 Available)' },
              ].map((z) => (
                <button
                  key={z.name}
                  type="button"
                  onClick={() => setZone(z.name)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    zone === z.name
                      ? 'bg-brand-50 border-brand-500 ring-2 ring-brand-500/20 text-brand-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <p className="text-xs font-bold">{z.name}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">{z.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Select Pod Number
            </label>
            <div className="grid grid-cols-6 gap-2">
              {pods.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPodNumber(p)}
                  className={`py-2 text-xs font-mono font-bold rounded-xl border transition ${
                    podNumber === p
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Equipped With
              </label>
              <div className="px-3 py-2 bg-slate-100 rounded-xl text-[11px] text-slate-600 font-medium truncate">
                4K Display • 100W Type-C
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-slate-900/10"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-brand-300" />
                <span>Confirm Pod #{podNumber} Reservation</span>
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default StudyPodModal;
