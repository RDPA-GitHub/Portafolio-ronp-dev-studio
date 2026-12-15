import type { ContentPolicy } from '../../../app/config/contentPolicy';
import type { Locale } from '../../../i18n/config';
import { isPublishable } from '../../../services/content/publication';
import { KNOWLEDGE_STATUSES } from '../data/knowledgeStatuses';
import type {
  RelationshipView,
  TechnologyCatalog,
  TechnologyCatalogSource,
  TechnologyKnowledgeStatus,
  TechnologyView,
} from '../types/technology.types';

/* ── Validación de integridad (pruebas y, en P012, la API antes de publicar) ─────────────── */

export interface CatalogIssue {
  readonly kind:
    | 'duplicateId'
    | 'unknownCategory'
    | 'unknownTechnology'
    | 'unknownProject'
    | 'selfRelationship'
    | 'duplicateRelationship'
    | 'duplicateAssociation'
    | 'unsafeDocumentationUrl'
    | 'emptyCategory';
  readonly id: string;
}

const isSafeDocUrl = (href: string) => {
  try {
    const url = new URL(href);
    return url.protocol === 'https:' && url.username === '' && url.password === '';
  } catch {
    return false;
  }
};

/** Devuelve los problemas del catálogo (lista vacía = íntegro). No corrige nada en silencio. */
export function validateCatalog(source: TechnologyCatalogSource): readonly CatalogIssue[] {
  const issues: CatalogIssue[] = [];
  const seen = new Set<string>();
  const once = (scope: string, id: string) => {
    const key = `${scope}:${id}`;
    if (seen.has(key)) issues.push({ kind: 'duplicateId', id: key });
    seen.add(key);
  };
  const categories = new Set(source.categories.map((c) => c.id));
  const technologies = new Set(source.technologies.map((t) => t.id));
  const projects = new Set(source.projects.map((p) => p.id));
  source.categories.forEach((c) => {
    once('category', c.id);
  });
  source.projects.forEach((p) => {
    once('project', p.id);
  });
  for (const tech of source.technologies) {
    once('technology', tech.id);
    for (const c of tech.categoryIds)
      if (!categories.has(c)) issues.push({ kind: 'unknownCategory', id: `${tech.id}→${c}` });
    if (tech.documentationUrl && !isSafeDocUrl(tech.documentationUrl))
      issues.push({ kind: 'unsafeDocumentationUrl', id: tech.id });
  }
  for (const c of source.categories)
    if (!source.technologies.some((t) => t.categoryIds.includes(c.id)))
      issues.push({ kind: 'emptyCategory', id: c.id });
  const pairs = new Set<string>();
  for (const r of source.relationships) {
    once('relationship', r.id);
    for (const end of [r.sourceTechnologyId, r.targetTechnologyId])
      if (!technologies.has(end)) issues.push({ kind: 'unknownTechnology', id: `${r.id}→${end}` });
    if (r.sourceTechnologyId === r.targetTechnologyId) issues.push({ kind: 'selfRelationship', id: r.id });
    if (r.scope.kind === 'project' && !projects.has(r.scope.projectId))
      issues.push({ kind: 'unknownProject', id: r.id });
    // Misma pareja y mismo tipo en el mismo ámbito, en cualquier sentido = duplicado.
    const scope = r.scope.kind === 'project' ? r.scope.projectId : 'general';
    const key =
      [r.sourceTechnologyId, r.targetTechnologyId].sort().join('|') + `|${r.relationshipType}|${scope}`;
    if (pairs.has(key)) issues.push({ kind: 'duplicateRelationship', id: r.id });
    pairs.add(key);
  }
  const uses = new Set<string>();
  for (const a of source.associations) {
    if (!technologies.has(a.technologyId))
      issues.push({ kind: 'unknownTechnology', id: `uso→${a.technologyId}` });
    if (!projects.has(a.projectId)) issues.push({ kind: 'unknownProject', id: `uso→${a.projectId}` });
    const key = `${a.technologyId}|${a.projectId}`;
    if (uses.has(key)) issues.push({ kind: 'duplicateAssociation', id: key });
    uses.add(key);
  }
  return issues;
}

/* ── Resolución: filtra por la política de publicación y traduce ────────────────────────── */

const RELEASE_OK = new Set(KNOWLEDGE_STATUSES.filter((s) => s.publicRelease).map((s) => s.id));
const STATUS_ORDER = new Map(KNOWLEDGE_STATUSES.map((s) => [s.id, s.order]));

/**
 * Catálogo listo para mostrar en un idioma. Reglas:
 * - registros no publicables (política) se descartan;
 * - en publicación pública (includePending = false), «pendiente de validación» no se muestra como
 *   capacidad: se quita ese contexto y, si era el único, la tecnología;
 * - una relación o un uso solo aparecen si todos sus extremos se publican (sin nodos huérfanos);
 * - una especialidad sin tecnologías publicadas no aparece.
 */
export function resolveCatalog(
  source: TechnologyCatalogSource,
  locale: Locale,
  policy: ContentPolicy,
): TechnologyCatalog {
  const publicRelease = !policy.includePending;
  const projects = source.projects
    .filter((p) => isPublishable(p, policy))
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const projectById = new Map(projects.map((p) => [p.id, p]));

  const knowledgeOf = (list: readonly TechnologyKnowledgeStatus[]) =>
    (publicRelease ? list.filter((k) => RELEASE_OK.has(k)) : [...list]).sort(
      (a, b) => (STATUS_ORDER.get(a) ?? 99) - (STATUS_ORDER.get(b) ?? 99),
    );

  const technologies: TechnologyView[] = source.technologies
    .filter((t) => isPublishable(t, policy))
    .flatMap((t) => {
      const knowledge = publicRelease ? knowledgeOf(t.knowledge) : [...t.knowledge];
      if (knowledge.length === 0) return [];
      const uses = source.associations
        .filter((a) => a.technologyId === t.id && isPublishable(a, policy) && projectById.has(a.projectId))
        .map((a) => {
          const project = projectById.get(a.projectId);
          return {
            projectId: a.projectId,
            projectName: project?.name ?? a.projectId,
            projectSlug: project?.slug ?? a.projectId,
            status: a.implementationStatus,
            ...(a.usageDescription ? { usage: a.usageDescription[locale] } : {}),
          };
        });
      const view: TechnologyView = {
        id: t.id,
        slug: t.slug,
        name: t.localizedName?.[locale] ?? t.name,
        description: t.description[locale],
        categoryIds: t.categoryIds,
        aliases: t.localizedName ? [...t.aliases, t.name] : t.aliases,
        icon: t.icon,
        type: t.type,
        knowledge,
        tags: t.tags,
        projects: uses,
        ...(t.applicationContext ? { applicationContext: t.applicationContext[locale] } : {}),
        ...(t.documentationUrl && isSafeDocUrl(t.documentationUrl)
          ? { documentationUrl: t.documentationUrl }
          : {}),
      };
      return [{ view, order: t.displayOrder }];
    })
    .sort((a, b) => a.order - b.order)
    .map((x) => x.view);

  const techIds = new Set(technologies.map((t) => t.id));
  const relationships: RelationshipView[] = source.relationships
    .filter(
      (r) =>
        isPublishable(r, policy) &&
        techIds.has(r.sourceTechnologyId) &&
        techIds.has(r.targetTechnologyId) &&
        (r.scope.kind === 'general' || projectById.has(r.scope.projectId)),
    )
    .map((r) => ({
      id: r.id,
      source: r.sourceTechnologyId,
      target: r.targetTechnologyId,
      type: r.relationshipType,
      directed: r.direction === 'directed',
      ...(r.scope.kind === 'project' ? { projectId: r.scope.projectId } : {}),
      ...(r.description ? { description: r.description[locale] } : {}),
    }));

  const categories = source.categories
    .filter((c) => isPublishable(c, policy) && technologies.some((t) => t.categoryIds.includes(c.id)))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((c) => ({
      id: c.id,
      name: c.name[locale],
      short: c.short[locale],
      description: c.description[locale],
      glyph: c.glyph,
    }));
  const categoryIds = new Set(categories.map((c) => c.id));

  return {
    locale,
    categories,
    // Una tecnología cuya especialidad principal no se publica tampoco (evita nodos huérfanos).
    technologies: technologies
      .filter((t) => t.categoryIds[0] !== undefined && categoryIds.has(t.categoryIds[0]))
      .map((t) => ({ ...t, categoryIds: t.categoryIds.filter((c) => categoryIds.has(c)) })),
    relationships,
    projects: projects.map((p) => ({ id: p.id, slug: p.slug, name: p.name, summary: p.summary[locale] })),
  };
}
