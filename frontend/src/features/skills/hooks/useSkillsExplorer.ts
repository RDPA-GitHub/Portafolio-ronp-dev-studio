import { useEffect, useMemo, useReducer } from 'react';
import { useLocation } from 'react-router';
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

/** Tecnología pedida por la URL (?tecnologia=id), p. ej. desde la galería de proyectos (P007). */
function linkedTechnology(catalog: TechnologyCatalog, search: string) {
  const id = new URLSearchParams(search).get('tecnologia');
  return catalog.technologies.find((t) => t.id === id) ?? null;
}

function init({ catalog, search }: { catalog: TechnologyCatalog; search: string }): ExplorerState {
  const session = readSession(storage('sessionStorage'));
  const linked = linkedTechnology(catalog, search);
  const expanded = session.expanded ?? INITIAL_EXPANDED;
  const category = linked?.categoryIds[0];
  return {
    // Con un enlace, sin filtros previos que pudieran ocultar la tecnología pedida.
    filter: linked ? EMPTY_FILTER : (session.filter ?? EMPTY_FILTER),
    view: readViewPreference(storage('localStorage')) ?? defaultView(),
    // El enlace manda sobre la selección de la sesión; su especialidad se despliega.
    selection: linked ? { kind: 'technology', id: linked.id } : (session.selection ?? null),
    expanded: category && !expanded.includes(category) ? [...expanded, category] : expanded,
  };
}

/**
 * Estado ÚNICO del explorador: lo comparten la búsqueda, los filtros, el universo, la cuadrícula y
 * el panel de detalle. Cambiar de vista conserva filtros y selección (§18).
 */
export function useSkillsExplorer(catalog: TechnologyCatalog) {
  const { search } = useLocation();
  const [state, dispatch] = useReducer(explorerReducer, { catalog, search }, init);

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
