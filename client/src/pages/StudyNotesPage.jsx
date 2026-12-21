import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import NotePreviewModal from '../components/NotePreviewModal';
import {
  FileText,
  Download,
  Search,
  BookOpen,
  UserCheck,
  ExternalLink,
  Calendar,
  Eye,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function StudyNotesPage() {
  const { addToast } = useNotifications();
  const { socket } = useSocket();

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [previewNote, setPreviewNote] = useState(null);

  const fetchNotes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/notes');
      if (res.data?.success) {
        setNotes(res.data.notes || []);
      }
    } catch {
      addToast('Unable to load study notes', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => fetchNotes();
    socket.on('notes:updated', onUpdate);
    return () => socket.off('notes:updated', onUpdate);
  }, [socket, fetchNotes]);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(notes.map((n) => n.subject).filter(Boolean)));
    return ['ALL', ...unique];
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (subjectFilter !== 'ALL' && n.subject !== subjectFilter) return false;
      if (!q) return true;
      return (
        (n.title || '').toLowerCase().includes(q) ||
        (n.subject || '').toLowerCase().includes(q) ||
        (n.department || '').toLowerCase().includes(q) ||
        (n.description || '').toLowerCase().includes(q) ||
        (n.facultyName || n.uploadedBy?.name || '').toLowerCase().includes(q)
      );
    });
  }, [notes, subjectFilter, searchQuery]);

  const handleDownload = async (note) => {
    if (!note.storedFileName && note.externalLink) {
      window.open(note.externalLink, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const res = await api.get(`/notes/${note._id}/download`, { responseType: 'blob' });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.setAttribute('download', note.fileName || 'study-note');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
      fetchNotes();
    } catch {
      addToast('Could not download file attachment', 'error');
    }
  };

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1600px] mx-auto space-y-6">
        {/* Header */}
        <section className="campus-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-emerald-500/25">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
              <BookOpen className="w-4 h-4" />
              <span>Academic Study Repository</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--heading)]">
              Faculty Lecture Notes & Guides
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Access course handouts, unit PDFs, slides, and exam study guides uploaded by campus faculty.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-xs font-mono text-[var(--heading)] shrink-0">
            Available Notes: <span className="font-bold text-[var(--accent-highlight)]">{notes.length}</span>
          </div>
        </section>

        {/* Search & Subject Filters */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {subjects.map((sub) => {
              const active = subjectFilter === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubjectFilter(sub)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--body-muted)] border border-[var(--glass-border)] hover:text-[var(--heading)]'
                  }`}
                >
                  {sub === 'ALL' ? 'All Subjects' : sub}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[var(--body-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, subject, faculty..."
              className="w-full pl-10 pr-4 py-2 rounded-full bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
            />
          </div>
        </section>

        {/* Notes Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flowstate-card h-48 animate-pulse" />
            ))}
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="flowstate-card p-12 text-center space-y-2">
            <FileText className="w-10 h-10 mx-auto text-[var(--body-muted)] opacity-60" />
            <h3 className="text-base font-semibold text-[var(--heading)]">No study notes available</h3>
            <p className="text-xs text-[var(--body-muted)]">
              Notes uploaded by faculty members will appear here instantly for download.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredNotes.map((note) => (
              <div
                key={note._id}
                className="flowstate-card p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-sky-500/15 text-sky-400 border border-sky-500/30 truncate max-w-[70%]">
                      {note.subject}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--body-muted)] shrink-0">
                      {note.semester || 'All'}
                    </span>
                  </div>

                  <h3 className="text-base font-semibold text-[var(--heading)] leading-snug">
                    {note.title}
                  </h3>

                  {note.description && (
                    <p className="text-xs text-[var(--body-muted)] line-clamp-3">{note.description}</p>
                  )}

                  <div className="pt-1 space-y-1 text-xs text-[var(--body-muted)]">
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />
                      <span>{note.facultyName || note.uploadedBy?.name || 'Faculty'}</span>
                      <span>·</span>
                      <span className="truncate">{note.department}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] font-mono">
                      <Calendar className="w-3 h-3" />
                      <span>{new Date(note.createdAt).toLocaleDateString('en-GB')}</span>
                      <span>·</span>
                      <span>{note.downloads || 0} downloads</span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--glass-border)] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-[var(--body-muted)] truncate">
                    {note.fileName
                      ? `${note.fileName}${note.fileSize ? ` (${formatBytes(note.fileSize)})` : ''}`
                      : 'External Resource'}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setPreviewNote(note)}
                      className="p-2 rounded-xl border border-[var(--glass-border)] text-[var(--heading)] hover:bg-[var(--glass-fill)] transition cursor-pointer"
                      title="Preview Document"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {note.externalLink && (
                      <a
                        href={note.externalLink}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl border border-[var(--glass-border)] text-[var(--heading)] hover:bg-[var(--glass-fill)] transition"
                        title="Open Link"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {note.storedFileName && (
                      <button
                        type="button"
                        onClick={() => handleDownload(note)}
                        className="flowstate-pill-btn h-8 px-3.5 text-xs gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <NotePreviewModal
        note={previewNote}
        onClose={() => setPreviewNote(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}
