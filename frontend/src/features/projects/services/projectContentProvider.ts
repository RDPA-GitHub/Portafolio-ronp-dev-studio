import { contentPolicy, type ContentPolicy } from '../../../app/config/contentPolicy';
import type { Locale } from '../../../i18n/config';
import type { TechnologyCatalog } from '../../technology/types/technology.types';
import { PROJECT_CATEGORIES } from '../data/projectCategories';
import { PROJECT_MEDIA } from '../data/projectMedia';
import { PROJECT_FAMILIES, PROJECT_RELATIONSHIPS } from '../data/projectRelationships';
import { PROJECTS } from '../data/projects';
import type { ProjectCatalogSource, ProjectView } from '../types/project.types';
import { featuredProjects, resolveProjectCatalog } from './projectCatalog';

/**
 * Origen del catálogo de proyectos (§25):
 * - local: datos autorizados del repositorio (hoy);
 * - api: P012, mismo contrato; la gestión administrativa (P013–P015) escribirá en ella.
 * Los datos de demostración (dev/syntheticProjects.ts) solo existen en desarrollo y se cargan aparte.
 * Un error de la API se muestra como error: NUNCA se cae en silencio a los datos locales.
 */
export type ProjectContentProvider =
  | { readonly kind: 'local'; readonly source: ProjectCatalogSource }
  | { readonly kind: 'api'; readonly load: (signal: AbortSignal) => Promise<ProjectCatalogSource> };

export const LOCAL_PROJECT_CATALOG: ProjectCatalogSource = {
  categories: PROJECT_CATEGORIES,
  families: PROJECT_FAMILIES,
  projects: PROJECTS,
  media: PROJECT_MEDIA,
  relationships: PROJECT_RELATIONSHIPS,
};

export const localProjectProvider: ProjectContentProvider = { kind: 'local', source: LOCAL_PROJECT_CATALOG };

const NO_TECHNOLOGIES = (locale: Locale): TechnologyCatalog => ({
  locale,
  categories: [],
  technologies: [],
  relationships: [],
  projects: [],
});

/**
 * Destacados para la portada, sin cargar el catálogo tecnológico (la portada no lo necesita y así
 * no pesa en su JavaScript). Mismas reglas de publicación que la galería.
 */
export function localFeaturedProjects(
  locale: Locale,
  policy: ContentPolicy = contentPolicy,
): readonly ProjectView[] {
  return featuredProjects(
    resolveProjectCatalog(LOCAL_PROJECT_CATALOG, NO_TECHNOLOGIES(locale), locale, policy),
  );
}

/** Nombre de una categoría en un idioma (portada). */
export const projectCategoryName = (id: string | undefined, locale: Locale): string =>
  PROJECT_CATEGORIES.find((c) => c.id === id)?.name[locale] ?? '';
