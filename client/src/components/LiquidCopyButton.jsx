import React, { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Copy, Check } from 'lucide-react';

const VARIANT_STYLES = {
  cyan: {
    base: 'bg-cyan-500/15 border-cyan-500/35 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/25',
    ripple: 'bg-cyan-400/35',
    copied: 'bg-emerald-500/20 border-emerald-500/45 text-emerald-700 dark:text-emerald-300',
  },
  orange: {
    base: 'bg-orange-500/15 border-orange-500/35 text-orange-700 dark:text-orange-300 hover:bg-orange-500/25',
    ripple: 'bg-orange-400/35',
    copied: 'bg-emerald-500/20 border-emerald-500/45 text-emerald-700 dark:text-emerald-300',
  },
  violet: {
    base: 'bg-violet-500/15 border-violet-500/35 text-violet-700 dark:text-violet-300 hover:bg-violet-500/25',
    ripple: 'bg-violet-400/35',
    copied: 'bg-emerald-500/20 border-emerald-500/45 text-emerald-700 dark:text-emerald-300',
  },
  emerald: {
    base: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25',
    ripple: 'bg-emerald-400/35',
    copied: 'bg-emerald-500/25 border-emerald-500/50 text-emerald-700 dark:text-emerald-200',
  },
};

export default function LiquidCopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied!',
  variant = 'cyan',
  size = 'sm',
  showValue = false,
  className = '',
  onCopied,
}) {
  const prefersReducedMotion = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);

  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.cyan;

  const handleCopy = async (e) => {
    e?.stopPropagation?.();
    if (!value) return;

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(String(value));
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = String(value);
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setRippleKey((k) => k + 1);
      if (typeof onCopied === 'function') onCopied(String(value));
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback visual confirmation avoided if clipboard write truly failed
    }
  };

  const sizeClass =
    size === 'md'
      ? 'h-9 px-3.5 text-xs sm:text-sm gap-2 rounded-xl'
      : 'h-7 px-2.5 text-xs gap-1.5 rounded-lg';

  return (
    <motion.button
      type="button"
      onClick={handleCopy}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.95 }}
      aria-label={`Copy ${value}`}
      className={`relative overflow-hidden inline-flex items-center justify-center font-mono font-semibold border backdrop-blur-md transition-colors cursor-pointer select-none ${sizeClass} ${
        copied ? style.copied : style.base
      } ${className}`}
    >
      {/* Liquid Expanding Ripple */}
      <AnimatePresence>
        {copied && !prefersReducedMotion && (
          <motion.span
            key={rippleKey}
            initial={{ scale: 0, opacity: 0.75 }}
            animate={{ scale: 3.4, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className={`pointer-events-none absolute w-8 h-8 rounded-full ${style.ripple}`}
          />
        )}
      </AnimatePresence>

      {/* Rising liquid fill glow */}
      <motion.span
        initial={false}
        animate={{ y: copied ? '0%' : '110%' }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="pointer-events-none absolute inset-0 bg-emerald-400/15"
        aria-hidden="true"
      />

      <span className="relative z-10 inline-flex items-center gap-1.5">
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.span
              key="check"
              initial={prefersReducedMotion ? false : { scale: 0.5, rotate: -35, opacity: 0 }}
              animate={{ scale: 1, rotate: 0, opacity: 1 }}
              exit={{ scale: 0.6, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
              className="inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{copiedLabel}</span>
            </motion.span>
          ) : (
            <motion.span
              key="copy"
              initial={prefersReducedMotion ? false : { scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{showValue ? value : label}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
}
