import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { useTheme } from '../context/ThemeContext';
import CampusLogo from '../components/CampusLogo';
import ThemeToggle from '../components/ThemeToggle';
import LanguageToggle from '../components/LanguageToggle';
import {
  Lock,
  Mail,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Zap,
} from 'lucide-react';

const DEMO_ROLES = [
  { roleKey: 'student', role: 'Student', placeholder: 'aarav.patel@campusplus.edu', dashboard: '/student/dashboard', email: 'aarav.patel@campusplus.edu' },
  { roleKey: 'teacher', role: 'Teacher', placeholder: 'prof.verma@campusplus.edu', dashboard: '/teacher/dashboard', email: 'prof.verma@campusplus.edu' },
  { roleKey: 'canteen_owner', role: 'Canteen Owner', placeholder: 'canteen.main@campusplus.edu', dashboard: '/canteen/dashboard', email: 'canteen.main@campusplus.edu', hasOutlets: true },
  { roleKey: 'librarian', role: 'Librarian', placeholder: 'library.admin@campusplus.edu', dashboard: '/librarian/dashboard', email: 'library.admin@campusplus.edu' },
  { roleKey: 'club_admin', role: 'Club Admin', placeholder: 'priya.sharma@campusplus.edu', dashboard: '/club/dashboard', email: 'priya.sharma@campusplus.edu' },
  { roleKey: 'super_admin', role: 'Super Admin', placeholder: 'admin@campusplus.edu', dashboard: '/super-admin/dashboard', email: 'admin@campusplus.edu' },
];

const CANTEEN_OUTLETS = [
  { name: 'Main', email: 'canteen.main@campusplus.edu' },
  { name: 'CCD', email: 'canteen.ccd@campusplus.edu' },
  { name: 'Juice', email: 'canteen.juice@campusplus.edu' },
  { name: 'Court', email: 'canteen.foodcourt@campusplus.edu' },
];

function AuthRingsCanvas({ isDark }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let rafId = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e) => {
      targetMouseX = (e.clientX / Math.max(width, 1) - 0.5) * 2;
      targetMouseY = (e.clientY / Math.max(height, 1) - 0.5) * 2;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove);
    resize();

    const project = (x, y, z, fov) => {
      const scale = fov / (fov + z);
      return {
        x: width * 0.5 + x * scale,
        y: height * 0.5 + y * scale,
        scale,
        z,
      };
    };

    const rotatePoint = (p, rx, ry, rz) => {
      let { x, y, z } = p;
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;
      y = y1;
      z = z1;

      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x2 = x * cosY + z * sinY;
      const z2 = -x * sinY + z * cosY;
      x = x2;
      z = z2;

      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      const x3 = x * cosZ - y * sinZ;
      const y3 = x * sinZ + y * cosZ;
      return { x: x3, y: y3, z };
    };

    const rings = [
      { radius: 340, tubeSegments: 72, cx: -320, cy: -110, cz: 180, rx: 0.7, ry: 0.4, rz: 0.1, sx: 0.0022, sy: 0.0031, sz: 0.0014, colorA: isDark ? '56, 189, 248' : '0, 102, 138', colorB: isDark ? '168, 85, 247' : '129, 39, 207', lineWidth: 16 },
      { radius: 280, tubeSegments: 64, cx: 360, cy: 130, cz: 120, rx: -0.5, ry: 0.9, rz: 0.2, sx: -0.0026, sy: 0.0019, sz: 0.0018, colorA: isDark ? '168, 85, 247' : '129, 39, 207', colorB: isDark ? '56, 189, 248' : '0, 102, 138', lineWidth: 14 },
      { radius: 210, tubeSegments: 56, cx: 310, cy: -190, cz: 260, rx: 1.1, ry: -0.3, rz: 0.6, sx: 0.0018, sy: -0.0025, sz: 0.0021, colorA: isDark ? '142, 213, 255' : '56, 189, 248', colorB: isDark ? '221, 183, 255' : '156, 72, 234', lineWidth: 10 },
    ];

    const particles = Array.from({ length: 65 }, (_, i) => ({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1100,
      z: Math.random() * 800,
      r: 1.2 + Math.random() * 2.4,
      speed: 0.6 + Math.random() * 1.1,
      hue: i % 2 === 0 ? (isDark ? '56, 189, 248' : '0, 102, 138') : (isDark ? '168, 85, 247' : '129, 39, 207'),
    }));

    let time = 0;
    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      mouseX += (targetMouseX - mouseX) * 0.04;
      mouseY += (targetMouseY - mouseY) * 0.04;

      const fov = 720;

      for (let i = 0; i < particles.length; i++) {
        const pt = particles[i];
        if (!prefersReducedMotion) {
          pt.z -= pt.speed;
          if (pt.z < -220) pt.z = 780;
        }
        const p = project(pt.x - mouseX * 45, pt.y - mouseY * 35, pt.z, fov);
        if (p.scale > 0) {
          const alpha = Math.max(0, Math.min(isDark ? 0.65 : 0.35, (1 - pt.z / 800) * (isDark ? 0.65 : 0.35)));
          ctx.beginPath();
          ctx.arc(p.x, p.y, pt.r * p.scale, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${pt.hue}, ${alpha.toFixed(3)})`;
          ctx.fill();
        }
      }

      for (let r = 0; r < rings.length; r++) {
        const ring = rings[r];
        if (!prefersReducedMotion) {
          ring.rx += ring.sx;
          ring.ry += ring.sy;
          ring.rz += ring.sz;
        }
        const floatY = prefersReducedMotion ? 0 : Math.sin(time * 0.015 + r * 2.1) * 18;
        const pts = [];
        for (let s = 0; s <= ring.tubeSegments; s++) {
          const theta = (s / ring.tubeSegments) * Math.PI * 2;
          const local = {
            x: Math.cos(theta) * ring.radius,
            y: Math.sin(theta) * ring.radius,
            z: Math.sin(theta * 2) * 34,
          };
          const rot = rotatePoint(local, ring.rx + mouseY * 0.18, ring.ry + mouseX * 0.18, ring.rz);
          pts.push(project(rot.x + ring.cx - mouseX * 30, rot.y + ring.cy + floatY - mouseY * 22, rot.z + ring.cz, fov));
        }

        for (let s = 0; s < ring.tubeSegments; s++) {
          const a = pts[s];
          const b = pts[s + 1];
          if (a.scale <= 0 || b.scale <= 0) continue;
          const t = (Math.sin((s / ring.tubeSegments) * Math.PI * 2 + time * 0.02) + 1) * 0.5;
          const baseOpacity = isDark ? 0.42 : 0.24;
          const depthAlpha = Math.max(0.06, Math.min(0.45, ((a.scale + b.scale) * 0.5) * baseOpacity));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1.5, ring.lineWidth * ((a.scale + b.scale) * 0.5));
          ctx.strokeStyle =
            t > 0.5
              ? `rgba(${ring.colorA}, ${depthAlpha.toFixed(3)})`
              : `rgba(${ring.colorB}, ${depthAlpha.toFixed(3)})`;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineWidth = Math.max(0.75, 1.8 * ((a.scale + b.scale) * 0.5));
          ctx.strokeStyle = isDark
            ? `rgba(255, 255, 255, ${(depthAlpha * 0.65).toFixed(3)})`
            : `rgba(255, 255, 255, ${(depthAlpha * 0.8).toFixed(3)})`;
          ctx.stroke();
        }
      }

      time += 1;
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [isDark]);

  return (
    <div
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden ${
        isDark ? 'bg-[#0B0D18]' : 'bg-[#FBF8FF]'
      }`}
    >
      {/* Subtle 3D ribbon gradient ambient glow matching frosted torus aesthetic */}
      <div
        className="absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(60% 55% at 22% 24%, rgba(56, 189, 248, 0.16), transparent 70%), radial-gradient(55% 55% at 80% 72%, rgba(168, 85, 247, 0.18), transparent 72%)'
            : 'radial-gradient(60% 55% at 22% 24%, rgba(56, 189, 248, 0.18), transparent 70%), radial-gradient(55% 55% at 80% 72%, rgba(156, 72, 234, 0.14), transparent 72%)',
        }}
      />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" aria-hidden="true" />
      <div className={`absolute inset-0 ${isDark ? 'bg-[#0B0D18]/45' : 'bg-[#FBF8FF]/30'}`} />
    </div>
  );
}

const LoginPage = () => {
  const { login, switchDemoRole } = useAuth();
  const { addToast } = useNotifications();
  const { isDark } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const getDashboardForRole = (role) => {
    switch (role) {
      case 'student':
        return '/student/dashboard';
      case 'teacher':
        return '/teacher/dashboard';
      case 'canteen_owner':
        return '/canteen/dashboard';
      case 'librarian':
        return '/librarian/dashboard';
      case 'club_admin':
        return '/club/dashboard';
      case 'super_admin':
      case 'admin':
        return '/super-admin/dashboard';
      default:
        return '/';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError('');

    try {
      const res = await login(email, password);
      if (res?.success) {
        addToast(`Welcome back, ${res.user.name}!`, 'success');
        const target = location.state?.from?.pathname || getDashboardForRole(res.user.role);
        navigate(target, { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (roleKey, targetEmail, dashboardRoute, label) => {
    if (loading) return;
    setLoading(true);
    setError('');
    setEmail(targetEmail);
    try {
      const res = await switchDemoRole(roleKey, targetEmail);
      if (res?.success) {
        addToast(`Signed in as ${res.user.name} (${label})`, 'success');
        navigate(dashboardRoute || getDashboardForRole(res.user.role), { replace: true });
      } else {
        setError(res?.message || 'Demo login failed');
      }
    } catch (err) {
      setError('Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const isStudentTab = activeTab === 'student';

  return (
    <div
      className={`relative min-h-screen w-full flex flex-col justify-between overflow-x-clip ${
        isDark ? 'text-[#E1E1F2]' : 'text-[#191B26]'
      }`}
    >
      {/* 3D Animated Glowing Glass Rings & Particles Backdrop */}
      <AuthRingsCanvas isDark={isDark} />

      {/* Minimal Auth Header */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between gap-4">
        <Link
          to="/"
          className={`inline-flex items-center gap-2.5 transition-colors ${
            isDark ? 'text-[#E8EAF6] hover:text-[#8ED5FF]' : 'text-[#191B26] hover:text-[#00668A]'
          }`}
        >
          <CampusLogo className="w-8 h-8" />
          <span className="text-xl font-semibold tracking-tight">Campus+</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <LanguageToggle />
          <ThemeToggle />
          <Link
            to="/"
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full backdrop-blur-md border text-xs sm:text-sm font-medium transition-colors ${
              isDark
                ? 'bg-[#141726]/80 border-[#32374D] text-[#BDC8D1] hover:text-[#E8EAF6] hover:bg-[#1A1D2E]'
                : 'bg-white/80 border-[#BDC8D1] text-[#3E484F] hover:text-[#191B26] hover:bg-[#EDECFD]'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Centered Elevated Auth Card */}
      <main className="relative z-10 w-full flex-1 flex items-center justify-center px-4 py-6 sm:py-8">
        <article
          className={`w-full max-w-lg rounded-[24px] backdrop-blur-xl border p-6 sm:p-8 shadow-2xl flex flex-col gap-5 ${
            isDark
              ? 'bg-[#141726]/90 border-[#32374D]'
              : 'bg-white/90 border-[#BDC8D1]'
          }`}
        >
          {/* Card Header */}
          <header className="flex flex-col gap-1.5 text-center items-center">
            <CampusLogo className="w-12 h-12 mb-1 shadow-lg shadow-cyan-500/20" />
            <h1 className={`text-2xl sm:text-3xl font-semibold tracking-tight ${isDark ? 'text-[#E8EAF6]' : 'text-[#191B26]'}`}>
              Sign in to Campus+
            </h1>
            <p className={`text-sm max-w-sm ${isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'}`}>
              Access your academics, dining balance, events, and campus clubs.
            </p>
          </header>

          {/* Student / Admin & Faculty Switcher */}
          <div
            role="tablist"
            aria-label="Account role mode"
            className={`grid grid-cols-2 gap-1 p-1 rounded-full border ${
              isDark
                ? 'bg-[#080A12] border-[#32374D]'
                : 'bg-[#F3F2FF] border-[#BDC8D1]'
            }`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={isStudentTab}
              onClick={() => {
                setActiveTab('student');
                setEmail('');
                setError('');
              }}
              className={`py-2 px-4 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                isStudentTab
                  ? isDark
                    ? 'bg-[#22263A] text-[#E8EAF6]'
                    : 'bg-white text-[#191B26] shadow-xs'
                  : isDark
                  ? 'text-[#BDC8D1] hover:text-[#E8EAF6]'
                  : 'text-[#3E484F] hover:text-[#191B26]'
              }`}
            >
              Student
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isStudentTab}
              onClick={() => {
                setActiveTab('staff');
                setEmail('');
                setError('');
              }}
              className={`py-2 px-4 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                !isStudentTab
                  ? isDark
                    ? 'bg-[#22263A] text-[#E8EAF6]'
                    : 'bg-white text-[#191B26] shadow-xs'
                  : isDark
                  ? 'text-[#BDC8D1] hover:text-[#E8EAF6]'
                  : 'text-[#3E484F] hover:text-[#191B26]'
              }`}
            >
              Faculty &amp; Admins
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-400 text-xs sm:text-sm font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Sign-In Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 w-full">
              <span className={`text-xs font-medium ${isDark ? 'text-[#E8EAF6]' : 'text-[#191B26]'}`}>
                University Email
              </span>
              <div className="relative flex items-center">
                <Mail className={`w-4 h-4 absolute left-3.5 pointer-events-none ${isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'}`} />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isStudentTab ? 'aarav.patel@campusplus.edu' : 'prof.verma@campusplus.edu'}
                  className={`w-full pl-10 pr-4 py-2.5 rounded-[12px] border text-sm transition-colors focus:outline-none ${
                    isDark
                      ? 'bg-[#080A12] border-[#32374D] text-[#E8EAF6] placeholder:text-[#87929A] focus:border-[#8ED5FF] focus:ring-1 focus:ring-[#8ED5FF]'
                      : 'bg-white border-[#BDC8D1] text-[#191B26] placeholder:text-[#6E7980] focus:border-[#00668A] focus:ring-1 focus:ring-[#00668A]'
                  }`}
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5 w-full">
              <span className={`text-xs font-medium ${isDark ? 'text-[#E8EAF6]' : 'text-[#191B26]'}`}>
                Password
              </span>
              <div className="relative flex items-center">
                <Lock className={`w-4 h-4 absolute left-3.5 pointer-events-none ${isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'}`} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full pl-10 pr-12 py-2.5 rounded-[12px] border text-sm transition-colors focus:outline-none ${
                    isDark
                      ? 'bg-[#080A12] border-[#32374D] text-[#E8EAF6] placeholder:text-[#87929A] focus:border-[#8ED5FF] focus:ring-1 focus:ring-[#8ED5FF]'
                      : 'bg-white border-[#BDC8D1] text-[#191B26] placeholder:text-[#6E7980] focus:border-[#00668A] focus:ring-1 focus:ring-[#00668A]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className={`absolute right-2 w-8 h-8 rounded-full inline-flex items-center justify-center transition-colors cursor-pointer ${
                    isDark
                      ? 'text-[#BDC8D1] hover:text-[#E8EAF6] hover:bg-[#22263A]'
                      : 'text-[#3E484F] hover:text-[#191B26] hover:bg-[#E7E7F7]'
                  }`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {/* Remember & Forgot */}
            <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepSignedIn}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="w-4 h-4 rounded-sm accent-[#38BDF8]"
                />
                <span className={isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'}>Keep me signed in</span>
              </label>
              <Link
                to="/forgot-password"
                className={`font-semibold hover:underline ${isDark ? 'text-[#8ED5FF]' : 'text-[#00668A]'}`}
              >
                Forgot password?
              </Link>
            </div>

            {/* Primary Cyan Pill CTA */}
            <button
              type="submit"
              disabled={loading}
              className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full text-sm font-semibold transition-all cursor-pointer active:scale-[0.99] disabled:opacity-60 ${
                isDark
                  ? 'bg-[#8ED5FF] text-[#00354A] hover:bg-[#38BDF8]'
                  : 'bg-[#00668A] text-white hover:bg-[#004965]'
              }`}
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In to Campus+</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3">
            <div className={`h-px flex-1 ${isDark ? 'bg-[#32374D]' : 'bg-[#BDC8D1]'}`} />
            <span className={`text-xs font-medium inline-flex items-center gap-1 ${isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'}`}>
              <Zap className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>1-click demo dashboards</span>
            </span>
            <div className={`h-px flex-1 ${isDark ? 'bg-[#32374D]' : 'bg-[#BDC8D1]'}`} />
          </div>

          {/* Compact 6-Role 1-Click Demo Switcher */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ROLES.map((ar) => (
                <button
                  key={ar.roleKey}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin(ar.roleKey, ar.email, ar.dashboard, ar.role)}
                  className={`px-3 py-2 rounded-full border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                    isDark
                      ? 'bg-[#22263A] hover:bg-[#2C3047] text-[#E8EAF6] border-[#32374D]'
                      : 'bg-[#EDECFD] hover:bg-[#E1E1F2] text-[#191B26] border-[#BDC8D1]'
                  }`}
                >
                  {ar.role}
                </button>
              ))}
            </div>

            {/* Canteen Outlet Direct Demo Chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-mono">
              <span className={isDark ? 'text-[#87929A]' : 'text-[#6E7980]'}>Canteens:</span>
              {CANTEEN_OUTLETS.map((outlet) => (
                <button
                  key={outlet.email}
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    handleDemoLogin('canteen_owner', outlet.email, '/canteen/dashboard', `Canteen (${outlet.name})`)
                  }
                  className={`px-2.5 py-0.5 rounded-full border transition-colors cursor-pointer ${
                    isDark
                      ? 'border-[#32374D] text-[#BDC8D1] hover:text-[#8ED5FF] hover:border-[#8ED5FF]'
                      : 'border-[#BDC8D1] text-[#3E484F] hover:text-[#00668A] hover:border-[#00668A]'
                  }`}
                >
                  {outlet.name}
                </button>
              ))}
            </div>
          </div>

          {/* Footer Help Link */}
          <p className={`text-center text-xs sm:text-sm ${isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'}`}>
            Need campus access?{' '}
            <Link
              to="/register"
              className={`font-semibold hover:underline ${isDark ? 'text-[#8ED5FF]' : 'text-[#00668A]'}`}
            >
              Create Account
            </Link>
          </p>
        </article>
      </main>

      {/* Minimal Footer */}
      <footer
        className={`relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs ${
          isDark ? 'text-[#BDC8D1]' : 'text-[#3E484F]'
        }`}
      >
        <span className="font-medium">Campus+ Digital Ecosystem</span>
        <span className="font-mono">v2.4 · 6 Role Portals</span>
      </footer>
    </div>
  );
};

export default LoginPage;
