import React, { useState } from 'react';
import { Settings, Lock, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';

const ClubSettingsPage = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold uppercase mb-2">
          <Settings className="w-3.5 h-3.5" />
          Organization Configuration
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Club Governance & Recruitment Gate
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Membership recruitment controls, admissions intake status, and charter settings.
        </p>
      </div>

      {/* Recruitment Coming Soon Card */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-8 sm:p-10 text-center space-y-6 shadow-xl">
        <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2 max-w-md mx-auto">
          <h3 className="text-xl font-black text-white">Membership Recruitment Gate</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Public member intake drives for this semester have concluded. The next open recruitment window will open automatically in Autumn Semester 2026.
          </p>
        </div>

        <button
          disabled
          className="px-6 py-3 rounded-2xl bg-slate-950 border border-slate-800 text-slate-500 font-bold text-xs cursor-not-allowed inline-flex items-center gap-2 opacity-80"
        >
          <Lock className="w-4 h-4" />
          <span>[ Recruitment — Coming Soon ]</span>
        </button>
      </div>
    </div>
  );
};

export default ClubSettingsPage;
