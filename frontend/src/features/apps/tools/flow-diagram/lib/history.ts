import { safeStorage } from '../../../../../utils/storage';
import { sanitizeDiagram, type Diagram } from './model';

/*
 * Historial de diagramas en el localStorage de este navegador (nada sale del dispositivo).
 * Se valida todo al leer: un valor manipulado se descarta sin romper la página.
 */

export const HISTORY_KEY = 'rds-app-diagramas';
export const MAX_DIAGRAMS = 40;
/** Tope del texto guardado (los navegadores suelen dar ~5 MB por sitio). */
export const MAX_STORE_CHARS = 3_000_000;

export interface HistoryStore {
  readonly currentId: string | null;
  /** Del más reciente al más antiguo. */
  readonly items: readonly Diagram[];
}

export const EMPTY_STORE: HistoryStore = { currentId: null, items: [] };

export function readHistory(storage: Pick<Storage, 'getItem'> | null = null): HistoryStore {
  let raw: string | null;
  try {
    raw = storage ? storage.getItem(HISTORY_KEY) : safeStorage.get(HISTORY_KEY);
  } catch {
    return EMPTY_STORE;
  }
  if (!raw || raw.length > MAX_STORE_CHARS) return EMPTY_STORE;
  try {
    const data = JSON.parse(raw) as { currentId?: unknown; items?: unknown } | null;
    if (!Array.isArray(data?.items)) return EMPTY_STORE;
    const items: Diagram[] = [];
    const ids = new Set<string>();
    for (const item of data.items.slice(0, MAX_DIAGRAMS) as unknown[]) {
      const diagram = sanitizeDiagram(item);
      if (diagram && !ids.has(diagram.id)) {
        ids.add(diagram.id);
        items.push(diagram);
      }
    }
    items.sort((a, b) => b.updatedAt - a.updatedAt);
    const currentId = typeof data.currentId === 'string' && ids.has(data.currentId) ? data.currentId : null;
    return { currentId, items };
  } catch {
    return EMPTY_STORE;
  }
}

/** Devuelve false si no se pudo guardar (cuota llena, almacenamiento bloqueado o tope superado). */
export function writeHistory(store: HistoryStore, storage: Pick<Storage, 'setItem'> | null = null): boolean {
  const text = JSON.stringify(store);
  if (text.length > MAX_STORE_CHARS) return false;
  try {
    if (storage) storage.setItem(HISTORY_KEY, text);
    else {
      window.localStorage.setItem(HISTORY_KEY, text);
    }
    return true;
  } catch {
    return false;
  }
}

/** Agrega o reemplaza un diagrama y lo deja primero; si hay más del máximo cae el más antiguo. */
export function upsert(store: HistoryStore, diagram: Diagram, makeCurrent = true): HistoryStore {
  const rest = store.items.filter((d) => d.id !== diagram.id);
  const items = [diagram, ...rest].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_DIAGRAMS);
  if (!items.some((d) => d.id === diagram.id)) items[items.length - 1] = diagram;
  return { currentId: makeCurrent ? diagram.id : store.currentId, items };
}

export function removeFromHistory(store: HistoryStore, id: string): HistoryStore {
  const items = store.items.filter((d) => d.id !== id);
  return { currentId: store.currentId === id ? (items[0]?.id ?? null) : store.currentId, items };
}
