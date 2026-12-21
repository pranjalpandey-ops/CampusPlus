import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  toggleLanguage: () => {},
  googleReady: false,
});

const STORAGE_KEY = 'campusplus_lang';
const SCRIPT_ID = 'google-translate-script';

function setGoogleTranslateCookie(lang) {
  const value = lang === 'hi' ? '/en/hi' : '/en/en';
  document.cookie = `googtrans=${value}; path=/`;
  try {
    const host = window.location.hostname;
    if (host && host !== 'localhost') {
      document.cookie = `googtrans=${value}; path=/; domain=${host}`;
    }
  } catch {
    // Ignore cookie domain errors on localhost
  }
}

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'hi' ? 'hi' : 'en';
    } catch {
      return 'en';
    }
  });
  const [googleReady, setGoogleReady] = useState(false);
  const pollTimerRef = useRef(null);

  const applyGoogleTranslation = useCallback((targetLang) => {
    setGoogleTranslateCookie(targetLang);
    document.documentElement.setAttribute('lang', targetLang === 'hi' ? 'hi' : 'en');

    const tryTriggerCombo = () => {
      const combo = document.querySelector('select.goog-te-combo');
      if (!combo) return false;
      const desired = targetLang === 'hi' ? 'hi' : 'en';
      if (combo.value !== desired) {
        combo.value = desired;
        combo.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (desired === 'en') {
        // Trigger Google Translate reset if user toggled back to English
        combo.dispatchEvent(new Event('change', { bubbles: true }));
      }
      return true;
    };

    if (tryTriggerCombo()) return;

    // Poll briefly while Google Translate widget initializes asynchronously
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    let attempts = 0;
    pollTimerRef.current = setInterval(() => {
      attempts += 1;
      if (tryTriggerCombo() || attempts >= 20) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    }, 250);
  }, []);

  useEffect(() => {
    setGoogleTranslateCookie(language);
    document.documentElement.setAttribute('lang', language);

    window.googleTranslateElementInit = () => {
      try {
        if (!window.google?.translate?.TranslateElement) return;
        const hostEl = document.getElementById('google_translate_element');
        if (hostEl && hostEl.childElementCount === 0) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: 'en',
              includedLanguages: 'en,hi',
              autoDisplay: false,
            },
            'google_translate_element'
          );
        }
        setGoogleReady(true);
        if (language === 'hi') {
          setTimeout(() => applyGoogleTranslation('hi'), 300);
        }
      } catch {
        // Fail gracefully if translator is offline
      }
    };

    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
      script.async = true;
      script.onerror = () => setGoogleReady(false);
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }

    return () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    };
  }, [applyGoogleTranslation, language]);

  const setLanguage = useCallback(
    (nextLang) => {
      const normalized = nextLang === 'hi' ? 'hi' : 'en';
      setLanguageState(normalized);
      try {
        localStorage.setItem(STORAGE_KEY, normalized);
      } catch {
        // Ignore storage error
      }
      applyGoogleTranslation(normalized);
    },
    [applyGoogleTranslation]
  );

  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'en' ? 'hi' : 'en');
  }, [language, setLanguage]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, googleReady }}>
      <div
        id="google_translate_element"
        aria-hidden="true"
        className="notranslate"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: '-9999px',
          width: '1px',
          height: '1px',
          overflow: 'hidden',
          opacity: 0,
          pointerEvents: 'none',
        }}
      />
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () =>
  useContext(LanguageContext) || {
    language: 'en',
    setLanguage: () => {},
    toggleLanguage: () => {},
    googleReady: false,
  };
export default LanguageContext;
