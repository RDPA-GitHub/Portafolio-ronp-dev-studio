import type { Locale } from '../../../../../i18n/config';

/** Tope de lo que se acepta escribir (caracteres) y de la magnitud del número. */
export const MAX_AMOUNT_TEXT = 30;
export const MAX_AMOUNT = 1e15;

const STRIP = /[\s\u00a0\u202f'’_]/g;

/**
 * Interpreta lo que escribe la persona, con coma o punto decimal:
 *  - con coma y punto, el último que aparece es el decimal («1.234,5» y «1,234.5»);
 *  - repetido varias veces, es separador de miles («1.000.000»);
 *  - en español, un solo punto seguido de exactamente 3 cifras es de miles («1.500» = 1500).
 * Devuelve null si no es un número válido o se pasa del tope.
 */
export function parseAmount(text: string, locale: Locale): number | null {
  const raw = text.replace(STRIP, '');
  if (!raw || raw.length > MAX_AMOUNT_TEXT || !/^[-+]?(?:\d|[.,]\d)[\d.,]*$/.test(raw)) return null;
  const sign = raw.startsWith('-') ? -1 : 1;
  let body = raw.replace(/^[-+]/, '');
  const comma = body.lastIndexOf(',');
  const dot = body.lastIndexOf('.');
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? ',' : '.';
    const group = decimal === ',' ? '.' : ',';
    body = body.split(group).join('');
    if (body.split(decimal).length > 2) return null;
    body = body.replace(decimal, '.');
  } else if (comma >= 0 || dot >= 0) {
    const sep = comma >= 0 ? ',' : '.';
    const parts = body.split(sep);
    const thousands =
      parts.length > 2 ||
      (sep === '.' && locale === 'es' && parts.length === 2 && parts[1]?.length === 3 && parts[0] !== '0') ||
      (sep === ',' && locale === 'en' && parts.length === 2 && parts[1]?.length === 3 && parts[0] !== '0');
    if (thousands) {
      if (parts.slice(1).some((p) => p.length !== 3) || !parts[0]) return null;
      body = parts.join('');
    } else {
      body = parts.join('.');
    }
  }
  const value = sign * Number(body);
  return Number.isFinite(value) && Math.abs(value) <= MAX_AMOUNT ? value : null;
}

const intlLocale = (locale: Locale) => (locale === 'es' ? 'es-CL' : 'en-US');

/** Número legible: 10 cifras significativas (o las pedidas); notación científica para extremos. */
export function formatNumber(value: number, locale: Locale, digits = 10): string {
  const abs = Math.abs(value);
  const scientific = abs !== 0 && (abs >= 1e15 || abs < 1e-6);
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumSignificantDigits: digits,
    notation: scientific ? 'scientific' : 'standard',
  }).format(value);
}

/** Monto de dinero: con el formato de la moneda si es ISO 4217; si no (UTM), número + código. */
export function formatMoney(value: number, code: string, locale: Locale): string {
  try {
    if (code !== 'UTM') {
      const fmt = new Intl.NumberFormat(intlLocale(locale), {
        style: 'currency',
        currency: code,
        currencyDisplay: 'code',
      });
      const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
      // Montos muy chicos (p. ej. 1 CLP en USD) muestran más decimales para no quedar en 0.
      const extra = Math.abs(value) > 0 && Math.abs(value) < 10 ** -digits * 100 ? 4 : 0;
      return new Intl.NumberFormat(intlLocale(locale), {
        style: 'currency',
        currency: code,
        currencyDisplay: 'code',
        maximumFractionDigits: digits + extra,
      }).format(value);
    }
  } catch {
    /* código no reconocido por Intl: formato genérico abajo */
  }
  // UTM (y códigos que Intl no conoce): 6 cifras bastan para un monto de referencia.
  return `${formatNumber(value, locale, 6)} ${code}`;
}

/** Fecha y hora cortas para la fuente de las tasas. */
export const formatDateTime = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(intlLocale(locale), { dateStyle: 'medium', timeStyle: 'short' }).format(
    new Date(iso),
  );
