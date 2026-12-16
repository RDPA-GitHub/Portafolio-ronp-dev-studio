import type { ContentPolicy } from '../../../app/config/contentPolicy';
import type { Locale } from '../../../i18n/config';
import { isPublishable } from '../../../services/content/publication';
import { CASE_STUDY_LOADERS } from '../detail/data/caseStudies';
import type { TechnologyCatalog } from '../../technology/types/technology.types';
import type {
  ProjectCatalog,
  ProjectCatalogSource,
  ProjectLinkView,
  ProjectTechnologyView,
  ProjectView,
} from '../types/project.types';

/* ── Validación de integridad (pruebas y, en P012, la API antes de publicar) ─────────────── */

export interface ProjectCatalogIssue {
  readonly kind:
    | 'duplicateId'
    | 'duplicateSlug'
    | 'invalidSlug'
    | 'unknownCategory'
    | 'unknownFamily'
    | 'unknownMedia'
    | 'mediaOfOtherProject'
    | 'unknownProject'
    | 'unknownTechnology'
    | 'selfRelationship'
    | 'unsafeLink'
    | 'unsafeMediaSource'
    | 'privateProject'
    | 'featuredWithoutOrder';
  readonly id: string;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Direcciones que nunca deben publicarse: privadas, locales, VPN (tailnet) o con puerto explícito. */
const INTERNAL_HOST =
  /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)|\.(local|internal|lan|ts\.net)$/i;

/** Enlace público seguro: https, sin credenciales, sin puerto ni dirección interna. */
export function isSafePublicUrl(href: string): boolean {
  try {
    const url = new URL(href);
    return (
      url.protocol === 'https:' &&
      url.username === '' &&
      url.password === '' &&
      url.port === '' &&
      !INTERNAL_HOST.test(url.hostname)
    );
  } catch {
    return false;
  }
}

/** Recurso propio servido por el portafolio (ruta absoluta del sitio, sin esquema ni consulta). */
/** Recurso propio del sitio (importado y servido por la build), nunca un origen externo. */
const isLocalMedia = (src: string) =>
  /^\/(assets|src|media)\/[A-Za-z0-9/_.-]+\.(webp|avif|jpg|png|mp4|webm)$/.test(src);

/**
 * Problemas del catálogo (lista vacía = íntegro). `technologyIds` son los ids del catálogo P006:
 * una tecnología destacada debe existir allí (no se duplican registros de tecnologías).
 */
export function validateProjectCatalog(
  source: ProjectCatalogSource,
  technologyIds: ReadonlySet<string>,
): readonly ProjectCatalogIssue[] {
  const issues: ProjectCatalogIssue[] = [];
  const seen = new Set<string>();
  const once = (scope: string, id: string) => {
    const key = `${scope}:${id}`;
    if (seen.has(key)) issues.push({ kind: 'duplicateId', id: key });
    seen.add(key);
  };
  const categories = new Set(source.categories.map((c) => c.id));
  const families = new Set(source.families.map((f) => f.id));
  const projects = new Set(source.projects.map((p) => p.id));
  const media = new Map(source.media.map((m) => [m.id, m]));
  source.categories.forEach((c) => {
    once('category', c.id);
  });
  source.families.forEach((f) => {
    once('family', f.id);
  });
  source.media.forEach((m) => {
    once('media', m.id);
    if (!projects.has(m.projectId)) issues.push({ kind: 'unknownProject', id: `media→${m.projectId}` });
    for (const s of [m.source, m.thumbnail, ...(m.poster ? [m.poster] : [])])
      if (!isLocalMedia(s.src)) issues.push({ kind: 'unsafeMediaSource', id: m.id });
  });
  const slugs = new Set<string>();
  for (const p of source.projects) {
    once('project', p.id);
    if (!SLUG.test(p.slug)) issues.push({ kind: 'invalidSlug', id: p.id });
    if (slugs.has(p.slug)) issues.push({ kind: 'duplicateSlug', id: p.slug });
    slugs.add(p.slug);
    if (p.visibility !== 'public') issues.push({ kind: 'privateProject', id: p.id });
    if (!families.has(p.familyId)) issues.push({ kind: 'unknownFamily', id: `${p.id}→${p.familyId}` });
    for (const c of p.categoryIds)
      if (!categories.has(c)) issues.push({ kind: 'unknownCategory', id: `${p.id}→${c}` });
    for (const id of p.mediaIds) {
      const m = media.get(id);
      if (!m) issues.push({ kind: 'unknownMedia', id: `${p.id}→${id}` });
      else if (m.projectId !== p.id) issues.push({ kind: 'mediaOfOtherProject', id: `${p.id}→${id}` });
    }
    for (const t of p.highlightTechnologyIds)
      if (!technologyIds.has(t)) issues.push({ kind: 'unknownTechnology', id: `${p.id}→${t}` });
    for (const link of p.links)
      if (!isSafePublicUrl(link.href)) issues.push({ kind: 'unsafeLink', id: p.id });
    if (p.featured && p.featuredOrder === undefined) issues.push({ kind: 'featuredWithoutOrder', id: p.id });
  }
  for (const r of source.relationships) {
    once('relationship', r.id);
    for (const end of [r.sourceProjectId, r.targetProjectId])
      if (!projects.has(end)) issues.push({ kind: 'unknownProject', id: `${r.id}→${end}` });
    if (r.sourceProjectId === r.targetProjectId) issues.push({ kind: 'selfRelationship', id: r.id });
  }
  return issues;
}

/* ── Resolución: política de publicación + idioma + tecnologías del catálogo P006 ────────── */

const PROJECT_STATUS_ORDER = {
  implemented: 0,
  pendingConfirmation: 1,
  planned: 2,
  evaluated: 3,
  discarded: 4,
};

/**
 * Catálogo listo para mostrar. Reglas:
 * - solo proyectos públicos y publicables; en publicación pública, además, solo fichas «published»;
 * - multimedia: publicable y, en publicación pública, autorizado por el propietario;
 * - enlaces: publicables y seguros (si no, el botón no existe);
 * - tecnologías: las del catálogo P006 YA resuelto (misma política, mismo idioma); nunca se copian;
 * - relaciones solo entre proyectos publicados; categorías y familias sin proyectos no aparecen.
 */
export function resolveProjectCatalog(
  source: ProjectCatalogSource,
  technologies: TechnologyCatalog,
  locale: Locale,
  policy: ContentPolicy,
): ProjectCatalog {
  const publicRelease = !policy.includePending;
  const media = new Map(
    source.media
      .filter((m) => isPublishable(m, policy) && (!publicRelease || m.publicationAuthorized))
      .map((m) => [m.id, m]),
  );

  const projects: ProjectView[] = source.projects
    .filter(
      (p) =>
        p.visibility === 'public' &&
        isPublishable(p, policy) &&
        p.publicationStatus !== 'draft' &&
        p.publicationStatus !== 'archived' &&
        (!publicRelease || p.publicationStatus === 'published'),
    )
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((p) => {
      const highlight = new Set(p.highlightTechnologyIds);
      const techs: ProjectTechnologyView[] = technologies.technologies
        .flatMap((t) => {
          const use = t.projects.find((u) => u.projectId === p.id);
          return use
            ? [{ id: t.id, name: t.name, status: use.status, highlighted: highlight.has(t.id) }]
            : [];
        })
        .sort(
          (a, b) =>
            Number(b.highlighted) - Number(a.highlighted) ||
            PROJECT_STATUS_ORDER[a.status] - PROJECT_STATUS_ORDER[b.status],
        );
      const links: ProjectLinkView[] = p.links
        .filter((l) => isPublishable(l, policy) && isSafePublicUrl(l.href))
        .map((l) => ({ kind: l.kind, href: l.href, ...(l.label ? { label: l.label[locale] } : {}) }));
      const view: ProjectView = {
        id: p.id,
        verification: p.verification,
        slug: p.slug,
        name: p.name,
        shortDescription: p.shortDescription[locale],
        description: p.description[locale],
        valueProposition: p.valueProposition[locale],
        categoryIds: p.categoryIds,
        productType: p.productType,
        familyId: p.familyId,
        developmentStatus: p.developmentStatus,
        deploymentStatus: p.deploymentStatus,
        branding: p.branding,
        media: p.mediaIds
          .flatMap((id) => {
            const m = media.get(id);
            return m?.projectId === p.id ? [m] : [];
          })
          .sort((a, b) => a.displayOrder - b.displayOrder)
          .map((m) => ({
            id: m.id,
            mediaType: m.mediaType,
            format: m.format,
            source: m.source,
            thumbnail: m.thumbnail,
            alt: m.altText[locale],
            caption: m.caption[locale],
            ...(m.poster ? { poster: m.poster } : {}),
          })),
        technologies: techs,
        featured: p.featured,
        displayOrder: p.displayOrder,
        links,
        // «Disponible» solo si el caso de estudio entra en esta build (la pública excluye lo pendiente).
        caseStudy:
          p.caseStudy === 'available' && !Object.hasOwn(CASE_STUDY_LOADERS, p.slug)
            ? 'inPreparation'
            : p.caseStudy,
        tags: p.tags,
        ...(p.statusNote ? { statusNote: p.statusNote[locale] } : {}),
        ...(p.featuredOrder !== undefined ? { featuredOrder: p.featuredOrder } : {}),
        ...(p.updatedAt ? { updatedAt: p.updatedAt } : {}),
      };
      return view;
    });

  const ids = new Set(projects.map((p) => p.id));
  const categories = source.categories
    .filter((c) => isPublishable(c, policy) && projects.some((p) => p.categoryIds.includes(c.id)))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name[locale],
      description: c.description[locale],
      glyph: c.glyph,
    }));
  const categoryIds = new Set(categories.map((c) => c.id));
  const families = source.families
    .filter((f) => isPublishable(f, policy) && projects.some((p) => p.familyId === f.id))
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((f) => ({ id: f.id, name: f.name[locale], description: f.description[locale] }));

  return {
    categories,
    families,
    projects: projects.map((p) => ({ ...p, categoryIds: p.categoryIds.filter((c) => categoryIds.has(c)) })),
    relationships: source.relationships
      .filter((r) => isPublishable(r, policy) && ids.has(r.sourceProjectId) && ids.has(r.targetProjectId))
      .map((r) => ({
        id: r.id,
        source: r.sourceProjectId,
        target: r.targetProjectId,
        type: r.relationshipType,
        status: r.implementationStatus,
        ...(r.description ? { description: r.description[locale] } : {}),
      })),
  };
}

/* ── Consultas del proveedor (§25) ─────────────────────────────────────────────────────── */

/** Destacados según el orden editorial (máx. 3). */
export const featuredProjects = (catalog: ProjectCatalog): readonly ProjectView[] =>
  catalog.projects
    .filter((p) => p.featured)
    .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
    .slice(0, 3);

export const projectBySlug = (catalog: ProjectCatalog, slug: string): ProjectView | undefined =>
  catalog.projects.find((p) => p.slug === slug);

/**
 * Tecnologías que comparten dos o más proyectos (vista Ecosystem). `confirmed` solo si TODOS los
 * proyectos que la comparten la tienen implementada; si alguno la tiene planificada o por
 * confirmar, la conexión se dibuja como no confirmada.
 */
export interface SharedTechnology {
  readonly id: string;
  readonly name: string;
  readonly projects: readonly { readonly id: string; readonly status: ProjectTechnologyView['status'] }[];
  readonly confirmed: boolean;
}

export function sharedTechnologies(catalog: ProjectCatalog): readonly SharedTechnology[] {
  const byTech = new Map<
    string,
    { name: string; projects: { id: string; status: ProjectTechnologyView['status'] }[] }
  >();
  for (const p of catalog.projects)
    for (const t of p.technologies) {
      if (t.status === 'discarded' || t.status === 'evaluated') continue;
      const entry = byTech.get(t.id) ?? { name: t.name, projects: [] };
      entry.projects.push({ id: p.id, status: t.status });
      byTech.set(t.id, entry);
    }
  return [...byTech.entries()]
    .filter(([, v]) => v.projects.length > 1)
    .map(([id, v]) => ({
      id,
      name: v.name,
      projects: v.projects,
      confirmed: v.projects.every((x) => x.status === 'implemented'),
    }))
    .sort((a, b) => b.projects.length - a.projects.length || Number(b.confirmed) - Number(a.confirmed));
}
