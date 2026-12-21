import React, { useRef, useState } from 'react';

export default function Tilt3DCard({
  children,
  className = '',
  maxTilt = 8,
  glowColor = 'rgba(79, 70, 229, 0.12)',
}) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e) => {
    if (window.matchMedia('(hover: none), (prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    setTransform(
      `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`
    );
    setGlare({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transformStyle: 'preserve-3d',
        transition: glare.opacity ? 'transform 120ms ease-out' : 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`relative rounded-[22px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_10px_32px_-12px_rgba(0,0,0,0.16)] hover:shadow-[0_22px_45px_-14px_rgba(0,0,0,0.28)] hover:border-[var(--border-strong)] transition-colors ${className}`}
    >
      {/* Subtle pointer reflection */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[22px] transition-opacity duration-300"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(320px circle at ${glare.x}% ${glare.y}%, ${glowColor}, transparent 65%)`,
        }}
      />
      <div style={{ transform: 'translateZ(18px)', transformStyle: 'preserve-3d' }} className="relative z-10 h-full">
        {children}
      </div>
    </div>
  );
}
