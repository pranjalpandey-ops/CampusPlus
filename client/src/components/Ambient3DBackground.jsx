import React from 'react';
import { useTheme } from '../context/ThemeContext';

const ACCENT_RADIALS = {
  indigo: {
    dark: 'radial-gradient(55% 45% at 12% 8%, rgba(59, 130, 246, 0.14), transparent 70%), radial-gradient(50% 45% at 88% 16%, rgba(139, 92, 246, 0.14), transparent 72%), radial-gradient(45% 40% at 75% 88%, rgba(6, 182, 212, 0.08), transparent 74%)',
    light: 'radial-gradient(55% 45% at 12% 8%, rgba(59, 130, 246, 0.08), transparent 70%), radial-gradient(50% 45% at 88% 16%, rgba(139, 92, 246, 0.08), transparent 72%)',
  },
  cyan: {
    dark: 'radial-gradient(55% 45% at 14% 8%, rgba(6, 182, 212, 0.15), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(59, 130, 246, 0.13), transparent 72%)',
    light: 'radial-gradient(55% 45% at 14% 8%, rgba(6, 182, 212, 0.08), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(59, 130, 246, 0.07), transparent 72%)',
  },
  amber: {
    dark: 'radial-gradient(55% 45% at 14% 8%, rgba(249, 115, 22, 0.14), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(59, 130, 246, 0.12), transparent 72%)',
    light: 'radial-gradient(55% 45% at 14% 8%, rgba(249, 115, 22, 0.08), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(59, 130, 246, 0.06), transparent 72%)',
  },
  purple: {
    dark: 'radial-gradient(55% 45% at 14% 8%, rgba(139, 92, 246, 0.16), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(6, 182, 212, 0.12), transparent 72%)',
    light: 'radial-gradient(55% 45% at 14% 8%, rgba(139, 92, 246, 0.08), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(6, 182, 212, 0.06), transparent 72%)',
  },
  rose: {
    dark: 'radial-gradient(55% 45% at 14% 8%, rgba(139, 92, 246, 0.15), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(59, 130, 246, 0.13), transparent 72%)',
    light: 'radial-gradient(55% 45% at 14% 8%, rgba(139, 92, 246, 0.08), transparent 70%), radial-gradient(50% 45% at 86% 18%, rgba(59, 130, 246, 0.07), transparent 72%)',
  },
};

/**
 * Clean ambient backdrop in Campus+ dark navy (or crisp slate light mode),
 * free of distracting wireframe overlays. Interactive 3D models live inside CampusScene3D.
 */
export default function Ambient3DBackground({ accent = 'indigo' }) {
  const { isDark } = useTheme();
  const palette = ACCENT_RADIALS[accent] || ACCENT_RADIALS.indigo;

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      aria-hidden="true"
    >
      <div
        className="absolute inset-0"
        style={{ background: isDark ? palette.dark : palette.light }}
      />
    </div>
  );
}
