import type {
  CategoryView,
  TechnologyCatalog,
  TechnologyCategoryId,
  TechnologyRelationshipType,
  TechnologyView,
} from '../../technology/types/technology.types';
import { CORE_ID } from './layout';

/**
 * Modelo de presentación del Technology Universe (§24: TechnologyGraphNode / TechnologyGraphEdge).
 * Se DERIVA del catálogo, la búsqueda y el estado de expansión: no guarda datos profesionales.
 */
export type TechnologyGraphNode =
  | { readonly key: typeof CORE_ID; readonly kind: 'core' }
  | {
      readonly key: `category:${string}`;
      readonly kind: 'category';
      readonly category: CategoryView;
      /** Tecnologías (con la especialidad como principal) que cumplen el filtro. */
      readonly count: number;
      readonly expanded: boolean;
    }
  | {
      readonly key: `tech:${string}`;
      readonly kind: 'technology';
      readonly technology: TechnologyView;
      readonly categoryId: TechnologyCategoryId;
    };

export type TechnologyGraphEdge =
  | { readonly key: string; readonly kind: 'structure'; readonly source: string; readonly target: string }
  | {
      readonly key: string;
      readonly kind: 'relationship';
      readonly source: string;
      readonly target: string;
      readonly type: TechnologyRelationshipType;
      readonly directed: boolean;
      /** El otro extremo está en una especialidad contraída: la arista llega a esa especialidad. */
      readonly aggregated: boolean;
      readonly relationshipId: string;
    };

export interface TechnologyGraph {
  readonly nodes: readonly TechnologyGraphNode[];
  readonly edges: readonly TechnologyGraphEdge[];
  /** Ids de tecnología visibles por especialidad, en orden (entrada de computeLayout). */
  readonly sectors: readonly {
    readonly id: TechnologyCategoryId;
    readonly technologyIds: readonly string[];
  }[];
  /** Vecinos de cada nodo (para resaltar al pasar el puntero o seleccionar). */
  readonly neighbors: ReadonlyMap<string, ReadonlySet<string>>;
}

export const techKey = (id: string) => `tech:${id}` as const;
export const categoryKey = (id: string) => `category:${id}` as const;

export function buildGraph(
  catalog: TechnologyCatalog,
  results: readonly TechnologyView[],
  expanded: ReadonlySet<TechnologyCategoryId>,
  relationTypes: readonly TechnologyRelationshipType[],
): TechnologyGraph {
  const nodes: TechnologyGraphNode[] = [{ key: CORE_ID, kind: 'core' }];
  const edges: TechnologyGraphEdge[] = [];
  const primary = new Map<string, TechnologyCategoryId>();
  for (const t of catalog.technologies) if (t.categoryIds[0]) primary.set(t.id, t.categoryIds[0]);
  const visibleTech = new Set<string>();
  const sectors = catalog.categories.map((category) => {
    const matches = results.filter((t) => t.categoryIds[0] === category.id);
    const isExpanded = expanded.has(category.id) && matches.length > 0;
    nodes.push({
      key: categoryKey(category.id),
      kind: 'category',
      category,
      count: matches.length,
      expanded: isExpanded,
    });
    edges.push({
      key: `core>${category.id}`,
      kind: 'structure',
      source: CORE_ID,
      target: categoryKey(category.id),
    });
    const ids = isExpanded ? matches.map((t) => t.id) : [];
    for (const t of isExpanded ? matches : []) {
      visibleTech.add(t.id);
      nodes.push({ key: techKey(t.id), kind: 'technology', technology: t, categoryId: category.id });
      edges.push({
        key: `${category.id}>${t.id}`,
        kind: 'structure',
        source: categoryKey(category.id),
        target: techKey(t.id),
      });
    }
    return { id: category.id, technologyIds: ids };
  });

  const matched = new Set(results.map((t) => t.id));
  const seen = new Set<string>();
  const endpoint = (id: string) => {
    if (visibleTech.has(id)) return { key: techKey(id), aggregated: false };
    const category = primary.get(id);
    return matched.has(id) && category ? { key: categoryKey(category), aggregated: true } : null;
  };
  for (const r of catalog.relationships) {
    if (relationTypes.length > 0 && !relationTypes.includes(r.type)) continue;
    // Al menos un extremo debe ser un nodo de tecnología visible; el otro puede agregarse en su especialidad.
    if (!visibleTech.has(r.source) && !visibleTech.has(r.target)) continue;
    const a = endpoint(r.source);
    const b = endpoint(r.target);
    if (!a || !b || a.key === b.key) continue;
    const key = `${a.key}|${b.key}|${r.type}`;
    if (seen.has(key)) continue;
    seen.add(key);
    edges.push({
      key,
      kind: 'relationship',
      source: a.key,
      target: b.key,
      type: r.type,
      directed: r.directed,
      aggregated: a.aggregated || b.aggregated,
      relationshipId: r.id,
    });
  }

  const neighbors = new Map<string, Set<string>>();
  const link = (x: string, y: string) => {
    neighbors.set(x, (neighbors.get(x) ?? new Set()).add(y));
    neighbors.set(y, (neighbors.get(y) ?? new Set()).add(x));
  };
  for (const e of edges) link(e.source, e.target);
  return { nodes, edges, sectors, neighbors };
}
