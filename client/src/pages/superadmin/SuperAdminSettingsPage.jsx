import React, { useState } from 'react';
import { Settings, Shield, Bell, Database, Lock, Save, CheckCircle } from 'lucide-react';

export default function SuperAdminSettingsPage() {
  const [saved, setSaved] = useState(false);
  const [config, setConfig] = useState({
    campusName: 'Indian Institute of Technology & Engineering',
    academicYear: '2025 - 2026',
    enforceStrictRBAC: true,
    dailyUpdateExpiryDays: 60,
    canteenCodeLength: 6,
    maintenanceMode: false
  });

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-slate-400" />
          Campus+ Global System Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure institutional parameters, RBAC enforcement policies, and application rules.
        </p>
      </div>

      {saved && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-3 text-sm animate-fade-in">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span>System configuration changes updated successfully.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">Campus / Institution Name</label>
            <input
              type="text"
              value={config.campusName}
              onChange={(e) => setConfig({ ...config, campusName: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">Academic Session</label>
            <input
              type="text"
              value={config.academicYear}
              onChange={(e) => setConfig({ ...config, academicYear: e.target.value })}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">Updates Auto-Expiry (Days)</label>
            <input
              type="number"
              value={config.dailyUpdateExpiryDays}
              onChange={(e) => setConfig({ ...config, dailyUpdateExpiryDays: parseInt(e.target.value) || 60 })}
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white text-sm focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider block mb-1.5">Canteen Verification Code Length</label>
            <input
              type="number"
              value={config.canteenCodeLength}
              disabled
              className="w-full px-4 py-2.5 bg-slate-950/60 border border-slate-800 rounded-xl text-slate-400 text-sm cursor-not-allowed"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 space-y-4">
          <label className="flex items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800 cursor-pointer">
            <div>
              <p className="font-semibold text-white text-sm">Enforce Strict RBAC Route Guards</p>
              <p className="text-xs text-slate-400">Strictly deny cross-role page navigation and trigger 403 Access Denied</p>
            </div>
            <input
              type="checkbox"
              checked={config.enforceStrictRBAC}
              onChange={(e) => setConfig({ ...config, enforceStrictRBAC: e.target.checked })}
              className="w-4 h-4 rounded text-red-600 bg-slate-900 border-slate-700"
            />
          </label>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-semibold shadow-lg shadow-red-500/25 flex items-center gap-2 transition-all"
          >
            <Save className="w-4 h-4" />
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
}
