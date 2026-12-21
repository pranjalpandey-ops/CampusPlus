import React, { useId } from 'react';

/**
 * Brand logo mark for Campus+:
 * Electric cyan-to-violet gradient squircle with bold dark navy "C+" monogram.
 */
export default function CampusLogo({ className = 'w-8 h-8' }) {
  const gradId = useId();

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="8%" y1="6%" x2="92%" y2="94%">
          <stop offset="0%" stopColor="#06F7FF" />
          <stop offset="48%" stopColor="#4F7FFF" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="96" height="96" rx="25" fill={`url(#${gradId})`} />

      {/* Bold C */}
      <path
        d="M52.5 37.5 A18 18 0 1 0 52.5 62.5"
        stroke="#070B16"
        strokeWidth="9.5"
        strokeLinecap="butt"
        fill="none"
      />

      {/* Bold + */}
      <path
        d="M55.5 50 H79 M67.25 38.25 V61.75"
        stroke="#070B16"
        strokeWidth="8.5"
        strokeLinecap="butt"
      />
    </svg>
  );
}
