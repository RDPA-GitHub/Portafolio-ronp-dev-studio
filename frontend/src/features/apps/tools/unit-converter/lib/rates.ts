import type { HttpClient } from '../../../../../services/api/httpClient';
import type { Locale } from '../../../../../i18n/config';

/** Fuente de las tasas, tal como la informa la API (GET /api/v1/rates). */
export interface RateSourceInfo {
  readonly id: string;
  readonly name: string;
  readonly url: string;
  readonly publishedAt: string | null;
}

/** Tasas por 1 USD, ya validadas. */
export interface Rates {
  readonly fetchedAt: string;
  /** La API no pudo actualizar y entrega la última copia buena. */
  readonly stale: boolean;
  readonly perUsd: Readonly<Record<string, number>>;
  readonly sources: readonly RateSourceInfo[];
}

/** Monedas que se muestran primero (Chile y las más consultadas). */
export const POPULAR_CURRENCIES = [
  'CLP',
  'USD',
  'EUR',
  'CLF',
  'UTM',
  'ARS',
  'PEN',
  'BRL',
  'MXN',
  'COP',
  'GBP',
  'JPY',
  'CNY',
];

const CODE = /^[A-Z]{3}$/;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const validUrl = (v: unknown) => (typeof v === 'string' && /^https:\/\/[^\s"<>]+$/.test(v) ? v : null);
const validDate = (v: unknown) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? v : null);

/** Valida la respuesta de la API: solo códigos de 3 letras con tasas positivas y finitas. */
export function sanitizeRates(raw: unknown): Rates | null {
  if (!isRecord(raw) || raw.base !== 'USD' || !isRecord(raw.rates)) return null;
  const fetchedAt = validDate(raw.fetchedAt);
  if (!fetchedAt) return null;
  const perUsd: Record<string, number> = {};
  for (const [code, value] of Object.entries(raw.rates)) {
    if (CODE.test(code) && typeof value === 'number' && Number.isFinite(value) && value > 0)
      perUsd[code] = value;
  }
  perUsd.USD = 1;
  if (Object.keys(perUsd).length < 2) return null;
  const sources: RateSourceInfo[] = [];
  for (const s of Array.isArray(raw.sources) ? raw.sources : []) {
    if (!isRecord(s) || typeof s.id !== 'string' || typeof s.name !== 'string') continue;
    const url = validUrl(s.url);
    if (!url) continue;
    sources.push({
      id: s.id.slice(0, 40),
      name: s.name.slice(0, 80),
      url,
      publishedAt: validDate(s.publishedAt),
    });
  }
  return { fetchedAt, stale: raw.stale === true, perUsd, sources };
}

export async function fetchRates(http: HttpClient, signal?: AbortSignal): Promise<Rates> {
  const rates = sanitizeRates(await http.get<unknown>('/rates', { signal }));
  if (!rates) throw new Error('Respuesta de tasas no válida');
  return rates;
}

/** Convierte un monto entre dos monedas pasando por el dólar. null si falta alguna tasa. */
export function convertCurrency(rates: Rates, value: number, from: string, to: string): number | null {
  const a = rates.perUsd[from];
  const b = rates.perUsd[to];
  if (a === undefined || b === undefined || !Number.isFinite(value)) return null;
  const result = (value / a) * b;
  return Number.isFinite(result) ? Number(result.toPrecision(12)) : null;
}

/** Nombre de la moneda en el idioma de la página (Intl), con UF y UTM chilenas propias. */
export function currencyName(code: string, locale: Locale, own: Readonly<Record<string, string>>): string {
  const mine = own[code];
  if (mine) return mine;
  try {
    const name = new Intl.DisplayNames([locale], { type: 'currency' }).of(code);
    if (name && name !== code) return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
  } catch {
    /* sin nombre: se usa el código */
  }
  return code;
}

/** Monedas disponibles: populares primero (en su orden) y luego el resto por nombre. */
export function currencyCodes(rates: Rates | null, locale: Locale, own: Readonly<Record<string, string>>) {
  const all = rates ? Object.keys(rates.perUsd) : [];
  const popular = POPULAR_CURRENCIES.filter((c) => all.includes(c));
  const rest = all
    .filter((c) => !popular.includes(c))
    .map((c) => [c, currencyName(c, locale, own)] as const)
    .sort((a, b) => a[1].localeCompare(b[1], locale))
    .map(([c]) => c);
  return { popular, rest };
}
