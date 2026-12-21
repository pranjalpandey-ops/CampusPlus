import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import QrBadgeModal from '../components/QrBadgeModal';
import LiquidCopyButton from '../components/LiquidCopyButton';
import ElasticVolumeSlider from '../components/ElasticVolumeSlider';
import {
  QrCode,
  Edit3,
  Phone,
  Mail,
  GraduationCap,
  Save,
  Volume2,
} from 'lucide-react';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const { addToast } = useNotifications();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [loading, setLoading] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [notifVolume, setNotifVolume] = useState(() => {
    try {
      const saved = localStorage.getItem('campusplus_notif_volume');
      return saved !== null ? Number(saved) : 75;
    } catch {
      return 75;
    }
  });

  const handleVolumeChange = (val) => {
    setNotifVolume(val);
    try {
      localStorage.setItem('campusplus_notif_volume', String(val));
    } catch {
      // Ignore storage failures
    }
  };

  const playTestChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || notifVolume === 0) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime((notifVolume / 100) * 0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.28);
    } catch {
      // Ignore audio block
    }
  };

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setBio(user.bio || '');
  }, [user]);

  const studentQrValue = `CAMPUSPLUS:STUDENT:${user?.enrollmentNo || user?._id || 'ID'}`;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile({ name, phone, bio });
      addToast('Profile updated successfully!', 'success');
      setIsEditing(false);
    } catch (err) {
      addToast('Could not save profile updates', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Banner */}
      <div>
        <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider block mb-1">
          DIGITAL CAMPUS CARD
        </span>
        <h1 className="text-3xl sm:text-4xl font-bold text-[var(--heading)] tracking-tight">
          {user?.role === 'student' ? 'Your Campus ID & Profile' : 'Profile & Account Details'}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left 5 cols: Identity Pass Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="campus-pass-dark p-7 rounded-3xl bg-gradient-to-br from-[#070E24] via-[#121E42] to-[#0B132B] border border-cyan-400/25 text-white shadow-2xl relative overflow-hidden space-y-6">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center font-black text-sm text-white">
                  +
                </div>
                <span className="font-extrabold text-sm tracking-wider">CAMPUS+ PASS</span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/20 border border-emerald-400/35 text-emerald-300">
                ACTIVE
              </span>
            </div>

            <div className="flex items-center gap-4">
              <img
                src={user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=300'}
                alt={user?.name}
                className="w-16 h-16 rounded-2xl object-cover ring-2 ring-cyan-400/40 shadow-md"
              />
              <div>
                <h3 className="text-xl font-bold text-white">{user?.name || 'Campus Member'}</h3>
                <div className="flex flex-wrap items-center gap-2 mt-0.5">
                  <p className="text-xs sm:text-sm text-cyan-300 font-mono">{user?.enrollmentNo || 'CAMPUS-ID'}</p>
                  <LiquidCopyButton
                    value={user?.enrollmentNo || 'CAMPUS-ID'}
                    label="Copy ID"
                    variant="cyan"
                    size="sm"
                    onCopied={() => addToast('Campus ID copied to clipboard!', 'success')}
                  />
                </div>
                <p className="text-xs text-slate-300 mt-1">{user?.branch || 'Campus Department'}</p>
              </div>
            </div>

            {user?.role === 'student' && (
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="w-full py-3 px-4 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <QrCode className="w-4 h-4 text-cyan-300" />
                <span>View Student ID QR Code</span>
              </button>
            )}
          </div>
        </div>

        {/* Right 7 cols: Edit Details */}
        <div className="lg:col-span-7 space-y-6">

          {/* Profile Form Card */}
          <div className="campus-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border-hairline)]">
              <h3 className="text-lg font-bold text-[var(--heading)]">Personal Information</h3>
              {['super_admin', 'admin'].includes(user?.role) ? (
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsEditing((prev) => !prev)}
                    className="text-sm font-semibold text-cyan-400 hover:underline flex items-center gap-1.5 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>{isEditing ? 'Cancel Edit' : 'Edit Profile'}</span>
                  </button>
                  <a
                    href="/super-admin/users"
                    className="px-3 py-1.5 rounded-xl bg-blue-500/15 border border-blue-400/30 text-xs font-semibold text-cyan-300 hover:bg-blue-500/25 transition"
                  >
                    Manage All Profiles &amp; Staff →
                  </a>
                </div>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--body-muted)]">
                  Managed by Super Admin
                </span>
              )}
            </div>

            {isEditing && ['super_admin', 'admin'].includes(user?.role) ? (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-sm">
                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-xl font-medium text-[var(--heading)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">Contact Phone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-xl font-medium text-[var(--heading)]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[var(--text-secondary)] mb-1.5">Bio & Research Interests</label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[var(--bg-elevated)] border border-[var(--border-hairline)] rounded-xl font-medium text-[var(--heading)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-xl font-semibold flex items-center gap-2 shadow-md cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Profile</span>
                </button>
              </form>
            ) : (
              <div className="space-y-4 text-sm text-[var(--text-secondary)] font-medium">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{user?.email || 'aarav.patel@campusplus.edu'}</span>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{user?.phone || '+91 98201 12345'}</span>
                </div>

                <div className="flex items-center gap-3">
                  <GraduationCap className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{user?.year || '3rd Year (Class of 2026)'}</span>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)]">
                  <span className="text-xs font-mono font-bold text-[var(--body-muted)] uppercase block mb-1">Bio</span>
                  <p className="text-[var(--text-secondary)] leading-relaxed">{user?.bio || bio}</p>
                </div>
              </div>
            )}
          </div>

          {/* Notification Sound Preferences with Elastic Volume */}
          <div className="campus-card p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[var(--heading)] inline-flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-cyan-400" />
                <span>Notification Sound Settings</span>
              </h3>
              <button
                type="button"
                onClick={playTestChime}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/35 text-cyan-700 dark:text-cyan-300 text-xs font-semibold hover:bg-cyan-500/25 transition cursor-pointer"
              >
                Test Alert Sound
              </button>
            </div>
            <ElasticVolumeSlider
              label="Alert & Voice Playback Volume"
              value={notifVolume}
              onChange={handleVolumeChange}
              accent="cyan"
            />
          </div>

        </div>

      </div>

      <QrBadgeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        title={user?.name || 'Campus+ Student ID'}
        subtitle={`Enrollment: ${user?.enrollmentNo || 'N/A'}`}
        qrValue={studentQrValue}
        badgeText={user?.role?.toUpperCase() || 'STUDENT'}
        details={[
          { label: 'Branch / Dept', value: user?.branch || 'General' },
          { label: 'Email', value: user?.email || '' },
        ]}
      />
    </div>
  );
};

export default ProfilePage;
