import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import CampusLogo from '../components/CampusLogo';
import ThemeToggle from '../components/ThemeToggle';
import LanguageToggle from '../components/LanguageToggle';
import {
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

const RegisterPage = () => {
  const { register } = useAuth();
  const { addToast } = useNotifications();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    enrollmentNo: '',
    branch: 'Computer Science & Engineering',
    year: '3rd Year (Class of 2026)',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await register(formData);
      if (res.success) {
        addToast('Campus+ student account created! Welcome aboard.', 'success');
        navigate('/student/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl text-sm border outline-none transition-colors ${
    isDark
      ? 'bg-[#141726]/90 border-[#32374D] text-[#E8EAF6] placeholder-[#87929A] focus:border-[#059669]'
      : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-600'
  }`;

  const labelClass = `block text-xs font-semibold mb-1.5 ${
    isDark ? 'text-slate-200' : 'text-slate-700'
  }`;

  return (
    <div
      className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden ${
        isDark ? 'bg-[#0B0D18] text-[#E1E1F2]' : 'bg-[#F8F7F2] text-slate-900'
      }`}
    >
      {/* Ambient Emerald & Slate Backdrop */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(60% 55% at 18% 20%, rgba(5, 150, 105, 0.16), transparent 70%), radial-gradient(55% 55% at 82% 75%, rgba(56, 189, 248, 0.14), transparent 72%)'
            : 'radial-gradient(60% 55% at 18% 20%, rgba(5, 150, 105, 0.14), transparent 70%), radial-gradient(55% 55% at 82% 75%, rgba(212, 175, 55, 0.14), transparent 72%)',
        }}
      />

      {/* Unified Auth Header */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <CampusLogo showTagline={false} />
        </Link>

        <div className="flex items-center gap-2">
          <LanguageToggle compact />
          <ThemeToggle compact />
          <Link
            to="/login"
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold transition-colors ${
              isDark
                ? 'bg-[#141726]/85 border-[#32374D] text-[#BDC8D1] hover:text-white'
                : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-6">
        <div
          className={`w-full max-w-xl rounded-2xl backdrop-blur-xl border p-6 sm:p-8 shadow-2xl space-y-5 ${
            isDark
              ? 'bg-[#141726]/90 border-[#32374D]'
              : 'bg-white/95 border-slate-200 shadow-slate-200/70'
          }`}
        >
          <div className="text-center space-y-1.5">
            <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Create Student Account
            </h1>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Register with your institutional details to unlock Library, Dining, Notes &amp; Campus ID.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-semibold rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Full Name</label>
                <input
                  type="text"
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Aarav Patel"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Enrollment Number</label>
                <input
                  type="text"
                  required
                  name="enrollmentNo"
                  value={formData.enrollmentNo}
                  onChange={handleChange}
                  placeholder="e.g. 21BCE0491"
                  className={`${inputClass} font-mono uppercase`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>College Email</label>
                <input
                  type="email"
                  required
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="student@campusplus.edu"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Phone Number</label>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 98765 43210"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Department</label>
                <select name="branch" value={formData.branch} onChange={handleChange} className={inputClass}>
                  <option value="Computer Science & Engineering">Computer Science &amp; Eng.</option>
                  <option value="Information Technology">Information Technology</option>
                  <option value="Electronics & Communication">Electronics &amp; Comm.</option>
                  <option value="Mechanical Engineering">Mechanical Engineering</option>
                  <option value="Data Science & AI">Data Science &amp; AI</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>Year of Study</label>
                <select name="year" value={formData.year} onChange={handleChange} className={inputClass}>
                  <option value="1st Year (Class of 2028)">1st Year (Class of 2028)</option>
                  <option value="2nd Year (Class of 2027)">2nd Year (Class of 2027)</option>
                  <option value="3rd Year (Class of 2026)">3rd Year (Class of 2026)</option>
                  <option value="4th Year (Class of 2025)">4th Year (Class of 2025)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelClass}>Password</label>
                <input
                  type="password"
                  required
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Confirm Password</label>
                <input
                  type="password"
                  required
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={inputClass}
                />
              </div>
            </div>

            <div
              className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                isDark
                  ? 'bg-[#0E101C] border-[#32374D] text-slate-300'
                  : 'bg-emerald-50/70 border-emerald-200 text-slate-700'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>
                Public sign-up activates a Student account. Faculty, Librarians &amp; Canteen Owners are provisioned by Super Admin.
              </span>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-[#059669] hover:bg-[#047857] text-white font-semibold text-sm transition flex items-center justify-center gap-2 shadow-lg cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create Student Account</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className={`text-center text-xs font-medium pt-2 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            Already registered?{' '}
            <Link to="/login" className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </main>

      <footer className="relative z-10 text-center py-4 text-xs text-slate-500">
        Campus+ Unified Institutional Ecosystem • Secured RBAC Portal
      </footer>
    </div>
  );
};

export default RegisterPage;
