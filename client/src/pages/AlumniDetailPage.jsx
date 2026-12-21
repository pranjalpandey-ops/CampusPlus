import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import {
  MapPin,
  Globe,
  ArrowLeft,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

const AlumniDetailPage = () => {
  const { id } = useParams();
  const [alumnus, setAlumnus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlumnus = async () => {
      try {
        const res = await api.get(`/alumni/${id}`);
        if (res.data.success) {
          setAlumnus(res.data.alumnus);
        }
      } catch (err) {
        console.warn('Alumni detail notice:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAlumnus();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!alumnus) {
    return (
      <div className="max-w-xl mx-auto py-20 text-center">
        <h3 className="text-lg font-bold">Alumni profile not found</h3>
        <Link to="/alumni" className="text-brand-600 font-bold mt-2 inline-block">Return to Alumni Directory</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link to="/alumni" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-brand-600 transition">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Alumni Directory</span>
      </Link>

      {/* Hero Card */}
      <div className="campus-card p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <img
              src={alumnus.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'}
              alt={alumnus.name}
              className="w-20 h-20 rounded-3xl object-cover ring-4 ring-brand-500/20 shadow-md"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900">{alumnus.name}</h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  Verified Alumni
                </span>
              </div>
              <p className="text-sm font-bold text-brand-600 mt-1">
                {alumnus.jobTitle} @ <strong className="text-slate-900">{alumnus.currentCompany}</strong>
              </p>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {alumnus.location}
                </span>
              </div>
            </div>
          </div>

          {alumnus.linkedinUrl && (
            <a
              href={alumnus.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="px-6 py-3 bg-[#111827] hover:bg-slate-800 text-white text-xs font-bold rounded-2xl transition shadow-sm flex items-center gap-2"
            >
              <Globe className="w-4 h-4 text-brand-300" />
              <span>View LinkedIn</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Academic Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Class Of</span>
            <span className="text-sm font-black text-slate-900 font-mono">{alumnus.graduationYear}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Branch</span>
            <span className="text-xs font-bold text-slate-900 truncate block">{alumnus.branch}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Location</span>
            <span className="text-xs font-bold text-slate-900 truncate block">{alumnus.location || 'Global'}</span>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50">
            <span className="text-[10px] font-bold text-slate-400 uppercase block">Placed At</span>
            <span className="text-xs font-bold text-brand-600 truncate block">{alumnus.currentCompany}</span>
          </div>
        </div>

        {/* Bio */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">About & Journey</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{alumnus.bio}</p>
        </div>

        {/* Technical Domain Expertise */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Technical Stack & Skills</h3>
          <div className="flex flex-wrap gap-2">
            {alumnus.skills?.map((sk, idx) => (
              <span key={idx} className="px-3 py-1 bg-brand-50 text-brand-700 text-xs font-bold rounded-xl font-mono">
                {sk}
              </span>
            ))}
          </div>
        </div>

        {/* Achievements */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Key Milestones & Honours</h3>
          <ul className="space-y-2">
            {alumnus.achievements?.map((ach, idx) => (
              <li key={idx} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>{ach}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AlumniDetailPage;
