import { createContext } from 'react';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';
export interface ThemeOrigin {
  readonly x: number;
  readonly y: number;
}

export interface ThemeContextValue {
  readonly preference: ThemePreference;
  readonly resolved: ResolvedTheme;
  /**
   * Cambia el tema. Con `origin` (punto de la pantalla, normalmente el botón pulsado) el tema nuevo
   * entra con un barrido circular que nace ahí; sin él, transición breve de colores.
   */
  readonly setPreference: (preference: ThemePreference, origin?: ThemeOrigin) => void;
}

/** Clave compartida con public/theme-init.js (aplica el tema antes del primer pintado). */
export const THEME_STORAGE_KEY = 'rds-theme';

export const ThemeContext = createContext<ThemeContextValue | null>(null);
