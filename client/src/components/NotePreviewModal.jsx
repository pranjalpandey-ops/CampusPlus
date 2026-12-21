import React, { useEffect, useState } from 'react';
import { X, Download, ExternalLink, FileText, Loader2 } from 'lucide-react';
import api from '../services/api';

export default function NotePreviewModal({ note, onClose, onDownload }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [mimeType, setMimeType] = useState('');
  const [textContent, setTextContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!note) return undefined;
    let active = true;
    let createdUrl = null;

    const loadPreview = async () => {
      if (!note.storedFileName) {
        setBlobUrl(null);
        setTextContent('');
        return;
      }

      try {
        setLoading(true);
        setError('');
        const res = await api.get(`/notes/${note._id}/download`, { responseType: 'blob' });
        if (!active) return;

        const contentType = res.data?.type || res.headers?.['content-type'] || '';
        setMimeType(contentType);

        if (contentType.startsWith('text/') || /\.(txt|md|csv)$/i.test(note.fileName || '')) {
          const txt = await res.data.text();
          if (active) setTextContent(txt);
        } else {
          createdUrl = window.URL.createObjectURL(res.data);
          if (active) setBlobUrl(createdUrl);
        }
      } catch {
        if (active) setError('Unable to load inline document preview. You can still download the file directly.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadPreview();

    return () => {
      active = false;
      if (createdUrl) window.URL.revokeObjectURL(createdUrl);
    };
  }, [note]);

  if (!note) return null;

  const isPdf = mimeType.includes('pdf') || /\.pdf$/i.test(note.fileName || '');
  const isImage = mimeType.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(note.fileName || '');

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[88vh]">
        <div
          className="px-6 py-4 flex items-center justify-between gap-3 text-white shrink-0"
          style={{ backgroundColor: 'var(--role-sidebar, #0F172A)' }}
        >
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold truncate">{note.title}</h3>
            <p className="text-[11px] text-white/75 truncate">
              {note.subject} · {note.fileName || 'External Resource'}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {note.externalLink && (
              <a
                href={note.externalLink}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open URL</span>
              </a>
            )}
            {note.storedFileName && onDownload && (
              <button
                type="button"
                onClick={() => onDownload(note)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--role-primary, #059669)', color: 'var(--role-primary-fg, #FFFFFF)' }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-white/10 text-white cursor-pointer"
              aria-label="Close Preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-6 bg-slate-50 dark:bg-slate-950/60 min-h-[340px] flex flex-col">
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 text-slate-500 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-500" />
              <span>Preparing document preview...</span>
            </div>
          ) : error ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 p-6">
              <FileText className="w-10 h-10 text-slate-400" />
              <p className="text-xs text-slate-500 max-w-sm">{error}</p>
            </div>
          ) : textContent ? (
            <pre className="whitespace-pre-wrap text-xs font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-auto max-h-[60vh]">
              {textContent}
            </pre>
          ) : isPdf && blobUrl ? (
            <iframe
              title={note.title}
              src={blobUrl}
              className="w-full h-[62vh] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white"
            />
          ) : isImage && blobUrl ? (
            <div className="flex-1 flex items-center justify-center">
              <img
                src={blobUrl}
                alt={note.title}
                className="max-h-[62vh] rounded-2xl object-contain shadow-md"
              />
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 p-6">
              <FileText className="w-10 h-10 text-slate-400" />
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {note.storedFileName
                  ? 'Inline preview unavailable for this file format'
                  : 'External study link'}
              </p>
              <p className="text-xs text-slate-500 max-w-md">
                {note.description || 'Use the Download or Open URL button in the header to view this resource.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
