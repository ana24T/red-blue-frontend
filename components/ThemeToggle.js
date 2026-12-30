'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'redblue_theme';

function ArcadeSunIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="10.5" y="1.5" width="3" height="4" fill="#dc2626" stroke="#000000" strokeWidth="1.4" />
      <rect x="10.5" y="18.5" width="3" height="4" fill="#2563eb" stroke="#000000" strokeWidth="1.4" />
      <rect x="1.5" y="10.5" width="4" height="3" fill="#2563eb" stroke="#000000" strokeWidth="1.4" />
      <rect x="18.5" y="10.5" width="4" height="3" fill="#dc2626" stroke="#000000" strokeWidth="1.4" />
      <rect x="4.2" y="4.2" width="3" height="3" fill="#dc2626" stroke="#000000" strokeWidth="1.2" />
      <rect x="16.8" y="4.2" width="3" height="3" fill="#2563eb" stroke="#000000" strokeWidth="1.2" />
      <rect x="4.2" y="16.8" width="3" height="3" fill="#2563eb" stroke="#000000" strokeWidth="1.2" />
      <rect x="16.8" y="16.8" width="3" height="3" fill="#dc2626" stroke="#000000" strokeWidth="1.2" />
      <circle cx="12" cy="12" r="4.8" fill="#fbbf24" stroke="#000000" strokeWidth="1.8" />
    </svg>
  );
}

function ArcadeMoonIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M14.5 3.5C9.5 3.8 5.5 7.9 5.5 13C5.5 18.2 9.8 22.5 15 22.5C17.8 22.5 20.3 21.3 22 19.3C21.2 19.5 20.3 19.6 19.4 19.6C14.7 19.6 10.9 15.8 10.9 11.1C10.9 8.1 12.4 5.4 14.5 3.5Z"
        fill="#3b82f6"
        stroke="#000000"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <polygon
        points="18.5,3 19.4,5.4 21.8,6.2 19.4,7 18.5,9.4 17.6,7 15.2,6.2 17.6,5.4"
        fill="#ef4444"
        stroke="#000000"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState('light');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const initialTheme = saved === 'dark' ? 'dark' : 'light';
      setTheme(initialTheme);
      document.documentElement.setAttribute('data-theme', initialTheme);
    } catch {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, []);

  function handleToggle() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {}
  }

  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={isDark ? 'Schimba in modul luminos' : 'Schimba in modul intunecat'}
      title={isDark ? 'Schimba in modul luminos' : 'Schimba in modul intunecat'}
      className={`fixed bottom-4 right-4 sm:bottom-auto sm:top-4 sm:right-4 z-40 inline-flex items-center gap-2 p-2.5 text-xs font-black uppercase tracking-wider border-2 shadow-[3px_3px_0px_0px_#000] hover:-translate-y-0.5 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer ${
        isDark
          ? 'bg-slate-900 text-white border-slate-400 hover:bg-slate-800'
          : 'bg-white text-black border-black hover:bg-amber-300'
      }`}
    >
      {isDark ? <ArcadeMoonIcon /> : <ArcadeSunIcon />}
    </button>
  );
}