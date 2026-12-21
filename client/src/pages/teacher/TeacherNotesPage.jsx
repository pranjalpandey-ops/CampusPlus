import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';
import NotePreviewModal from '../../components/NotePreviewModal';
import {
  FileUp,
  FileText,
  Download,
  Trash2,
  Search,
  BookOpen,
  Users,
  Link as LinkIcon,
  X,
  UploadCloud,
  Eye,
} from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function TeacherNotesPage() {
  const { user } = useAuth();
  const { addToast } = useNotifications();
  const { socket } = useSocket();
  const fileInputRef = useRef(null);

  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewNote, setPreviewNote] = useState(null);
  const [viewScope, setViewScope] = useState('MINE');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);

  const [form, setForm] = useState({
    title: '',
    subject: '',
    department: user?.branch || 'Computer Science & Engineering',
    semester: 'Sem 5',
    externalLink: '',
    description: '',
  });

  const loadNotes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/notes');
      if (res.data?.success) {
        setNotes(res.data.notes || []);
      }
    } catch {
      addToast('Could not load study notes repository', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => loadNotes();
    socket.on('notes:updated', onUpdate);
    return () => socket.off('notes:updated', onUpdate);
  }, [socket, loadNotes]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > 20 * 1024 * 1024) {
      addToast('File must be 20 MB or smaller', 'error');
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadNote = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.subject.trim() || submitting) return;
    if (!selectedFile && !form.externalLink.trim()) {
      addToast('Please attach a document file or provide a resource URL.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      setUploadProgress(0);
      const data = new FormData();
      data.append('title', form.title.trim());
      data.append('subject', form.subject.trim());
      data.append('department', form.department.trim());
      data.append('semester', form.semester.trim());
      data.append('description', form.description.trim());
      data.append('externalLink', form.externalLink.trim());
      if (selectedFile) {
        data.append('file', selectedFile);
      }

      const res = await api.post('/notes', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded * 100) / progressEvent.total));
          }
        },
      });

      if (res.data?.success) {
        addToast('Study notes uploaded and shared with students!', 'success');
        setForm((prev) => ({
          ...prev,
          title: '',
          subject: '',
          externalLink: '',
          description: '',
        }));
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
        loadNotes();
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to upload study notes', 'error');
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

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
      loadNotes();
    } catch {
      addToast('Failed to download file', 'error');
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await api.delete(`/notes/${noteId}`);
      addToast('Study note removed', 'info');
      setNotes((prev) => prev.filter((item) => item._id !== noteId));
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to delete note', 'error');
    }
  };

  const visibleNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((note) => {
      const ownerId = note.uploadedBy?._id || note.uploadedBy;
      const isMine = ownerId && user?._id && String(ownerId) === String(user._id);
      if (viewScope === 'MINE' && !isMine) return false;
      if (!q) return true;
      return (
        (note.title || '').toLowerCase().includes(q) ||
        (note.subject || '').toLowerCase().includes(q) ||
        (note.department || '').toLowerCase().includes(q) ||
        (note.fileName || '').toLowerCase().includes(q) ||
        (note.facultyName || note.uploadedBy?.name || '').toLowerCase().includes(q)
      );
    });
  }, [notes, viewScope, searchQuery, user]);

  return (
    <div className="min-h-screen flowstate-ambient-bg py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <section className="flowstate-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-highlight)]">
              <FileUp className="w-4 h-4" />
              <span>Faculty Study Materials</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[var(--heading)]">
              Upload & Share Student Notes
            </h1>
            <p className="text-sm text-[var(--body-muted)]">
              Publish lecture PDFs, slides, lab sheets, and reference guides directly to your students.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-xs font-mono text-[var(--heading)] shrink-0">
            Published Notes: <span className="font-bold text-[var(--accent-highlight)]">{notes.length}</span>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 cols: Upload Note Form */}
          <form onSubmit={handleUploadNote} className="lg:col-span-5 flowstate-card p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[var(--glass-border)] pb-3">
              <UploadCloud className="w-4 h-4 text-[var(--accent-highlight)]" />
              <h2 className="text-base font-semibold text-[var(--heading)]">Upload New Notes</h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Note Title / Unit *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Unit 3: Deadlocks & Virtual Memory Notes"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Course / Subject *
              </label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="e.g. CS301 · Operating Systems"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  Department / Branch
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="e.g. CSE"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                  Semester / Batch
                </label>
                <input
                  type="text"
                  value={form.semester}
                  onChange={(e) => setForm({ ...form, semester: e.target.value })}
                  placeholder="e.g. Sem 5"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Attach Document (PDF, PPTX, DOCX, TXT, Image · Max 20 MB)
              </label>
              <label className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] hover:bg-[var(--glass-fill)] transition cursor-pointer text-center">
                <UploadCloud className="w-6 h-6 text-[var(--accent-highlight)]" />
                <span className="text-xs font-medium text-[var(--heading)]">
                  {selectedFile ? selectedFile.name : 'Click to choose file from your device'}
                </span>
                {selectedFile && (
                  <span className="text-[11px] font-mono text-[var(--body-muted)]">
                    {formatBytes(selectedFile.size)}
                  </span>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg,.zip"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {selectedFile && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline cursor-pointer"
                >
                  <X className="w-3 h-3" /> Clear selected file
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                External Link (Optional)
              </label>
              <input
                type="url"
                value={form.externalLink}
                onChange={(e) => setForm({ ...form, externalLink: e.target.value })}
                placeholder="https://drive.google.com/... (optional if file attached)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--body-muted)] mb-1">
                Summary / Topics Covered
              </label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Key chapters, solved numericals, or exam revision pointers..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-sm text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
              />
            </div>

            {submitting && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--body-muted)]">
                  <span>Uploading attachment...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className="h-full transition-all duration-150 rounded-full"
                    style={{
                      width: `${Math.max(8, uploadProgress)}%`,
                      backgroundColor: 'var(--role-primary, #BEF264)',
                    }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flowstate-pill-btn w-full h-11 text-sm font-semibold gap-2 cursor-pointer disabled:opacity-60"
            >
              <FileUp className="w-4 h-4" />
              <span>{submitting ? `Uploading (${uploadProgress}%)...` : 'Publish Notes for Students'}</span>
            </button>
          </form>

          {/* Right 7 cols: Uploaded Notes List */}
          <div className="lg:col-span-7 flowstate-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewScope('MINE')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    viewScope === 'MINE'
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--body-muted)] border border-[var(--glass-border)]'
                  }`}
                >
                  My Uploads
                </button>
                <button
                  type="button"
                  onClick={() => setViewScope('ALL')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    viewScope === 'ALL'
                      ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--body-muted)] border border-[var(--glass-border)]'
                  }`}
                >
                  All Faculty Notes
                </button>
              </div>

              <div className="relative w-full sm:w-60">
                <Search className="w-3.5 h-3.5 text-[var(--body-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search subject, title, or file..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--glass-border)] text-xs text-[var(--heading)] focus:outline-none focus:border-[var(--accent-highlight)]"
                />
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-24 rounded-2xl bg-[var(--bg-elevated)] animate-pulse" />
                ))}
              </div>
            ) : visibleNotes.length === 0 ? (
              <div className="p-10 text-center space-y-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)]">
                <FileText className="w-8 h-8 mx-auto text-[var(--body-muted)] opacity-60" />
                <p className="text-sm font-medium text-[var(--heading)]">No study notes uploaded yet</p>
                <p className="text-xs text-[var(--body-muted)]">
                  Upload your first PDF, slides, or study guide using the form on the left.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleNotes.map((note) => {
                  const ownerId = note.uploadedBy?._id || note.uploadedBy;
                  const canDelete = ownerId && user?._id && String(ownerId) === String(user._id);
                  return (
                    <div
                      key={note._id}
                      className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--glass-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase bg-sky-500/15 text-sky-400 border border-sky-500/30">
                            {note.subject}
                          </span>
                          <span className="text-[11px] font-mono text-[var(--body-muted)] inline-flex items-center gap-1">
                            <Users className="w-3 h-3" /> {note.department}
                            {note.semester ? ` · ${note.semester}` : ''}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-semibold text-[var(--heading)]">{note.title}</h3>
                        {note.description && (
                          <p className="text-xs text-[var(--body-muted)] line-clamp-2">{note.description}</p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--body-muted)] pt-1">
                          {note.fileName && (
                            <span className="inline-flex items-center gap-1 font-mono text-[var(--accent-highlight)]">
                              <BookOpen className="w-3.5 h-3.5" />
                              {note.fileName} {note.fileSize ? `(${formatBytes(note.fileSize)})` : ''}
                            </span>
                          )}
                          <span>{note.downloads || 0} downloads</span>
                          <span>
                            {new Date(note.createdAt).toLocaleDateString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewNote(note)}
                          className="p-2 rounded-xl border border-[var(--glass-border)] text-[var(--heading)] hover:bg-[var(--glass-fill)] transition cursor-pointer"
                          title="Preview Document"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {note.externalLink && (
                          <a
                            href={note.externalLink}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-xl border border-[var(--glass-border)] text-[var(--heading)] hover:bg-[var(--glass-fill)] transition"
                            title="Open Resource Link"
                          >
                            <LinkIcon className="w-4 h-4" />
                          </a>
                        )}
                        {note.storedFileName && (
                          <button
                            type="button"
                            onClick={() => handleDownload(note)}
                            className="px-3.5 py-2 rounded-xl bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note._id)}
                            className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition cursor-pointer"
                            title="Delete Note"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <NotePreviewModal
        note={previewNote}
        onClose={() => setPreviewNote(null)}
        onDownload={handleDownload}
      />
    </div>
  );
}
