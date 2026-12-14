import { createContext } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeContextValue {
  readonly preference: ThemePreference;
  readonly resolved: ResolvedTheme;
  readonly setPreference: (preference: ThemePreference) => void;
}

/** Clave compartida con public/theme-init.js (aplica el tema antes del primer pintado). */
export const THEME_STORAGE_KEY = 'rds-theme';

export const ThemeContext = createContext<ThemeContextValue | null>(null);
