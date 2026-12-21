import React, { useRef, useState } from 'react';
import { motion, useMotionValue, useTransform, animate, useReducedMotion } from 'framer-motion';
import { ChevronRight, Lock, Loader2, ShieldCheck } from 'lucide-react';

export default function SlideToPay({
  amount = 0,
  processing = false,
  disabled = false,
  label,
  onTriggerPayment,
  className = '',
}) {
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef(null);
  const x = useMotionValue(0);
  const [maxTravel, setMaxTravel] = useState(240);
  const [completed, setCompleted] = useState(false);

  const displayLabel = label || `Slide to Pay ₹${Number(amount || 0).toLocaleString('en-IN')}`;

  const progressWidth = useTransform(x, (latest) => `${Math.max(54, latest + 54)}px`);
  const textOpacity = useTransform(x, [0, maxTravel * 0.65], [1, 0.12]);

  const measureTravel = () => {
    if (!trackRef.current) return 240;
    const w = trackRef.current.clientWidth;
    const travel = Math.max(120, w - 60);
    setMaxTravel(travel);
    return travel;
  };

  const resetThumb = () => {
    setCompleted(false);
    animate(x, 0, { type: 'spring', stiffness: 360, damping: 28 });
  };

  const triggerConfirmedSlide = async () => {
    setCompleted(true);
    try {
      await onTriggerPayment?.();
    } finally {
      setTimeout(() => {
        resetThumb();
      }, 350);
    }
  };

  const handleDragStart = () => {
    measureTravel();
  };

  const handleDragEnd = () => {
    if (disabled || processing) {
      resetThumb();
      return;
    }
    const travel = measureTravel();
    if (x.get() >= travel * 0.76) {
      animate(x, travel, { type: 'spring', stiffness: 400, damping: 30 });
      triggerConfirmedSlide();
    } else {
      resetThumb();
    }
  };

  const handleKeyDown = (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && !disabled && !processing) {
      e.preventDefault();
      const travel = measureTravel();
      animate(x, travel, { duration: 0.25 });
      triggerConfirmedSlide();
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <div
        ref={trackRef}
        role="button"
        tabIndex={disabled || processing ? -1 : 0}
        onKeyDown={handleKeyDown}
        aria-label={`${displayLabel}. Drag thumb right or press Enter to pay.`}
        className={`relative h-14 w-full rounded-2xl border border-cyan-400/35 bg-[#081024] p-1.5 overflow-hidden select-none shadow-lg focus-visible:ring-2 focus-visible:ring-cyan-400 ${
          disabled || processing ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        {/* Glowing progress trail */}
        <motion.div
          style={{ width: processing ? '100%' : progressWidth }}
          className="pointer-events-none absolute inset-y-1.5 left-1.5 rounded-xl bg-gradient-to-r from-cyan-500/35 via-blue-500/35 to-violet-500/35"
        />

        {/* Center label + animated chevrons */}
        <motion.div
          style={{ opacity: processing ? 1 : textOpacity }}
          className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 pl-12 pr-4 text-sm font-semibold text-white"
        >
          {processing ? (
            <span className="inline-flex items-center gap-2 text-cyan-200">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying Razorpay Payment...</span>
            </span>
          ) : (
            <>
              <span>{displayLabel}</span>
              <span className="inline-flex items-center text-cyan-300">
                {[0, 1, 2].map((i) => (
                  <motion.span
                    key={i}
                    animate={
                      prefersReducedMotion
                        ? undefined
                        : { opacity: [0.25, 1, 0.25], x: [0, 3, 0] }
                    }
                    transition={{
                      repeat: Infinity,
                      duration: 1.4,
                      delay: i * 0.18,
                    }}
                  >
                    <ChevronRight className="w-4 h-4 -ml-1.5" />
                  </motion.span>
                ))}
              </span>
            </>
          )}
        </motion.div>

        {/* Draggable Thumb */}
        {!processing && (
          <motion.div
            drag={disabled ? false : 'x'}
            dragConstraints={{ left: 0, right: maxTravel }}
            dragElastic={0.04}
            dragMomentum={false}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            style={{ x }}
            whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
            className="relative z-10 h-11 w-12 rounded-xl bg-gradient-to-br from-cyan-400 via-blue-500 to-violet-500 text-white shadow-lg shadow-cyan-500/30 flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            {completed ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
          </motion.div>
        )}
      </div>
      <p className="text-[11px] text-center text-[var(--body-muted)]">
        Drag slider right or press <kbd className="font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">Enter</kbd> to launch Razorpay checkout
      </p>
    </div>
  );
}
