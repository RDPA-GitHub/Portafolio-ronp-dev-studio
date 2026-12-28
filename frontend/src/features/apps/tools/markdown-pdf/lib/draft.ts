import { safeStorage } from '../../../../../utils/storage';

export type PageSize = 'a4' | 'letter';
export type Margins = 'normal' | 'narrow';
export type FontFamily = 'sans' | 'serif';

export interface PdfOptions {
  readonly size: PageSize;
  readonly margins: Margins;
  readonly font: FontFamily;
}

export interface Draft {
  readonly source: string;
  readonly options: PdfOptions;
}

export const DRAFT_KEY = 'rds-app-markdown-pdf';
export const DEFAULT_OPTIONS: PdfOptions = { size: 'a4', margins: 'normal', font: 'sans' };
/** Tope del borrador guardado y de los archivos que se abren (texto, no binarios). */
export const MAX_FILE_MB = 2;
export const MAX_SOURCE_LENGTH = MAX_FILE_MB * 1024 * 1024;

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Lee el borrador validando cada campo: un valor manipulado se descarta sin romper la página. */
export function readDraft(storage: Pick<Storage, 'getItem'> | null = null): Partial<Draft> {
  let raw: string | null;
  try {
    raw = storage ? storage.getItem(DRAFT_KEY) : safeStorage.get(DRAFT_KEY);
  } catch {
    return {};
  }
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as { source?: unknown; options?: Record<string, unknown> } | null;
    const source =
      typeof data?.source === 'string' && data.source.length <= MAX_SOURCE_LENGTH ? data.source : undefined;
    const o = data?.options ?? {};
    const options: PdfOptions = {
      size: pick(o.size, ['a4', 'letter'], DEFAULT_OPTIONS.size),
      margins: pick(o.margins, ['normal', 'narrow'], DEFAULT_OPTIONS.margins),
      font: pick(o.font, ['sans', 'serif'], DEFAULT_OPTIONS.font),
    };
    return source === undefined ? { options } : { source, options };
  } catch {
    return {};
  }
}

export function writeDraft(draft: Draft): void {
  if (draft.source.length > MAX_SOURCE_LENGTH) return;
  safeStorage.set(DRAFT_KEY, JSON.stringify(draft));
}
