import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import {
  FileText,
  Plus,
  Search,
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Trash2,
  Bookmark,
  ArrowLeftRight
} from 'lucide-react';

const JournalsPage = () => {
  const [journals, setJournals] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [issueJournalTarget, setIssueJournalTarget] = useState(null);
  const [borrowerInput, setBorrowerInput] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const [form, setForm] = useState({
    journalName: '',
    issn: '',
    publisher: 'IEEE Computer Society',
    volume: 'Vol. 46',
    issue: 'Issue 8',
    publicationDate: 'August 2024',
    section: 'Research',
    availableCopies: 2,
    issuedCopies: 0,
    doiUrl: '',
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchJournals = async () => {
    try {
      setLoading(true);
      const res = await api.get('/library/journals');
      if (res.data.success) {
        setJournals(res.data.journals || []);
      }
    } catch (err) {
      console.warn('Journals load notice:', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJournals();
  }, []);

  const handleSaveJournal = async (e) => {
    e.preventDefault();
    try {
      await api.post('/library/journals', form);
      showToast('New college research journal record added!');
      setModalOpen(false);
      fetchJournals();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save journal');
    }
  };

  const handleIssueJournal = async (e) => {
    e.preventDefault();
    if (!issueJournalTarget || !borrowerInput.trim()) return;
    try {
      const payload = borrowerInput.includes('@')
        ? { email: borrowerInput.trim() }
        : { enrollmentNo: borrowerInput.trim() };
      const res = await api.post(`/library/journals/${issueJournalTarget._id}/issue`, payload);
      if (res.data.success) {
        showToast('Journal issued & student notified!');
        setIssueJournalTarget(null);
        setBorrowerInput('');
        fetchJournals();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to issue journal');
    }
  };

  const handleReturnJournal = async (id) => {
    try {
      const res = await api.post(`/library/journals/${id}/return`);
      if (res.data.success) {
        showToast('Journal returned to archive');
        fetchJournals();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to return journal');
    }
  };

  const handleDeleteJournal = async (id) => {
    if (!window.confirm('Delete this journal archive record?')) return;
    try {
      await api.delete(`/library/journals/${id}`);
      showToast('Journal archive record deleted');
      fetchJournals();
    } catch (err) {
      showToast('Failed to delete journal');
    }
  };

  const filtered = journals.filter((j) => {
    const title = j.title || j.journalName || '';
    return (
      !searchTerm ||
      title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.issn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.publisher?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toastMsg}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase mb-2">
            <Bookmark className="w-3.5 h-3.5" />
            Peer-Reviewed Periodicals & Research
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            College Research Journals Repository
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Maintain research volumes, IEEE/ACM conference periodicals, ISSN indexes, and faculty reference holdings.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-emerald-900/30 flex items-center gap-2 text-xs sm:text-sm cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Archive Journal Volume
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search journal name, ISSN, publisher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Journals Table */}
      <div className="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="p-4">Journal Name & ISSN</th>
                <th className="p-4">Publisher</th>
                <th className="p-4">Volume & Issue</th>
                <th className="p-4">Publication Date</th>
                <th className="p-4">Section</th>
                <th className="p-4">Copies (Avail / Issued)</th>
                <th className="p-4">Current Holder</th>
                <th className="p-4">DOI Link</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-slate-500">
                    No research journal holdings recorded.
                  </td>
                </tr>
              ) : (
                filtered.map((j) => {
                  const jTitle = j.title || j.journalName || 'Academic Journal';
                  const jPubDate = j.publicationDate || j.publicationYear || '2026';
                  const availCount = j.availableCopies ?? (j.isAvailable !== false ? 1 : 0);
                  const issuedCount = j.issuedCopies ?? j.issuedCount ?? 0;
                  const doiHref = j.doiUrl || (j.doi ? (j.doi.startsWith('http') ? j.doi : `https://doi.org/${j.doi}`) : '');
                  return (
                  <tr key={j._id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 max-w-sm">
                      <div className="font-bold text-white text-sm leading-snug">{jTitle}</div>
                      <div className="font-mono text-emerald-400 text-[11px] font-bold">ISSN: {j.issn}</div>
                    </td>

                    <td className="p-4 font-medium text-slate-300">{j.publisher}</td>

                    <td className="p-4 font-mono">
                      <span className="text-white font-bold">{j.volume}</span>{j.issue ? ` • ${j.issue}` : ''}
                    </td>

                    <td className="p-4 text-slate-400 font-mono">{jPubDate}</td>

                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 font-semibold">
                        {j.section || 'Research'}
                      </span>
                    </td>

                    <td className="p-4 font-mono">
                      <span className="text-emerald-400 font-bold">{availCount} avail</span> /{' '}
                      <span className="text-indigo-400 font-bold">{issuedCount} issued</span>
                    </td>

                    <td className="p-4 text-xs">
                      {j.currentHolder ? (
                        <div>
                          <div className="font-bold text-white">{j.currentHolder.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">{j.currentHolder.enrollmentNo}</div>
                        </div>
                      ) : (
                        <span className="text-slate-500">On Shelf</span>
                      )}
                    </td>

                    <td className="p-4">
                      {doiHref ? (
                        <a
                          href={doiHref}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-blue-400 hover:underline font-bold"
                        >
                          <span>DOI Link</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-600">N/A</span>
                      )}
                    </td>

                    <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                      {availCount > 0 && (
                        <button
                          onClick={() => setIssueJournalTarget(j)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Issue
                        </button>
                      )}
                      {(issuedCount > 0 || j.currentHolder) && (
                        <button
                          onClick={() => handleReturnJournal(j._id)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] cursor-pointer"
                        >
                          Return
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteJournal(j._id)}
                        className="p-1.5 rounded-lg bg-rose-950/30 text-rose-400 hover:bg-rose-900/50 transition cursor-pointer align-middle"
                        title="Delete Journal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Journal Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              Archive New Research Journal
            </h3>

            <form onSubmit={handleSaveJournal} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Journal Full Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. IEEE Transactions on Software Engineering"
                  value={form.journalName}
                  onChange={(e) => setForm({ ...form, journalName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">ISSN Code</label>
                  <input
                    type="text"
                    required
                    placeholder="0098-5589"
                    value={form.issn}
                    onChange={(e) => setForm({ ...form, issn: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white font-mono focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Publisher</label>
                  <input
                    type="text"
                    value={form.publisher}
                    onChange={(e) => setForm({ ...form, publisher: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Volume</label>
                  <input
                    type="text"
                    placeholder="Vol. 50"
                    value={form.volume}
                    onChange={(e) => setForm({ ...form, volume: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Issue</label>
                  <input
                    type="text"
                    placeholder="Issue 4"
                    value={form.issue}
                    onChange={(e) => setForm({ ...form, issue: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Publication Date</label>
                  <input
                    type="text"
                    placeholder="October 2024"
                    value={form.publicationDate}
                    onChange={(e) => setForm({ ...form, publicationDate: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Available Copies</label>
                  <input
                    type="number"
                    min={1}
                    value={form.availableCopies}
                    onChange={(e) => setForm({ ...form, availableCopies: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">DOI Online Link</label>
                <input
                  type="url"
                  placeholder="https://doi.org/10.1109/TSE..."
                  value={form.doiUrl}
                  onChange={(e) => setForm({ ...form, doiUrl: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-emerald-900/30 cursor-pointer"
                >
                  Save Journal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {issueJournalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <form onSubmit={handleIssueJournal} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-emerald-400" />
              Issue Journal: {issueJournalTarget.title || issueJournalTarget.journalName}
            </h3>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">
                Student / Faculty Roll No or Email
              </label>
              <input
                required
                value={borrowerInput}
                onChange={(e) => setBorrowerInput(e.target.value)}
                placeholder="e.g. 2024CS001 or teacher@campus.edu"
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIssueJournalTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white"
              >
                Confirm Issue
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default JournalsPage;
