import { en } from './locales/en/common';
import { es, type Messages } from './locales/es/common';

/**
 * Internacionalización de la INTERFAZ.
 * - El idioma lo define la URL: "/" = español (predeterminado), "/en/…" = inglés. Así cada idioma
 *   tiene URLs propias e indexables (hreflang en P017) y el idioma "persiste" en el enlace.
 * - Diccionarios tipados: falta una clave en inglés → error de compilación.
 * - Sin dependencias: si crecen las necesidades (plurales complejos, carga diferida por idioma),
 *   se evaluará i18next (ver FRONTEND_ARCHITECTURE.md).
 */
export const LOCALES = ['es', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'es';

export const messages: Record<Locale, Messages> = { es, en };

/** Prefijo de URL de cada idioma ("" para el predeterminado). */
export const localePrefix = (locale: Locale) => (locale === DEFAULT_LOCALE ? '' : `/${locale}`);

/** Idioma de una ruta ("/en/proyectos" → "en"). */
export function localeFromPath(pathname: string): Locale {
  const first = pathname.split('/')[1];
  return LOCALES.find((l) => l !== DEFAULT_LOCALE && l === first) ?? DEFAULT_LOCALE;
}

/** Misma página en otro idioma: "/proyectos" → "/en/proyectos" y viceversa. */
export function switchLocalePath(pathname: string, target: Locale): string {
  const current = localeFromPath(pathname);
  const rest = current === DEFAULT_LOCALE ? pathname : pathname.slice(localePrefix(current).length) || '/';
  const path = `${localePrefix(target)}${rest === '/' ? '' : rest}`;
  return path || '/';
}

/** Interpolación simple: format('Hola {name}', { name: 'Ana' }). */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
