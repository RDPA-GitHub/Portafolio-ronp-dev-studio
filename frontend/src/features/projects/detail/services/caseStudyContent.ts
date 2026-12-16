import type { ContentPolicy } from '../../../../app/config/contentPolicy';
import { isPublishable, type Publishable } from '../../../../services/content/publication';
import { isSafePublicUrl } from '../../services/projectCatalog';
import type { ProjectCatalog, ProjectView } from '../../types/project.types';
import { ARCHITECTURE_LEVELS, type ArchitectureModel, type ProjectCaseStudy } from '../types/caseStudy.types';

/* ── Validación de integridad (pruebas y, en P012, la API antes de publicar) ─────────────── */

export interface CaseStudyIssue {
  readonly kind:
    | 'duplicateId'
    | 'unknownProject'
    | 'slugMismatch'
    | 'privateCaseStudy'
    | 'unknownTechnology'
    | 'unknownMedia'
    | 'unknownNode'
    | 'unknownEdge'
    | 'unknownParent'
    | 'invalidParentLevel'
    | 'invalidLevel'
    | 'selfEdge'
    | 'brokenFlow'
    | 'flowLevel'
    | 'unknownDecision'
    | 'unknownFeature'
    | 'unknownCategory'
    | 'unknownEvidence'
    | 'unknownMilestone'
    | 'unsafeLink'
    | 'sensitiveText';
  readonly id: string;
}

/**
 * Texto que nunca debe publicarse en un caso de estudio: direcciones IP, puertos explícitos,
 * nombres de red interna o VPN, rutas de servidor y cadenas con forma de secreto.
 */
const SENSITIVE =
  /\b(?:\d{1,3}\.){3}\d{1,3}\b|(?:localhost|127\.0\.0\.1)|:\d{2,5}\b|\.ts\.net\b|\.local\b|\.internal\b|\/(?:srv|home|etc|var|opt|root)\/|\b(?:password|passwd|secret|token|api[_-]?key)\s*=\s*\S|["'](?:password|passwd|secret|token|api[_-]?key)["']\s*:|\b(?:ghp|gho|sk|pk)_[A-Za-z0-9]{8,}/i;

/** Todas las cadenas de un valor (recorrido profundo) para revisar contenido sensible. */
function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const v of value) collectStrings(v, out);
  else if (value && typeof value === 'object') for (const v of Object.values(value)) collectStrings(v, out);
  return out;
}

export function validateArchitecture(
  model: ArchitectureModel,
  technologyIds: ReadonlySet<string>,
  decisionIds: ReadonlySet<string>,
) {
  const issues: CaseStudyIssue[] = [];
  const nodes = new Map(model.nodes.map((n) => [n.id, n]));
  const edges = new Map(model.edges.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const once = (id: string) => {
    if (seen.has(id)) issues.push({ kind: 'duplicateId', id });
    seen.add(id);
  };
  for (const n of model.nodes) {
    once(`node:${n.id}`);
    if (n.levels.length === 0 || n.levels.some((l) => !ARCHITECTURE_LEVELS.includes(l)))
      issues.push({ kind: 'invalidLevel', id: n.id });
    if (n.parentId !== undefined) {
      const parent = nodes.get(n.parentId);
      if (!parent) issues.push({ kind: 'unknownParent', id: `${n.id}→${n.parentId}` });
      else if (!parent.levels.includes('containers') || !n.levels.includes('components'))
        issues.push({ kind: 'invalidParentLevel', id: n.id });
    }
    for (const t of n.technologyIds)
      if (!technologyIds.has(t)) issues.push({ kind: 'unknownTechnology', id: `${n.id}→${t}` });
    for (const d of n.decisionIds ?? [])
      if (!decisionIds.has(d)) issues.push({ kind: 'unknownDecision', id: `${n.id}→${d}` });
  }
  for (const e of model.edges) {
    once(`edge:${e.id}`);
    for (const end of [e.sourceId, e.targetId])
      if (!nodes.has(end)) issues.push({ kind: 'unknownNode', id: `${e.id}→${end}` });
    if (e.sourceId === e.targetId) issues.push({ kind: 'selfEdge', id: e.id });
  }
  for (const f of model.flows) {
    once(`flow:${f.id}`);
    f.steps.forEach((step, index) => {
      const node = nodes.get(step.nodeId);
      if (!node) {
        issues.push({ kind: 'unknownNode', id: `${f.id}#${String(index)}` });
        return;
      }
      if (!node.levels.includes(f.level)) issues.push({ kind: 'flowLevel', id: `${f.id}#${String(index)}` });
      if (index === 0) return;
      // Cada paso llega por una conexión que une el paso anterior con este (en cualquier sentido).
      const previous = f.steps[index - 1]?.nodeId;
      const via = step.edgeId === undefined ? undefined : edges.get(step.edgeId);
      if (!via) {
        issues.push({ kind: 'unknownEdge', id: `${f.id}#${String(index)}` });
        return;
      }
      const ends = new Set([via.sourceId, via.targetId]);
      if (!ends.has(step.nodeId) || previous === undefined || !ends.has(previous))
        issues.push({ kind: 'brokenFlow', id: `${f.id}#${String(index)}` });
    });
  }
  return issues;
}

/**
 * Problemas del caso de estudio (lista vacía = íntegro). Comprueba identificadores, referencias al
 * catálogo de proyectos (P007) y tecnológico (P006), la arquitectura y que no haya texto sensible.
 */
export function validateCaseStudy(
  study: ProjectCaseStudy,
  projects: ReadonlyMap<string, { readonly slug: string; readonly mediaIds: readonly string[] }>,
  technologyIds: ReadonlySet<string>,
): readonly CaseStudyIssue[] {
  const issues: CaseStudyIssue[] = [];
  const project = projects.get(study.projectId);
  if (!project) issues.push({ kind: 'unknownProject', id: study.projectId });
  else if (project.slug !== study.slug) issues.push({ kind: 'slugMismatch', id: study.slug });
  if (study.visibility !== 'public') issues.push({ kind: 'privateCaseStudy', id: study.id });

  const unique = (scope: string, ids: readonly string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) issues.push({ kind: 'duplicateId', id: `${scope}:${id}` });
      seen.add(id);
    }
  };
  unique(
    'feature',
    study.features.map((f) => f.id),
  );
  unique(
    'featureCategory',
    study.featureCategories.map((c) => c.id),
  );
  unique(
    'architecture',
    study.architectures.map((a) => a.id),
  );
  unique(
    'decision',
    study.technicalDecisions.map((d) => d.id),
  );
  unique(
    'challenge',
    study.engineeringChallenges.map((c) => c.id),
  );
  unique(
    'security',
    study.securityControls.map((c) => c.id),
  );
  unique(
    'metric',
    study.performanceMetrics.map((m) => m.id),
  );
  unique(
    'milestone',
    study.milestones.map((m) => m.id),
  );
  unique(
    'evidence',
    study.evidence.map((e) => e.id),
  );
  unique(
    'demo',
    study.demos.map((d) => d.id),
  );

  const categories = new Set(study.featureCategories.map((c) => c.id));
  const features = new Set(study.features.map((f) => f.id));
  const media = new Set(project?.mediaIds ?? []);
  for (const f of study.features) {
    if (!categories.has(f.categoryId))
      issues.push({ kind: 'unknownCategory', id: `${f.id}→${f.categoryId}` });
    for (const d of f.dependsOn)
      if (!features.has(d)) issues.push({ kind: 'unknownFeature', id: `${f.id}→${d}` });
    for (const m of f.mediaIds) if (!media.has(m)) issues.push({ kind: 'unknownMedia', id: `${f.id}→${m}` });
  }
  const decisions = new Set(study.technicalDecisions.map((d) => d.id));
  for (const a of study.architectures) issues.push(...validateArchitecture(a, technologyIds, decisions));
  const evidence = new Set(study.evidence.map((e) => e.id));
  for (const m of study.performanceMetrics)
    if (m.evidenceId !== undefined && !evidence.has(m.evidenceId))
      issues.push({ kind: 'unknownEvidence', id: `${m.id}→${m.evidenceId}` });
  const milestones = new Set(study.milestones.map((m) => m.id));
  for (const m of study.milestones)
    for (const d of m.dependsOn ?? [])
      if (!milestones.has(d)) issues.push({ kind: 'unknownMilestone', id: `${m.id}→${d}` });
  for (const d of study.demos)
    if (d.href !== undefined && !isSafePublicUrl(d.href)) issues.push({ kind: 'unsafeLink', id: d.id });
  for (const text of collectStrings(study))
    if (SENSITIVE.test(text)) issues.push({ kind: 'sensitiveText', id: text.slice(0, 60) });
  return issues;
}

/* ── Resolución por política de publicación ──────────────────────────────────────────── */

const keep = <T extends Publishable>(items: readonly T[], policy: ContentPolicy): readonly T[] =>
  items.filter((i) => isPublishable(i, policy));

/** Arquitectura publicable: sin nodos ocultos ni las conexiones y flujos que dependían de ellos. */
function resolveArchitecture(model: ArchitectureModel, policy: ContentPolicy): ArchitectureModel {
  const nodes = keep(model.nodes, policy);
  const ids = new Set(nodes.map((n) => n.id));
  const edges = keep(model.edges, policy).filter((e) => ids.has(e.sourceId) && ids.has(e.targetId));
  const edgeIds = new Set(edges.map((e) => e.id));
  const flows = keep(model.flows, policy).filter((f) =>
    f.steps.every((s) => ids.has(s.nodeId) && (s.edgeId === undefined || edgeIds.has(s.edgeId))),
  );
  return { ...model, nodes, edges, flows };
}

/**
 * Caso de estudio listo para mostrar, o `null` si no puede publicarse con esta política. En una
 * publicación pública, además, solo los publicados. Las evidencias sin autorización del propietario
 * no se muestran en una publicación pública.
 */
export function resolveCaseStudy(study: ProjectCaseStudy, policy: ContentPolicy): ProjectCaseStudy | null {
  const publicRelease = !policy.includePending;
  if (
    study.visibility !== 'public' ||
    study.publicationStatus === 'draft' ||
    !isPublishable(study, policy) ||
    (publicRelease && study.publicationStatus !== 'published')
  )
    return null;
  const features = keep(study.features, policy);
  const featureIds = new Set(features.map((f) => f.id));
  return {
    ...study,
    featureCategories: keep(study.featureCategories, policy).filter((c) =>
      features.some((f) => f.categoryId === c.id),
    ),
    features: features.map((f) => ({ ...f, dependsOn: f.dependsOn.filter((d) => featureIds.has(d)) })),
    architectures: keep(study.architectures, policy)
      .map((a) => resolveArchitecture(a, policy))
      .filter((a) => a.nodes.length > 0),
    technicalDecisions: keep(study.technicalDecisions, policy),
    engineeringChallenges: keep(study.engineeringChallenges, policy),
    securityControls: keep(study.securityControls, policy),
    performanceMetrics: keep(study.performanceMetrics, policy),
    performanceNotes: keep(study.performanceNotes, policy),
    milestones: keep(study.milestones, policy),
    evidence: keep(study.evidence, policy).filter((e) => !publicRelease || e.publicationAuthorized),
    demos: keep(study.demos, policy).filter((d) => d.href === undefined || isSafePublicUrl(d.href)),
  };
}

/* ── Navegación entre proyectos ──────────────────────────────────────────────────────── */

export interface RelatedProject {
  readonly project: ProjectView;
  /** Tecnologías en común (coincidencia, NO dependencia). */
  readonly sharedTechnologies: readonly string[];
  readonly sameFamily: boolean;
  readonly sharedCategories: number;
}

/**
 * Proyectos relacionados: relaciones confirmadas primero, luego familia, categorías y tecnologías
 * implementadas en común. Excluye el actual; el catálogo ya excluye privados y borradores.
 */
export function relatedProjects(
  catalog: ProjectCatalog,
  current: ProjectView,
  max = 3,
): readonly RelatedProject[] {
  const mine = new Set(current.technologies.filter((t) => t.status === 'implemented').map((t) => t.id));
  const confirmed = new Set(
    catalog.relationships
      .filter((r) => r.status === 'confirmed' && (r.source === current.id || r.target === current.id))
      .map((r) => (r.source === current.id ? r.target : r.source)),
  );
  return catalog.projects
    .filter((p) => p.id !== current.id)
    .map((project) => {
      const shared = project.technologies.filter((t) => t.status === 'implemented' && mine.has(t.id));
      const sharedCategories = project.categoryIds.filter((c) => current.categoryIds.includes(c)).length;
      const sameFamily = project.familyId === current.familyId;
      const score =
        (confirmed.has(project.id) ? 100 : 0) + (sameFamily ? 10 : 0) + sharedCategories * 5 + shared.length;
      return { project, sharedTechnologies: shared.map((t) => t.name), sameFamily, sharedCategories, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.project.displayOrder - b.project.displayOrder)
    .slice(0, max)
    .map(({ project, sharedTechnologies, sameFamily, sharedCategories }) => ({
      project,
      sharedTechnologies,
      sameFamily,
      sharedCategories,
    }));
}

/** Anterior y siguiente según el orden editorial de la galería (circular). */
export function adjacentProjects(catalog: ProjectCatalog, current: ProjectView) {
  const list = catalog.projects;
  const index = list.findIndex((p) => p.id === current.id);
  if (index < 0 || list.length < 2) return { previous: undefined, next: undefined };
  return {
    previous: list[(index - 1 + list.length) % list.length],
    next: list[(index + 1) % list.length],
  };
}
