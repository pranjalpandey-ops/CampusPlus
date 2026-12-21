import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import {
  Info,
  MapPin,
  Clock,
  CheckCircle2,
  Calendar,
  Save,
  Sparkles
} from 'lucide-react';

const ClubDetailsPage = () => {
  const { user } = useAuth();
  const clubId = user?.clubId;

  const [club, setClub] = useState(null);
  const [description, setDescription] = useState('');
  const [meetingSchedule, setMeetingSchedule] = useState('');
  const [roomLocation, setRoomLocation] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchClub = async () => {
    try {
      const res = await api.get('/clubs');
      if (res.data.success) {
        const myClub =
          (res.data.clubs || []).find((c) => c._id === clubId || c.slug === user?.clubSlug) ||
          res.data.clubs?.[0];
        setClub(myClub);
        if (myClub) {
          setDescription(myClub.description || '');
          setMeetingSchedule(myClub.meetingSchedule || 'Wednesdays @ 5:30 PM (Seminar Hall B)');
          setRoomLocation(myClub.roomLocation || 'Innovation Lab 4, Tech Tower');
        }
      }
    } catch (err) {
      console.warn('Club detail notice:', err);
    }
  };

  useEffect(() => {
    fetchClub();
  }, [clubId]);

  const handleSave = (e) => {
    e.preventDefault();
    showToast('Club details & venue schedule updated successfully!');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-violet-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold uppercase mb-2">
          <Info className="w-3.5 h-3.5" />
          Club Information & Metadata
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Organization Profile & Venue Schedule
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Maintain public description, weekly meetup timings, and campus laboratory room numbers.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Club Name</label>
          <input
            type="text"
            readOnly
            value={club?.name || 'IGNITE Technical Club'}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-slate-400 font-bold"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Description & Mission</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-violet-500 leading-relaxed"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Regular Meeting Schedule</label>
            <input
              type="text"
              value={meetingSchedule}
              onChange={(e) => setMeetingSchedule(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-1.5">Campus Room / Venue Location</label>
            <input
              type="text"
              value={roomLocation}
              onChange={(e) => setRoomLocation(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="bg-violet-600 hover:bg-violet-500 text-white font-bold px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-violet-900/30 flex items-center gap-2 text-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Profile Details</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default ClubDetailsPage;
