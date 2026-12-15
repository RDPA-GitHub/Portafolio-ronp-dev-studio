import type {
  TechnologyCatalog,
  TechnologyCategoryId,
  TechnologyKnowledgeStatus,
  TechnologyRelationshipType,
  TechnologyType,
  TechnologyView,
} from '../../technology/types/technology.types';

/**
 * Filtro del explorador (§19). Semántica documentada y probada:
 * - dentro de una misma faceta, las opciones se combinan con O (cualquiera);
 * - entre facetas y con la búsqueda, con Y (todas deben cumplirse);
 * - una faceta vacía no filtra;
 * - `relationTypes` no oculta tecnologías: solo qué conexiones se dibujan (vacío = todas).
 */
export interface TechnologyFilter {
  readonly query: string;
  readonly categories: readonly TechnologyCategoryId[];
  readonly statuses: readonly TechnologyKnowledgeStatus[];
  readonly projects: readonly string[];
  readonly types: readonly TechnologyType[];
  readonly relationTypes: readonly TechnologyRelationshipType[];
}

export const EMPTY_FILTER: TechnologyFilter = {
  query: '',
  categories: [],
  statuses: [],
  projects: [],
  types: [],
  relationTypes: [],
};

export const activeFacetCount = (f: TechnologyFilter) =>
  f.categories.length + f.statuses.length + f.projects.length + f.types.length + f.relationTypes.length;

/** Minúsculas y sin acentos: «Autenticación» = «autenticacion». */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** Texto donde se busca cada tecnología: nombre, alias, especialidad, descripción, etiquetas,
 *  proyectos y tecnologías relacionadas. Se calcula una vez por catálogo (búsqueda local, sin red). */
export function buildSearchIndex(catalog: TechnologyCatalog): ReadonlyMap<string, string> {
  const names = new Map(catalog.technologies.map((t) => [t.id, t.name]));
  const categoryNames = new Map(catalog.categories.map((c) => [c.id, `${c.name} ${c.short}`]));
  const related = new Map<string, string[]>();
  for (const r of catalog.relationships) {
    related.set(r.source, [...(related.get(r.source) ?? []), names.get(r.target) ?? '']);
    related.set(r.target, [...(related.get(r.target) ?? []), names.get(r.source) ?? '']);
  }
  return new Map(
    catalog.technologies.map((t) => [
      t.id,
      normalize(
        [
          t.name,
          ...t.aliases,
          ...t.categoryIds.map((c) => categoryNames.get(c) ?? ''),
          t.description,
          ...t.tags,
          ...t.projects.map((p) => p.projectName),
          ...(related.get(t.id) ?? []),
        ].join(' · '),
      ),
    ]),
  );
}

const any = <T>(selected: readonly T[], values: readonly T[]) =>
  selected.length === 0 || values.some((v) => selected.includes(v));

/** Tecnologías que cumplen el filtro, en el orden del catálogo. */
export function applyFilter(
  catalog: TechnologyCatalog,
  filter: TechnologyFilter,
  index: ReadonlyMap<string, string>,
): readonly TechnologyView[] {
  const terms = normalize(filter.query).split(/\s+/).filter(Boolean);
  return catalog.technologies.filter(
    (t) =>
      any(filter.categories, t.categoryIds) &&
      any(filter.statuses, t.knowledge) &&
      any(
        filter.projects,
        t.projects.map((p) => p.projectId),
      ) &&
      any(filter.types, [t.type]) &&
      terms.every((term) => (index.get(t.id) ?? '').includes(term)),
  );
}
