import { NAV_ITEMS } from '../../app/navigation';
import { DEFAULT_LOCALE, LOCALES } from '../../i18n/config';
import { postVisit, type VisitPayload } from './visitsApi';

/**
 * Registro anónimo de visitas.
 *
 * - Solo se envía la sección y dos booleanos: «primera visita del día al sitio» y «primera visita
 *   del día a esta sección». Nada de IP, cookies, identificadores ni huellas del navegador.
 * - Esos booleanos los decide este navegador con una marca local `{ day, sections }` que se
 *   reinicia cada día y nunca sale del equipo.
 * - Se respeta «No rastrear» (DNT) y Global Privacy Control: con cualquiera activo no se envía nada.
 */

export type VisitSection = (typeof NAV_ITEMS)[number]['id'];

export const VISIT_STORAGE_KEY = 'rds-visitas';

/** Sección pública de una ruta, o null si no se cuenta (estado del sistema, 404…). */
export function sectionForPath(pathname: string): VisitSection | null {
  const parts = pathname.split('/').filter(Boolean);
  const first = parts[0];
  if (first && first !== DEFAULT_LOCALE && (LOCALES as readonly string[]).includes(first)) parts.shift();
  const segment = parts[0] ?? '';
  return NAV_ITEMS.find((item) => item.path === segment)?.id ?? null;
}

/** Fecha local AAAA-MM-DD. */
export function localDay(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export interface VisitMark {
  readonly day: string;
  readonly sections: readonly string[];
}

/** Lee la marca del día; una marca de otro día o dañada equivale a «sin visitas hoy». */
export function readMark(raw: string | null, day: string): VisitMark {
  try {
    const data: unknown = raw ? JSON.parse(raw) : null;
    if (
      typeof data === 'object' &&
      data !== null &&
      'day' in data &&
      'sections' in data &&
      data.day === day &&
      Array.isArray(data.sections)
    ) {
      const sections = (data.sections as unknown[]).filter((s): s is string => typeof s === 'string');
      return { day, sections: sections.slice(0, 32) };
    }
  } catch {
    // Marca ilegible: se empieza el día de cero.
  }
  return { day, sections: [] };
}

export function visitFlags(mark: VisitMark, section: VisitSection): Omit<VisitPayload, 'section'> {
  return {
    newVisitorToday: mark.sections.length === 0,
    newSectionVisitorToday: !mark.sections.includes(section),
  };
}

export function nextMark(mark: VisitMark, section: VisitSection): VisitMark {
  return mark.sections.includes(section) ? mark : { day: mark.day, sections: [...mark.sections, section] };
}

interface PrivacySignals {
  readonly doNotTrack?: string | null;
  readonly globalPrivacyControl?: boolean;
}

export function trackingAllowed(nav: PrivacySignals | undefined): boolean {
  if (!nav) return false;
  return nav.doNotTrack !== '1' && nav.globalPrivacyControl !== true;
}

/* ---------- Estado compartido: visitas registradas en esta pestaña ---------- */

let enabled = import.meta.env.MODE !== 'test';
let pending: Promise<void> = Promise.resolve();
let recorded = 0;
const listeners = new Set<() => void>();
/** Respaldo cuando localStorage no está disponible (modo privado estricto). */
let memoryMark: string | null = null;

/** Las pruebas lo activan explícitamente; en el sitio está siempre activo. */
export function configureVisits(options: { readonly enabled: boolean }): void {
  enabled = options.enabled;
}

export const visitsEnabled = (): boolean => enabled;

export const visitStore = {
  subscribe: (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getRecorded: (): number => recorded,
  /** Se resuelve cuando terminó el último envío (con o sin éxito). */
  settled: (): Promise<void> => pending,
};

interface TrackDeps {
  readonly now?: Date;
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  readonly nav?: PrivacySignals | undefined;
  readonly send?: (payload: VisitPayload) => Promise<void>;
}

function defaultStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * Registra la vista de una ruta. Devuelve el cuerpo enviado, o null si no se envió nada
 * (ruta no contada, privacidad del navegador o desactivado).
 */
export function recordVisit(pathname: string, deps: TrackDeps = {}): VisitPayload | null {
  if (!enabled) return null;
  const section = sectionForPath(pathname);
  if (!section) return null;
  if (!trackingAllowed('nav' in deps ? deps.nav : globalThis.navigator)) return null;

  const storage = 'storage' in deps ? (deps.storage ?? null) : defaultStorage();
  const day = localDay(deps.now ?? new Date());
  let raw: string | null;
  try {
    raw = storage ? storage.getItem(VISIT_STORAGE_KEY) : memoryMark;
  } catch {
    raw = memoryMark;
  }
  const mark = readMark(raw, day);
  const payload: VisitPayload = { section, ...visitFlags(mark, section) };
  // La marca se guarda antes de enviar: dos navegaciones rápidas no cuentan dos visitantes.
  const next = JSON.stringify(nextMark(mark, section));
  memoryMark = next;
  try {
    storage?.setItem(VISIT_STORAGE_KEY, next);
  } catch {
    // Sin almacenamiento: queda la marca en memoria de esta pestaña.
  }

  const send = deps.send ?? postVisit;
  pending = pending.then(() =>
    send(payload).then(
      () => {
        recorded += 1;
        listeners.forEach((listener) => {
          listener();
        });
      },
      () => undefined, // El contador nunca interrumpe la navegación.
    ),
  );
  return payload;
}
