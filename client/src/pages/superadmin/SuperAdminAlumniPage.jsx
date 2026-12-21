import React, { useState } from 'react';
import { GraduationCap, Globe, ExternalLink, CheckCircle, Search, Mail, Building2, UserCheck } from 'lucide-react';

export default function SuperAdminAlumniPage() {
  const [alumniList] = useState([
    {
      id: 'alumni-1',
      name: 'Rahul Sen',
      email: 'rahul.alumni@campusplus.edu',
      gradYear: 2021,
      degree: 'B.Tech Computer Science',
      company: 'Google',
      role: 'Staff Software Engineer',
      location: 'Bengaluru / San Francisco',
      linkedin: 'https://linkedin.com/in/rahulsen',
      verified: true
    },
    {
      id: 'alumni-2',
      name: 'Ananya Deshmukh',
      email: 'ananya.alumni@campusplus.edu',
      gradYear: 2020,
      degree: 'B.Tech Electrical & Electronics',
      company: 'Microsoft',
      role: 'Senior Product Manager',
      location: 'Hyderabad',
      linkedin: 'https://linkedin.com/in/ananyadeshmukh',
      verified: true
    },
    {
      id: 'alumni-3',
      name: 'Vikramaditya Iyer',
      email: 'vikram.alumni@campusplus.edu',
      gradYear: 2019,
      degree: 'MBA Finance & Analytics',
      company: 'Goldman Sachs',
      role: 'Vice President - Quant Strategy',
      location: 'Mumbai',
      linkedin: 'https://linkedin.com/in/viyer',
      verified: true
    }
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-emerald-400" />
            Verified Alumni Directory
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Review alumni registration, verified industry profiles, and global company placements.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase font-semibold">Verified Alumni</p>
          <p className="text-3xl font-bold text-emerald-400 mt-2">1,240</p>
          <p className="text-xs text-slate-500 mt-1">Across 85+ global companies</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase font-semibold">Featured Placements</p>
          <p className="text-3xl font-bold text-white mt-2">48</p>
          <p className="text-xs text-emerald-400 mt-1">Big Tech & Research Labs</p>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <p className="text-xs text-slate-400 uppercase font-semibold">Countries Represented</p>
          <p className="text-3xl font-bold text-cyan-400 mt-2">24</p>
          <p className="text-xs text-slate-500 mt-1">Global alumni presence</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {alumniList.map((alumni) => (
          <div key={alumni.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Verified Alumni
                </span>
                <span className="text-xs text-slate-500 font-mono">Class of {alumni.gradYear}</span>
              </div>

              <div className="mt-4">
                <h3 className="font-bold text-white text-lg">{alumni.name}</h3>
                <p className="text-xs text-emerald-400 font-medium flex items-center gap-1.5 mt-0.5">
                  <Building2 className="w-3.5 h-3.5" />
                  {alumni.role} at <strong>{alumni.company}</strong>
                </p>
                <p className="text-xs text-slate-400 mt-1">{alumni.degree}</p>
                <p className="text-xs text-slate-500 mt-0.5">{alumni.location}</p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
              <a
                href={alumni.linkedin}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
              >
                <Globe className="w-3.5 h-3.5" />
                LinkedIn Profile
              </a>
              <span className="text-xs text-slate-400">
                Active Mentees: <strong className="text-white">{alumni.activeMentees}</strong>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
