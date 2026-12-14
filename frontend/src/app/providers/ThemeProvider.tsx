import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { safeStorage } from '../../utils/storage';
import { THEME_STORAGE_KEY, ThemeContext, type ThemePreference } from './theme-context';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const TRANSITION_MS = 320; // --motion-duration-panel

function readPreference(): ThemePreference {
  const value = safeStorage.get(THEME_STORAGE_KEY);
  return value === 'light' || value === 'dark' ? value : 'system';
}

function subscribeToSystem(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

/**
 * Tema claro / oscuro / sistema. «Sistema» no guarda nada y sigue al SO en vivo; una elección
 * explícita se persiste y se sincroniza entre pestañas. El primer pintado lo resuelve
 * public/theme-init.js, así que aquí no hay destello.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
  const systemDark = useSyncExternalStore(
    subscribeToSystem,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );

  useEffect(() => {
    const root = document.documentElement;
    if (preference === 'system') delete root.dataset.theme;
    else root.dataset.theme = preference;
  }, [preference]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) setPreferenceState(readPreference());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    // Transición breve solo de colores (global/base.css); con movimiento reducido dura 0.
    const root = document.documentElement;
    root.classList.add('theme-transition');
    window.setTimeout(() => {
      root.classList.remove('theme-transition');
    }, TRANSITION_MS);
    safeStorage.set(THEME_STORAGE_KEY, next === 'system' ? null : next);
    setPreferenceState(next);
  }, []);

  const value = useMemo(
    () => ({
      preference,
      resolved: preference === 'system' ? (systemDark ? 'dark' : 'light') : preference,
      setPreference,
    }),
    [preference, systemDark, setPreference],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
