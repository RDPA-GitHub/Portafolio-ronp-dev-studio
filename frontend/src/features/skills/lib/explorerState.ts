import type {
  TechnologyCategoryId,
  TechnologyKnowledgeStatus,
  TechnologyRelationshipType,
  TechnologyType,
} from '../../technology/types/technology.types';
import { EMPTY_FILTER, type TechnologyFilter } from './filtering';

export type SkillsView = 'universe' | 'grid';
export const SKILLS_VIEWS: readonly SkillsView[] = ['universe', 'grid'];

/** Selección: una tecnología o una especialidad (las dos abren el panel de detalle). */
export type Selection =
  | { readonly kind: 'technology'; readonly id: string }
  | { readonly kind: 'category'; readonly id: TechnologyCategoryId };

export interface ExplorerState {
  readonly filter: TechnologyFilter;
  readonly view: SkillsView;
  readonly selection: Selection | null;
  readonly expanded: readonly TechnologyCategoryId[];
}

export type ExplorerAction =
  | { readonly type: 'query'; readonly query: string }
  | {
      readonly type: 'toggleFacet';
      readonly facet: 'categories' | 'statuses' | 'projects' | 'types' | 'relationTypes';
      readonly value: string;
    }
  | { readonly type: 'clearFilters' }
  | { readonly type: 'view'; readonly view: SkillsView }
  | { readonly type: 'select'; readonly selection: Selection | null }
  | { readonly type: 'toggleExpanded'; readonly id: TechnologyCategoryId }
  | { readonly type: 'expand'; readonly ids: readonly TechnologyCategoryId[] }
  | { readonly type: 'setExpanded'; readonly ids: readonly TechnologyCategoryId[] };

const toggle = <T>(list: readonly T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

export function explorerReducer(state: ExplorerState, action: ExplorerAction): ExplorerState {
  switch (action.type) {
    case 'query':
      return { ...state, filter: { ...state.filter, query: action.query } };
    case 'toggleFacet': {
      const filter: TechnologyFilter = { ...state.filter };
      const next = {
        categories: () => ({
          ...filter,
          categories: toggle(filter.categories, action.value as TechnologyCategoryId),
        }),
        statuses: () => ({
          ...filter,
          statuses: toggle(filter.statuses, action.value as TechnologyKnowledgeStatus),
        }),
        projects: () => ({ ...filter, projects: toggle(filter.projects, action.value) }),
        types: () => ({ ...filter, types: toggle(filter.types, action.value as TechnologyType) }),
        relationTypes: () => ({
          ...filter,
          relationTypes: toggle(filter.relationTypes, action.value as TechnologyRelationshipType),
        }),
      }[action.facet]();
      return { ...state, filter: next };
    }
    case 'clearFilters':
      return { ...state, filter: { ...EMPTY_FILTER, query: state.filter.query } };
    case 'view':
      return { ...state, view: action.view };
    case 'select':
      return { ...state, selection: action.selection };
    case 'toggleExpanded':
      return { ...state, expanded: toggle(state.expanded, action.id) };
    case 'expand':
      return { ...state, expanded: [...new Set([...state.expanded, ...action.ids])] };
    case 'setExpanded':
      return { ...state, expanded: [...action.ids] };
  }
}

/* ── Persistencia ────────────────────────────────────────────────────────────────────────
 * - Preferencia de vista: localStorage (dura entre visitas). Solo «universe» | «grid».
 * - Estado de exploración (búsqueda, filtros, selección, expansión): sessionStorage, para que
 *   sobreviva al cambio de idioma (que cambia de ruta) y a volver atrás, sin quedar para siempre.
 * Todo se valida al leer: un valor manipulado se descarta, nunca rompe la página. Nada sensible.
 */
export const VIEW_STORAGE_KEY = 'rds-skills-view';
export const SESSION_STORAGE_KEY = 'rds-skills-explorer';

const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

export function readViewPreference(storage: Pick<Storage, 'getItem'> | null): SkillsView | null {
  try {
    const value = storage?.getItem(VIEW_STORAGE_KEY);
    return value === 'universe' || value === 'grid' ? value : null;
  } catch {
    return null;
  }
}

export function writeViewPreference(storage: Pick<Storage, 'setItem'> | null, view: SkillsView) {
  try {
    storage?.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    /* almacenamiento no disponible (modo privado): la preferencia dura solo la visita */
  }
}

type Persisted = Pick<ExplorerState, 'filter' | 'selection' | 'expanded'>;

export function readSession(storage: Pick<Storage, 'getItem'> | null): Partial<Persisted> {
  try {
    const raw = storage?.getItem(SESSION_STORAGE_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as Record<string, unknown>;
    const f = (data.filter ?? {}) as Record<string, unknown>;
    const filter: TechnologyFilter = {
      query: typeof f.query === 'string' ? f.query.slice(0, 80) : '',
      categories: isStringArray(f.categories) ? (f.categories as TechnologyCategoryId[]) : [],
      statuses: isStringArray(f.statuses) ? (f.statuses as TechnologyKnowledgeStatus[]) : [],
      projects: isStringArray(f.projects) ? f.projects : [],
      types: isStringArray(f.types) ? (f.types as TechnologyType[]) : [],
      relationTypes: isStringArray(f.relationTypes) ? (f.relationTypes as TechnologyRelationshipType[]) : [],
    };
    const s = data.selection as Record<string, unknown> | null | undefined;
    const selection: Selection | null =
      s && typeof s.id === 'string' && (s.kind === 'technology' || s.kind === 'category')
        ? s.kind === 'technology'
          ? { kind: 'technology', id: s.id }
          : { kind: 'category', id: s.id as TechnologyCategoryId }
        : null;
    const expanded = isStringArray(data.expanded) ? (data.expanded as TechnologyCategoryId[]) : [];
    return { filter, selection, expanded };
  } catch {
    return {};
  }
}

export function writeSession(storage: Pick<Storage, 'setItem'> | null, state: ExplorerState) {
  try {
    const persisted: Persisted = {
      filter: state.filter,
      selection: state.selection,
      expanded: state.expanded,
    };
    storage?.setItem(SESSION_STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    /* sin almacenamiento: el estado dura solo mientras la página está abierta */
  }
}
