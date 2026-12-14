import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

export type ThemePref = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';
const KEY = 'rds-theme';
const mq = () => window.matchMedia('(prefers-color-scheme: dark)');

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

/** Preferencia de tema: Claro / Oscuro / Sistema, persistida y sincronizada con el SO y entre pestañas. */
export function useTheme() {
  const [pref, setPrefState] = useState<ThemePref>(readPref);
  const systemDark = useSyncExternalStore(
    (cb) => { const m = mq(); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => mq().matches,
    () => true,
  );
  const resolved: Theme = pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;

  useEffect(() => {
    const root = document.documentElement;
    if (pref === 'system') delete root.dataset.theme;
    else root.dataset.theme = pref;
  }, [pref]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setPrefState(readPref()); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setPref = useCallback((p: ThemePref) => {
    // Transición controlada: solo colores, breve, y nunca con movimiento reducido.
    const root = document.documentElement;
    root.classList.add('theme-transition');
    window.setTimeout(() => root.classList.remove('theme-transition'), 320);
    try { if (p === 'system') localStorage.removeItem(KEY); else localStorage.setItem(KEY, p); } catch { /* modo privado */ }
    setPrefState(p);
  }, []);

  return { pref, resolved, setPref };
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia('(prefers-reduced-motion: reduce)'); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    () => false,
  );
}
