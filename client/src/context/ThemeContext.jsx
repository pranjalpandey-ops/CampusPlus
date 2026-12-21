import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { buildThemeCssVariables, getRoleTheme } from '../config/roleThemes';

const ThemeContext = createContext();

const STORAGE_KEY = 'campusplus_theme';

const resolveInitialMode = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    if (saved === 'system' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  } catch {
    return 'dark';
  }
};

export const ThemeProvider = ({ children }) => {
  const { user } = useAuth();
  const activeRole = user?.role || null;
  const lastRoleRef = useRef(undefined);

  const [theme, setTheme] = useState(() => {
    if (activeRole) {
      return getRoleTheme(activeRole).defaultMode;
    }
    return resolveInitialMode();
  });

  // Auto-activate each role's signature light/dark mode when logging in or switching roles
  useEffect(() => {
    if (lastRoleRef.current === activeRole) return;
    lastRoleRef.current = activeRole;

    if (activeRole) {
      setTheme(getRoleTheme(activeRole).defaultMode);
    } else {
      setTheme('dark');
    }
  }, [activeRole]);

  const { palette: roleTheme, resolvedMode, vars } = buildThemeCssVariables(activeRole, theme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedMode);
    root.setAttribute('data-theme', resolvedMode);
    root.setAttribute('data-role-theme', roleTheme.id);
    root.style.colorScheme = resolvedMode;

    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    window.dispatchEvent(
      new CustomEvent('themechange', {
        detail: { theme: resolvedMode, roleTheme: roleTheme.id, name: roleTheme.name },
      })
    );

    try {
      localStorage.setItem(STORAGE_KEY, resolvedMode);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [resolvedMode, roleTheme.id, roleTheme.name, vars]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedMode,
        setTheme,
        resolvedTheme: resolvedMode,
        toggleTheme,
        isDark: resolvedMode === 'dark',
        roleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
export default ThemeContext;
