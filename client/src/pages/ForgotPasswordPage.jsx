import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import CampusLogo from '../components/CampusLogo';
import ThemeToggle from '../components/ThemeToggle';

const ForgotPasswordPage = () => {
  const { isDark } = useTheme();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div
      className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden ${
        isDark ? 'bg-[#0B0D18] text-[#E1E1F2]' : 'bg-[#F8F7F2] text-slate-900'
      }`}
    >
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(60% 55% at 25% 24%, rgba(56, 189, 248, 0.14), transparent 70%), radial-gradient(55% 55% at 80% 72%, rgba(168, 85, 247, 0.14), transparent 72%)'
            : 'radial-gradient(60% 55% at 25% 24%, rgba(5, 150, 105, 0.12), transparent 70%), radial-gradient(55% 55% at 80% 72%, rgba(56, 189, 248, 0.12), transparent 72%)',
        }}
      />

      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <CampusLogo showTagline={false} />
        </Link>
        <div className="flex items-center gap-2">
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

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div
          className={`w-full max-w-md rounded-2xl backdrop-blur-xl border p-6 sm:p-8 shadow-2xl space-y-5 ${
            isDark
              ? 'bg-[#141726]/90 border-[#32374D]'
              : 'bg-white/95 border-slate-200 shadow-slate-200/70'
          }`}
        >
          <div className="text-center space-y-1.5">
            <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Reset Password
            </h1>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Enter your college email address to request a reset link from Campus+ IT.
            </p>
          </div>

          {submitted ? (
            <div className="text-center space-y-3 py-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h2 className={`text-base font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                Reset Request Recorded
              </h2>
              <p className={`text-xs max-w-xs mx-auto leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                If <strong className={isDark ? 'text-white' : 'text-slate-900'}>{email}</strong> is registered, please contact Super Admin or IT helpdesk if self-service mail relay is offline.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#059669] hover:bg-[#047857] text-white text-xs font-bold mt-2 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Sign In</span>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={`block text-xs font-semibold mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                  College Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@campusplus.edu"
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm border outline-none transition-colors ${
                      isDark
                        ? 'bg-[#141726]/90 border-[#32374D] text-[#E8EAF6] placeholder-[#87929A] focus:border-[#059669]'
                        : 'bg-white border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-600'
                    }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-full bg-[#059669] hover:bg-[#047857] text-white text-sm font-semibold transition flex items-center justify-center gap-2 shadow-lg cursor-pointer"
              >
                <span>Request Password Reset</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className={`pt-3 border-t text-center ${isDark ? 'border-[#32374D]' : 'border-slate-200'}`}>
            <Link
              to="/login"
              className={`text-xs font-semibold inline-flex items-center gap-1 hover:underline ${
                isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Sign In</span>
            </Link>
          </div>
        </div>
      </main>

      <footer className="relative z-10 text-center py-4 text-xs text-slate-500">
        Campus+ Unified Institutional Ecosystem
      </footer>
    </div>
  );
};

export default ForgotPasswordPage;
