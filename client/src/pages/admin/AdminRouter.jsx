import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BookOpen, UtensilsCrossed, Users, ShieldAlert, ArrowRight, ShieldCheck } from 'lucide-react';

const AdminRouter = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Automatic smart route redirection based on role
  if (user.role === 'librarian') {
    return <Navigate to="/admin/library" replace />;
  }
  if (user.role === 'canteen_owner') {
    return <Navigate to="/admin/canteen" replace />;
  }
  if (user.role === 'club_admin') {
    return <Navigate to="/admin/clubs" replace />;
  }

  // If user is super admin (`admin`), allow viewing the Admin Master Directory or default to Super Admin Portal
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold uppercase mb-3">
            <ShieldCheck className="w-4 h-4" />
            Super Admin Node Directory
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Campus+ Admin Portals</h1>
          <p className="text-slate-400 mt-2">Access isolated, specialized administration portals for each department.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Super Admin Control */}
          <Link
            to="/admin/super"
            className="group bg-slate-900/70 border border-rose-500/30 hover:border-rose-500 rounded-3xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-rose-950/40 relative overflow-hidden"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 flex items-center justify-center text-rose-400 mb-4 group-hover:scale-110 transition-transform">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-black text-white group-hover:text-rose-400 transition-colors">Super Admin Center</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Broadcast campus-wide announcements with auto-notification dispatch, inspect campus statistics, and oversee user roles.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-rose-400">
              Open Super Portal <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Librarian Portal */}
          <Link
            to="/admin/library"
            className="group bg-slate-900/70 border border-blue-500/30 hover:border-blue-500 rounded-3xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-blue-950/40 relative overflow-hidden"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-500/20 flex items-center justify-center text-blue-400 mb-4 group-hover:scale-110 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-black text-white group-hover:text-blue-400 transition-colors">Librarian Operations</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Manage book inventory with shelf locations, track student issued records, fine calculations for overdues, broadcast library operating timings, and college research papers.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-blue-400">
              Open Library Admin <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Canteen Portal */}
          <Link
            to="/admin/canteen"
            className="group bg-slate-900/70 border border-orange-500/30 hover:border-orange-500 rounded-3xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-orange-950/40 relative overflow-hidden"
          >
            <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-400 mb-4 group-hover:scale-110 transition-transform">
              <UtensilsCrossed className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-black text-white group-hover:text-orange-400 transition-colors">Canteen Partner Operations</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Verify customer orders with 4-digit token validation codes (`ACP-XXXX`), inspect transaction IDs and amounts, toggle in-stock availability, and curate daily specials.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-orange-400">
              Open Canteen Admin <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>

          {/* Club Admin Portal */}
          <Link
            to="/admin/clubs"
            className="group bg-slate-900/70 border border-violet-500/30 hover:border-violet-500 rounded-3xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-violet-950/40 relative overflow-hidden"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-500/20 flex items-center justify-center text-violet-400 mb-4 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-black text-white group-hover:text-violet-400 transition-colors">Club Governance & Roster</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Assign and revoke student sub-admins/core coordinators, and govern membership recruitment status toggles.
            </p>
            <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-violet-400">
              Open Club Admin <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminRouter;
