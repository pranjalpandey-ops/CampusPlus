import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Trash2, Loader2 } from 'lucide-react';

export default function HoldToDeleteButton({
  onConfirmDelete,
  label = 'Hold to Delete',
  holdingLabel = 'Keep holding...',
  holdDurationMs = 950,
  compact = false,
  itemTitle = 'this item',
  disabled = false,
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmPrompt, setConfirmPrompt] = useState(false);

  const rafRef = useRef(null);
  const startTimeRef = useRef(0);
  const triggeredRef = useRef(false);

  const clearHold = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => clearHold, [clearHold]);

  const executeDelete = useCallback(async () => {
    if (triggeredRef.current || busy) return;
    triggeredRef.current = true;
    clearHold();
    setConfirmPrompt(false);
    try {
      setBusy(true);
      await onConfirmDelete?.();
    } finally {
      setBusy(false);
      triggeredRef.current = false;
    }
  }, [busy, clearHold, onConfirmDelete]);

  const beginHold = () => {
    if (disabled || busy) return;
    triggeredRef.current = false;
    setHolding(true);
    setConfirmPrompt(false);
    startTimeRef.current = performance.now();

    const step = (now) => {
      const elapsed = now - startTimeRef.current;
      const pct = Math.min(100, (elapsed / holdDurationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        executeDelete();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const endHoldEarly = () => {
    if (holding && progress > 0 && progress < 100) {
      setConfirmPrompt(true);
      setTimeout(() => setConfirmPrompt(false), 3200);
    }
    clearHold();
  };

  const handleKeyDown = (e) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.repeat) return;
      e.preventDefault();
      if (confirmPrompt) {
        executeDelete();
      } else {
        beginHold();
      }
    } else if (e.key === 'Escape') {
      setConfirmPrompt(false);
      clearHold();
    }
  };

  const handleKeyUp = (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && holding) {
      e.preventDefault();
      endHoldEarly();
    }
  };

  return (
    <div className="relative inline-flex items-center gap-1.5">
      <motion.button
        type="button"
        disabled={disabled || busy}
        onPointerDown={beginHold}
        onPointerUp={endHoldEarly}
        onPointerLeave={endHoldEarly}
        onPointerCancel={endHoldEarly}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
        title={`Press and hold to delete ${itemTitle}`}
        aria-label={`Hold to delete ${itemTitle}`}
        className={`relative overflow-hidden inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 font-semibold transition-colors select-none cursor-pointer disabled:opacity-50 ${
          compact ? 'px-2.5 py-2 text-xs' : 'px-3.5 py-2 text-xs sm:text-sm'
        } ${className}`}
      >
        {/* Animated Hold Fill Progress */}
        <span
          className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-rose-600 to-red-500 opacity-85 transition-none"
          style={{ width: `${progress}%` }}
          aria-hidden="true"
        />

        <span
          className={`relative z-10 inline-flex items-center gap-1.5 transition-colors ${
            progress > 45 ? 'text-white' : ''
          }`}
        >
          {busy ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Trash2 className="w-3.5 h-3.5" />
          )}
          {!compact && <span>{busy ? 'Deleting...' : holding ? holdingLabel : label}</span>}
        </span>
      </motion.button>

      {/* Accessible Confirmation Pop if user tapped quickly instead of holding */}
      {confirmPrompt && !busy && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          onClick={(e) => {
            e.stopPropagation();
            executeDelete();
          }}
          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg cursor-pointer whitespace-nowrap"
        >
          Confirm Delete?
        </motion.button>
      )}
    </div>
  );
}
