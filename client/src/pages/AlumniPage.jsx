import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import {
  Search,
  Briefcase,
  Globe,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

const AlumniPage = () => {
  const [alumni, setAlumni] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('All');
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [selectedCompany, setSelectedCompany] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchAlumni = async () => {
    try {
      const res = await api.get(
        `/alumni?search=${encodeURIComponent(searchQuery)}&year=${encodeURIComponent(selectedYear)}&branch=${encodeURIComponent(selectedBranch)}&company=${encodeURIComponent(selectedCompany)}`
      );
      if (res.data.success) {
        setAlumni(res.data.alumni);
      }
    } catch (err) {
      console.warn('Alumni fetch error:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlumni();
  }, [searchQuery, selectedYear, selectedBranch, selectedCompany]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-brand-700 uppercase tracking-wider block mb-1">
            GLOBAL ALUMNI ECOSYSTEM
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
            Campus+ Alumni Network
          </h1>
          <p className="text-slate-600 text-sm mt-1">
            Explore verified alumni placed at Google, DeepMind, Apple, Microsoft, Stripe, and leading research hubs worldwide.
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="campus-card p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search alumni by name, company placed, role, or tech skills..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Graduation Year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
            >
              <option value="All">All Years (2019 - 2024)</option>
              <option value="2023">Class of 2023</option>
              <option value="2022">Class of 2022</option>
              <option value="2021">Class of 2021</option>
              <option value="2020">Class of 2020</option>
              <option value="2019">Class of 2019</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Department / Branch
            </label>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
            >
              <option value="All">All Departments</option>
              <option value="Computer">Computer Science & Eng.</option>
              <option value="Information">Information Technology</option>
              <option value="Electronics">Electronics & Comm.</option>
              <option value="Data">Data Science & AI</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">
              Placed Company
            </label>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-semibold text-slate-800"
            >
              <option value="All">All Companies</option>
              <option value="Google">Google</option>
              <option value="Microsoft">Microsoft</option>
              <option value="Stripe">Stripe</option>
              <option value="DeepMind">DeepMind</option>
              <option value="Apple">Apple</option>
              <option value="Amazon">Amazon AWS</option>
            </select>
          </div>
        </div>
      </div>

      {/* Alumni Cards Grid */}
      {loading ? (
        <div className="min-h-[30vh] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : alumni.length === 0 ? (
        <div className="campus-card p-10 text-center text-sm text-slate-500 font-medium">
          No alumni profiles matched your current filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {alumni.map((alum) => (
            <div
              key={alum._id}
              className="campus-card p-6 flex flex-col justify-between space-y-4 group hover:border-brand-500/40 hover:shadow-lg transition-all"
            >
              <div className="space-y-4">
                {/* Profile Top Row */}
                <div className="flex items-start gap-4">
                  <img
                    src={alum.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'}
                    alt={alum.name}
                    className="w-14 h-14 rounded-2xl object-cover ring-2 ring-brand-500/20 shadow-sm shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-base font-bold text-slate-900 truncate">
                        {alum.name}
                      </h3>
                      {alum.isFeatured && (
                        <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" title="Featured Alumni" />
                      )}
                    </div>

                    {/* Company Placed Badge */}
                    <div className="inline-flex items-center gap-1.5 mt-0.5 px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200 text-xs font-bold">
                      <Briefcase className="w-3 h-3 text-brand-600" />
                      <span>{alum.currentCompany}</span>
                    </div>

                    <p className="text-xs font-semibold text-slate-700 mt-1 truncate">
                      {alum.jobTitle}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                      {alum.branch} • Class of {alum.graduationYear}
                    </p>
                  </div>
                </div>

                {/* LinkedIn & Links */}
                {alum.linkedinUrl && (
                  <div className="flex items-center gap-2 text-xs">
                    <a
                      href={alum.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#0a66c2] hover:underline font-bold text-[11px]"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>LinkedIn Profile</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}

                {/* Bio */}
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {alum.bio}
                </p>

                {/* Skills Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {alum.skills?.slice(0, 3).map((skill, sIdx) => (
                    <span
                      key={sIdx}
                      className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 text-slate-700 font-mono"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <Link
                  to={`/alumni/${alum._id}`}
                  className="text-xs font-bold text-slate-700 hover:text-brand-600 transition flex items-center gap-1"
                >
                  <span>View Journey</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>

                {alum.linkedinUrl && (
                  <a
                    href={alum.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3 h-3 text-brand-300" />
                    <span>Connect</span>
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlumniPage;
