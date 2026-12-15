import { normalize } from '../../../utils/text';
import type {
  ProjectCatalog,
  ProjectDevelopmentStatus,
  ProjectProductType,
  ProjectView,
} from '../types/project.types';

/**
 * Búsqueda, filtros y orden de la galería (§18–§19). Todo local y sin red; la misma forma servirá
 * para una búsqueda en la API (P012): el filtro es un objeto serializable en la URL.
 *
 * Semántica: dentro de una misma dimensión, O (cualquiera de las elegidas); entre dimensiones, Y.
 */
export interface ProjectFilter {
  readonly query: string;
  readonly categories: readonly string[];
  readonly technologies: readonly string[];
  readonly statuses: readonly ProjectDevelopmentStatus[];
  readonly types: readonly ProjectProductType[];
  readonly demo: boolean;
  readonly caseStudy: boolean;
  readonly featured: boolean;
}

export type ProjectSort = 'relevance' | 'featured' | 'name' | 'updated';
export type ProjectsView = 'showcase' | 'ecosystem';

export interface GalleryState {
  readonly filter: ProjectFilter;
  readonly sort: ProjectSort;
  readonly view: ProjectsView;
  /** Proyecto con la vista previa abierta (slug). */
  readonly preview: string | null;
}

export const EMPTY_PROJECT_FILTER: ProjectFilter = {
  query: '',
  categories: [],
  technologies: [],
  statuses: [],
  types: [],
  demo: false,
  caseStudy: false,
  featured: false,
};

export const DEFAULT_GALLERY_STATE: GalleryState = {
  filter: EMPTY_PROJECT_FILTER,
  sort: 'relevance',
  view: 'showcase',
  preview: null,
};

export const activeFilterCount = (f: ProjectFilter) =>
  f.categories.length +
  f.technologies.length +
  f.statuses.length +
  f.types.length +
  Number(f.demo) +
  Number(f.caseStudy) +
  Number(f.featured);

/* ── Opciones disponibles: solo las que tienen datos reales (§19) ───────────────────────── */

export const hasDemo = (p: ProjectView) => p.links.some((l) => l.kind === 'demo');
export const hasCaseStudy = (p: ProjectView) => p.caseStudy === 'available';

export interface FilterOptions {
  readonly categories: readonly string[];
  readonly technologies: readonly string[];
  readonly statuses: readonly ProjectDevelopmentStatus[];
  readonly types: readonly ProjectProductType[];
  readonly demo: boolean;
  readonly caseStudy: boolean;
  readonly featured: boolean;
  readonly updated: boolean;
}

const unique = <T>(values: readonly T[]) => [...new Set(values)];

export function filterOptions(catalog: ProjectCatalog): FilterOptions {
  const p = catalog.projects;
  return {
    categories: catalog.categories.map((c) => c.id),
    // Tecnologías implementadas o por confirmar en algún proyecto, en orden de aparición.
    technologies: unique(
      p.flatMap((x) => x.technologies.filter((t) => t.status !== 'discarded').map((t) => t.id)),
    ),
    statuses: unique(p.map((x) => x.developmentStatus)),
    types: unique(p.map((x) => x.productType)),
    demo: p.some(hasDemo),
    caseStudy: p.some(hasCaseStudy),
    featured: p.some((x) => x.featured),
    // Ordenar por actualización solo si TODOS tienen fecha verificada (no se inventan fechas).
    updated: p.length > 0 && p.every((x) => x.updatedAt !== undefined),
  };
}

/* ── Índice de búsqueda ─────────────────────────────────────────────────────────────────── */

export interface SearchLabels {
  readonly category: (id: string) => string;
  readonly type: (type: ProjectProductType) => string;
  readonly family: (id: string) => string;
}

/** Texto donde se busca cada proyecto: nombre, descripciones, categoría, tecnologías, etiquetas,
 *  tipo, familia y productos relacionados. Se calcula una vez por catálogo e idioma. */
export function buildProjectIndex(
  catalog: ProjectCatalog,
  labels: SearchLabels,
): ReadonlyMap<string, string> {
  const names = new Map(catalog.projects.map((p) => [p.id, p.name]));
  return new Map(
    catalog.projects.map((p) => {
      const related = catalog.relationships
        .filter((r) => r.source === p.id || r.target === p.id)
        .map((r) => names.get(r.source === p.id ? r.target : r.source) ?? '');
      return [
        p.id,
        normalize(
          [
            p.name,
            p.slug,
            p.shortDescription,
            p.description,
            p.valueProposition,
            ...p.categoryIds.map(labels.category),
            ...p.technologies.flatMap((t) => [t.name, t.id]),
            ...p.tags,
            labels.type(p.productType),
            labels.family(p.familyId),
            ...related,
          ].join(' \u0001 '),
        ),
      ];
    }),
  );
}

/* ── Filtro y orden ─────────────────────────────────────────────────────────────────────── */

const anyOf = <T>(selected: readonly T[], values: readonly T[]) =>
  selected.length === 0 || selected.some((s) => values.includes(s));

export function matchesFilter(p: ProjectView, f: ProjectFilter, index: ReadonlyMap<string, string>): boolean {
  const terms = normalize(f.query).split(/\s+/).filter(Boolean);
  const text = index.get(p.id) ?? '';
  return (
    terms.every((term) => text.includes(term)) &&
    anyOf(f.categories, p.categoryIds) &&
    anyOf(
      f.technologies,
      p.technologies.filter((t) => t.status !== 'discarded').map((t) => t.id),
    ) &&
    anyOf(f.statuses, [p.developmentStatus]) &&
    anyOf(f.types, [p.productType]) &&
    (!f.demo || hasDemo(p)) &&
    (!f.caseStudy || hasCaseStudy(p)) &&
    (!f.featured || p.featured)
  );
}

/** Relevancia: coincidencia en el nombre > al inicio del nombre > en el resto; luego orden editorial. */
function relevance(p: ProjectView, query: string): number {
  const q = normalize(query);
  if (!q) return 0;
  const name = normalize(p.name);
  if (name === q) return 3;
  if (name.startsWith(q)) return 2;
  if (name.includes(q)) return 1;
  return 0;
}

export function sortProjects(
  projects: readonly ProjectView[],
  sort: ProjectSort,
  query: string,
  locale: string,
): readonly ProjectView[] {
  const list = [...projects];
  const editorial = (a: ProjectView, b: ProjectView) => a.displayOrder - b.displayOrder;
  switch (sort) {
    case 'relevance':
      return list.sort((a, b) => relevance(b, query) - relevance(a, query) || editorial(a, b));
    case 'featured':
      return list.sort(
        (a, b) =>
          Number(b.featured) - Number(a.featured) ||
          (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99) ||
          editorial(a, b),
      );
    case 'name':
      return list.sort((a, b) => a.name.localeCompare(b.name, locale, { sensitivity: 'base' }));
    case 'updated':
      return list.sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '') || editorial(a, b));
  }
}

export function applyProjectFilter(
  catalog: ProjectCatalog,
  filter: ProjectFilter,
  sort: ProjectSort,
  index: ReadonlyMap<string, string>,
  locale: string,
): readonly ProjectView[] {
  return sortProjects(
    catalog.projects.filter((p) => matchesFilter(p, filter, index)),
    sort,
    filter.query,
    locale,
  );
}

/* ── URL: compartir una vista filtrada (§19) ────────────────────────────────────────────── */

const SORTS: readonly ProjectSort[] = ['relevance', 'featured', 'name', 'updated'];
const VIEWS: readonly ProjectsView[] = ['showcase', 'ecosystem'];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_QUERY = 80;

const list = (params: URLSearchParams, key: string) =>
  (params.get(key) ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => SLUG.test(x) || /^[a-zA-Z]+$/.test(x))
    .slice(0, 20);

/**
 * Lee el estado desde la URL. Todo valor desconocido se descarta (no se refleja tal cual): ids que
 * no existen en el catálogo se quitan al aplicar `sanitizeState`.
 */
export function readGalleryState(params: URLSearchParams): GalleryState {
  const sort = params.get('orden');
  const view = params.get('vista');
  const preview = params.get('proyecto');
  return {
    filter: {
      query: (params.get('q') ?? '').slice(0, MAX_QUERY),
      categories: list(params, 'categoria'),
      technologies: list(params, 'tecnologia'),
      statuses: list(params, 'estado') as ProjectDevelopmentStatus[],
      types: list(params, 'tipo') as ProjectProductType[],
      demo: params.get('demo') === '1',
      caseStudy: params.get('caso') === '1',
      featured: params.get('destacados') === '1',
    },
    sort: SORTS.find((s) => s === sort) ?? 'relevance',
    view: VIEWS.find((v) => v === view) ?? 'showcase',
    preview: preview && SLUG.test(preview) ? preview : null,
  };
}

/** Quita del estado lo que el catálogo no ofrece (ids inexistentes, opciones sin datos). */
export function sanitizeState(
  state: GalleryState,
  options: FilterOptions,
  slugs: ReadonlySet<string>,
): GalleryState {
  const f = state.filter;
  return {
    filter: {
      query: f.query,
      categories: f.categories.filter((x) => options.categories.includes(x)),
      technologies: f.technologies.filter((x) => options.technologies.includes(x)),
      statuses: f.statuses.filter((x) => options.statuses.includes(x)),
      types: f.types.filter((x) => options.types.includes(x)),
      demo: f.demo && options.demo,
      caseStudy: f.caseStudy && options.caseStudy,
      featured: f.featured && options.featured,
    },
    sort: state.sort === 'updated' && !options.updated ? 'relevance' : state.sort,
    view: state.view,
    preview: state.preview && slugs.has(state.preview) ? state.preview : null,
  };
}

/** Escribe el estado en la URL; los valores por defecto no se escriben (URLs cortas y estables). */
export function writeGalleryState(state: GalleryState, base: URLSearchParams): URLSearchParams {
  const params = new URLSearchParams(base);
  const set = (key: string, value: string | null) => {
    if (value) params.set(key, value);
    else params.delete(key);
  };
  const f = state.filter;
  set('q', f.query.trim() ? f.query.slice(0, MAX_QUERY) : null);
  set('categoria', f.categories.join(','));
  set('tecnologia', f.technologies.join(','));
  set('estado', f.statuses.join(','));
  set('tipo', f.types.join(','));
  set('demo', f.demo ? '1' : null);
  set('caso', f.caseStudy ? '1' : null);
  set('destacados', f.featured ? '1' : null);
  set('orden', state.sort === 'relevance' ? null : state.sort);
  set('vista', state.view === 'showcase' ? null : state.view);
  set('proyecto', state.preview);
  return params;
}
