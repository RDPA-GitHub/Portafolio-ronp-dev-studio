export type PageSize = 'a4' | 'letter';
export type Margins = 'normal' | 'narrow';
export type FontFamily = 'sans' | 'serif';

export interface PdfOptions {
  readonly size: PageSize;
  readonly margins: Margins;
  readonly font: FontFamily;
}

/** Documento tal como se guarda en el historial personal: { source, options }. */
export interface Draft {
  readonly source: string;
  readonly options: PdfOptions;
}

export const DEFAULT_OPTIONS: PdfOptions = { size: 'a4', margins: 'normal', font: 'sans' };
/** Tope del documento guardado y de los archivos que se abren (texto, no binarios). */
/** Tope en KB (el historial acepta hasta 1 MB por proyecto, con margen para el formato). */
export const MAX_FILE_KB = 900;
export const MAX_SOURCE_LENGTH = MAX_FILE_KB * 1000;

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/**
 * Valida un documento guardado: un valor manipulado se descarta campo por campo sin romper la página.
 * Devuelve null si no hay texto válido.
 */
export function parseDraft(data: unknown): Draft | null {
  if (typeof data !== 'object' || data === null) return null;
  const { source, options } = data as { source?: unknown; options?: unknown };
  if (typeof source !== 'string' || source.length > MAX_SOURCE_LENGTH) return null;
  const o = (typeof options === 'object' && options !== null ? options : {}) as Record<string, unknown>;
  return {
    source,
    options: {
      size: pick(o.size, ['a4', 'letter'], DEFAULT_OPTIONS.size),
      margins: pick(o.margins, ['normal', 'narrow'], DEFAULT_OPTIONS.margins),
      font: pick(o.font, ['sans', 'serif'], DEFAULT_OPTIONS.font),
    },
  };
}
