import { MAX_AMOUNT, MAX_AMOUNT_TEXT } from './number';
import { CATEGORY_IDS, DEFAULT_PAIR, findUnit, isCategory, type CategoryId } from './units';

/** Una conversión anotada en la hoja (queda fija: el resultado no cambia si cambian las tasas). */
export interface SheetRow {
  readonly id: string;
  readonly category: CategoryId;
  readonly amount: number;
  readonly from: string;
  readonly to: string;
  readonly result: number;
  /** Solo monedas: momento de las tasas usadas. */
  readonly ratesAt: string | null;
}

/** Contenido guardado en el historial: la hoja y el estado de la calculadora. */
export interface ConverterDraft {
  readonly name: string;
  readonly category: CategoryId;
  readonly amountText: string;
  readonly from: string;
  readonly to: string;
  readonly rows: readonly SheetRow[];
}

export const MAX_ROWS = 100;
export const MAX_SHEET_NAME = 80;
const CURRENCY = /^[A-Z]{3}$/;

export const validUnit = (category: CategoryId, id: unknown): id is string =>
  typeof id === 'string' && (category === 'currency' ? CURRENCY.test(id) : !!findUnit(category, id));

export function newDraft(name: string, category: CategoryId = 'currency'): ConverterDraft {
  const [from, to] = DEFAULT_PAIR[category];
  return { name, category, amountText: '1', from, to, rows: [] };
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const finite = (v: unknown, max = Number.MAX_VALUE): v is number =>
  typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= max;

function sanitizeRow(raw: unknown, index: number): SheetRow | null {
  if (!isRecord(raw) || !isCategory(raw.category)) return null;
  const { category } = raw;
  if (!validUnit(category, raw.from) || !validUnit(category, raw.to)) return null;
  if (!finite(raw.amount, MAX_AMOUNT) || !finite(raw.result)) return null;
  const ratesAt =
    category === 'currency' && typeof raw.ratesAt === 'string' && !Number.isNaN(Date.parse(raw.ratesAt))
      ? raw.ratesAt
      : null;
  const id = typeof raw.id === 'string' && /^[\w-]{1,40}$/.test(raw.id) ? raw.id : `fila-${String(index)}`;
  return { id, category, amount: raw.amount, from: raw.from, to: raw.to, result: raw.result, ratesAt };
}

/** Valida un contenido guardado. Lo que no se reconoce se descarta; si nada sirve, null. */
export function parseDraft(raw: unknown, fallbackName: string): ConverterDraft | null {
  if (!isRecord(raw)) return null;
  const category = isCategory(raw.category) ? raw.category : CATEGORY_IDS[0];
  const base = newDraft(fallbackName, category);
  const rows = (Array.isArray(raw.rows) ? raw.rows : [])
    .slice(0, MAX_ROWS)
    .map(sanitizeRow)
    .filter((r): r is SheetRow => r !== null);
  const ids = new Set<string>();
  const unique = rows.map((r, i) =>
    ids.has(r.id) ? { ...r, id: `fila-${String(i)}-${r.id}` } : (ids.add(r.id), r),
  );
  if (!isCategory(raw.category) && unique.length === 0) return null;
  const name =
    typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, MAX_SHEET_NAME) : fallbackName;
  return {
    name,
    category,
    amountText:
      typeof raw.amountText === 'string' ? raw.amountText.slice(0, MAX_AMOUNT_TEXT) : base.amountText,
    from: validUnit(category, raw.from) ? raw.from : base.from,
    to: validUnit(category, raw.to) ? raw.to : base.to,
    rows: unique,
  };
}

const csvCell = (value: string) => {
  // Evita la inyección de fórmulas al abrir el CSV en una planilla.
  const safe = /^[=+\-@\t\r]/.test(value) && !/^-?\d/.test(value) ? `'${value}` : value;
  return /[",;\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** CSV con punto y coma (abre bien en Excel en español) y BOM para los acentos. */
export function toCsv(header: readonly string[], lines: readonly (readonly string[])[]): string {
  return `\ufeff${[header, ...lines].map((line) => line.map(csvCell).join(';')).join('\r\n')}\r\n`;
}
