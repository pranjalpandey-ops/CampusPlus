import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export default function AnimatedCounter({ value = 0, prefix = '', suffix = '', duration = 700 }) {
  const prefersReducedMotion = useReducedMotion();
  const numericTarget = Number(value);
  const isNumeric = Number.isFinite(numericTarget);
  const [display, setDisplay] = useState(isNumeric ? 0 : value);

  useEffect(() => {
    if (!isNumeric) {
      setDisplay(value);
      return undefined;
    }
    if (prefersReducedMotion || duration <= 0) {
      setDisplay(numericTarget);
      return undefined;
    }

    let rafId;
    const startTime = performance.now();
    const startVal = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (numericTarget - startVal) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isNumeric, numericTarget, value, duration, prefersReducedMotion]);

  return (
    <span>
      {prefix}
      {isNumeric ? display.toLocaleString('en-IN') : value}
      {suffix}
    </span>
  );
}
