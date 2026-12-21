import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';

export default function CartStepper({
  value = 1,
  min = 1,
  max = 99,
  onDecrement,
  onIncrement,
  accent = 'orange',
  compact = false,
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const atMin = value <= min;
  const atMax = max !== undefined && value >= max;

  const hoverAccent =
    accent === 'cyan' ? 'hover:text-cyan-400' : 'hover:text-orange-500 dark:hover:text-orange-400';

  return (
    <div
      className={`inline-flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-2xs select-none ${
        compact ? 'px-1.5 py-0.5' : 'px-2 py-1'
      } ${className}`}
    >
      <motion.button
        type="button"
        disabled={atMin && min > 0}
        onClick={onDecrement}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.85 }}
        aria-label="Decrease quantity"
        className={`p-1.5 rounded-lg text-[var(--text-secondary)] ${hoverAccent} disabled:opacity-35 transition cursor-pointer`}
      >
        <Minus className="w-3.5 h-3.5" />
      </motion.button>

      <div className="min-w-[26px] text-center overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={prefersReducedMotion ? false : { y: -8, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { y: 8, opacity: 0, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            className="inline-block text-xs sm:text-sm font-mono font-bold text-[var(--heading)]"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        disabled={atMax}
        onClick={onIncrement}
        whileTap={prefersReducedMotion ? undefined : { scale: 0.85 }}
        aria-label="Increase quantity"
        title={atMax ? `Maximum available stock (${max})` : 'Increase quantity'}
        className={`p-1.5 rounded-lg text-[var(--text-secondary)] ${hoverAccent} disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer`}
      >
        <Plus className="w-3.5 h-3.5" />
      </motion.button>
    </div>
  );
}
