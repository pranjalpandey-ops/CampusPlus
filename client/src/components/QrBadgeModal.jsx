import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Printer, QrCode, Copy, Check } from 'lucide-react';
import { useState } from 'react';

const QrBadgeModal = ({ isOpen, onClose, title, subtitle, qrValue, badgeText, details = [] }) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !qrValue) return null;

  const handleCopy = () => {
    navigator.clipboard?.writeText(qrValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl overflow-hidden text-[var(--text-primary)]">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="font-bold text-sm">{title || 'Campus+ QR Identification'}</h3>
              {subtitle && <p className="text-[11px] text-slate-400">{subtitle}</p>}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-300 transition"
            aria-label="Close QR Modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center text-center">
          <div className="p-5 bg-white rounded-3xl shadow-md border border-slate-200">
            <QRCodeSVG value={qrValue} size={196} level="H" includeMargin />
          </div>

          {badgeText && (
            <span className="mt-4 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-500 font-mono text-xs font-bold tracking-wider">
              {badgeText}
            </span>
          )}

          <p className="mt-2 font-mono text-xs text-[var(--text-muted)] break-all max-w-xs">
            {qrValue}
          </p>

          {details.length > 0 && (
            <div className="mt-4 w-full rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3.5 text-left space-y-1.5 text-xs">
              {details.map((d, idx) => (
                <div key={idx} className="flex justify-between gap-3">
                  <span className="text-[var(--text-muted)] font-medium">{d.label}</span>
                  <span className="font-semibold text-[var(--text-primary)] text-right">{d.value}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex items-center gap-3 w-full">
            <button
              onClick={handleCopy}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs font-semibold hover:opacity-85 transition"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Code Copied' : 'Copy ID'}
            </button>
            <button
              onClick={() => window.print()}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition"
            >
              <Printer className="w-4 h-4" />
              Print QR Pass
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QrBadgeModal;
