import React from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false }) {
  const prefersReducedMotion = useReducedMotion();
  const { isDark, toggleTheme, roleTheme } = useTheme();
  const label = isDark ? 'Dark' : 'Light';
  const ActiveIcon = isDark ? Moon : Sun;
  const tint = isDark ? 'text-amber-300' : 'text-amber-500';
  const glow = 'var(--accent-glow)';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
      aria-label={`Switch theme (current: ${label})`}
      title={`${roleTheme?.name || 'Campus+'} (${label}) — click for ${isDark ? 'Light' : 'Dark'} mode`}
      style={{ boxShadow: `0 0 18px -6px ${glow}` }}
      className={`relative overflow-hidden inline-flex items-center justify-center rounded-xl bg-[var(--glass-fill)] border border-[var(--glass-border)] hover:border-[var(--border-strong)] backdrop-blur-md transition cursor-pointer shrink-0 ${
        compact ? 'w-9 h-9' : 'w-9 h-9 sm:w-10 sm:h-10'
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={label}
          initial={prefersReducedMotion ? false : { rotate: -70, scale: 0.55, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { rotate: 70, scale: 0.55, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 360, damping: 22 }}
          className={`flex items-center justify-center ${tint}`}
        >
          <ActiveIcon className="w-4 h-4" />
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
