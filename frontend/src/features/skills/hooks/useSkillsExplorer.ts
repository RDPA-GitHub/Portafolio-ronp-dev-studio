import { useEffect, useMemo, useReducer } from 'react';
import type { TechnologyCatalog, TechnologyCategoryId } from '../../technology/types/technology.types';
import {
  explorerReducer,
  readSession,
  readViewPreference,
  writeSession,
  writeViewPreference,
  type ExplorerState,
  type SkillsView,
} from '../lib/explorerState';
import { applyFilter, buildSearchIndex, EMPTY_FILTER } from '../lib/filtering';

const storage = (kind: 'localStorage' | 'sessionStorage'): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window[kind];
  } catch {
    return null;
  }
};

/** Vista por defecto sin preferencia guardada: Cuadrícula en pantallas estrechas (§26), Universo si no. */
const defaultView = (): SkillsView =>
  typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 767px)').matches
    ? 'grid'
    : 'universe';

/**
 * Al llegar, todo contraído: núcleo + especialidades, legible de un vistazo. Expandir una
 * especialidad la encuadra (ver TechnologyUniverse).
 */
const INITIAL_EXPANDED: readonly TechnologyCategoryId[] = [];

function init(): ExplorerState {
  const session = readSession(storage('sessionStorage'));
  return {
    filter: session.filter ?? EMPTY_FILTER,
    view: readViewPreference(storage('localStorage')) ?? defaultView(),
    selection: session.selection ?? null,
    expanded: session.expanded ?? INITIAL_EXPANDED,
  };
}

/**
 * Estado ÚNICO del explorador: lo comparten la búsqueda, los filtros, el universo, la cuadrícula y
 * el panel de detalle. Cambiar de vista conserva filtros y selección (§18).
 */
export function useSkillsExplorer(catalog: TechnologyCatalog) {
  const [state, dispatch] = useReducer(explorerReducer, undefined, init);

  useEffect(() => {
    writeSession(storage('sessionStorage'), state);
  }, [state]);
  useEffect(() => {
    writeViewPreference(storage('localStorage'), state.view);
  }, [state.view]);

  const index = useMemo(() => buildSearchIndex(catalog), [catalog]);
  const results = useMemo(() => applyFilter(catalog, state.filter, index), [catalog, state.filter, index]);

  // Una selección que ya no existe en el catálogo (otro idioma, publicación) se descarta.
  const selection = useMemo(() => {
    const s = state.selection;
    if (!s) return null;
    const exists =
      s.kind === 'technology'
        ? catalog.technologies.some((t) => t.id === s.id)
        : catalog.categories.some((c) => c.id === s.id);
    return exists ? s : null;
  }, [catalog, state.selection]);

  const expanded = useMemo(
    () => new Set(state.expanded.filter((id) => catalog.categories.some((c) => c.id === id))),
    [catalog, state.expanded],
  );

  return { state, dispatch, results, selection, expanded };
}

export type SkillsExplorer = ReturnType<typeof useSkillsExplorer>;
