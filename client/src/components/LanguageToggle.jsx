import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function LanguageToggle({ className = '' }) {
  const ctx = useLanguage() || {};
  const language = ctx.language || 'en';
  const setLanguage = ctx.setLanguage || (() => {});
  const isHindi = language === 'hi';

  return (
    <div
      role="group"
      aria-label="Language switcher (Google Translate English / Hindi)"
      title={isHindi ? 'Google Translate: हिन्दी (Click EN for English)' : 'Google Translate: English (Click हिं for Hindi)'}
      className={`notranslate inline-flex items-center rounded-full border border-[var(--glass-border)] bg-[var(--glass-fill)] backdrop-blur-md p-0.5 shrink-0 ${className}`}
    >
      <span className="pl-2 pr-1 text-[var(--accent-highlight)] hidden sm:inline-flex items-center" aria-hidden="true">
        <Languages className="w-3.5 h-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={!isHindi}
        className={`px-2 py-1 rounded-full text-[11px] font-bold tracking-wide transition cursor-pointer ${
          !isHindi
            ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] shadow-2xs'
            : 'text-[var(--body-muted)] hover:text-[var(--heading)]'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        aria-pressed={isHindi}
        className={`px-2 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
          isHindi
            ? 'bg-[var(--action-inverse)] text-[var(--action-inverse-fg)] shadow-2xs'
            : 'text-[var(--body-muted)] hover:text-[var(--heading)]'
        }`}
      >
        हिं
      </button>
    </div>
  );
}
