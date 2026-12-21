import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Volume2, Volume1, VolumeX } from 'lucide-react';

export default function ElasticVolumeSlider({
  value = 75,
  onChange,
  label = 'Audio Volume',
  accent = 'cyan',
  showWaveBars = true,
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const [dragging, setDragging] = useState(false);

  const clamped = Math.max(0, Math.min(100, Number(value) || 0));

  const accentGradient =
    accent === 'orange'
      ? 'from-orange-500 to-amber-400'
      : accent === 'violet'
      ? 'from-violet-500 to-cyan-400'
      : 'from-cyan-400 to-blue-500';

  const Icon = clamped === 0 ? VolumeX : clamped < 45 ? Volume1 : Volume2;

  const updateFromPointer = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.round(((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100);
    onChange?.(Math.max(0, Math.min(100, pct)));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange?.(Math.min(100, clamped + 5));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange?.(Math.max(0, clamped - 5));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange?.(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange?.(100);
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[var(--text-secondary)]">{label}</span>
        <span className="font-mono text-cyan-600 dark:text-cyan-300 font-bold">{clamped}%</span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => onChange?.(clamped === 0 ? 75 : 0)}
          aria-label={clamped === 0 ? 'Unmute audio' : 'Mute audio'}
          className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--heading)] hover:border-cyan-400/50 transition cursor-pointer shrink-0"
        >
          <Icon className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
        </button>

        {/* Elastic Slider Track */}
        <motion.div
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={clamped}
          onKeyDown={handleKeyDown}
          onPointerDown={(e) => {
            setDragging(true);
            e.currentTarget.setPointerCapture?.(e.pointerId);
            updateFromPointer(e);
          }}
          onPointerMove={(e) => {
            if (dragging) updateFromPointer(e);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          animate={
            prefersReducedMotion
              ? undefined
              : { scaleY: dragging ? 1.28 : 1 }
          }
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          className="relative flex-1 h-3 rounded-full bg-slate-200 dark:bg-slate-800 border border-[var(--border-hairline)] cursor-pointer select-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <motion.div
            animate={{ width: `${clamped}%` }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className={`h-full rounded-full bg-gradient-to-r ${accentGradient}`}
          />
          <motion.span
            animate={{
              left: `${clamped}%`,
              scale: dragging && !prefersReducedMotion ? 1.25 : 1,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white border-2 border-cyan-500 shadow-md"
          />
        </motion.div>

        {/* Dynamic Sound Wave Visuals */}
        {showWaveBars && (
          <div className="flex items-end gap-0.5 h-5 w-7 justify-center shrink-0" aria-hidden="true">
            {[0.4, 0.75, 1.0, 0.6].map((factor, idx) => {
              const barH = clamped === 0 ? 3 : Math.max(4, Math.round((clamped / 100) * 18 * factor));
              return (
                <motion.span
                  key={idx}
                  animate={{ height: barH }}
                  transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                  className={`w-1 rounded-full ${
                    clamped === 0 ? 'bg-slate-500/40' : 'bg-cyan-400'
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
