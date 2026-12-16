import { contentPolicy, type ContentPolicy } from '../../../app/config/contentPolicy';
import type { Locale } from '../../../i18n/config';
import { localFeaturedProjects, projectCategoryName } from '../../projects/services/projectContentProvider';
import type { FeaturedProject } from '../types/home.types';

/**
 * Proyectos destacados de la portada (todos los marcados en el catálogo): YA NO es un inventario propio. Salen del catálogo
 * compartido de proyectos (P007) con su orden editorial y las mismas reglas de publicación que la
 * galería: lo que cambia en el catálogo cambia en ambas secciones.
 */
export function homeFeaturedProjects(
  locale: Locale,
  policy: ContentPolicy = contentPolicy,
): readonly FeaturedProject[] {
  return localFeaturedProjects(locale, policy).map((p) => ({
    slug: p.slug,
    name: p.name,
    category: projectCategoryName(p.categoryIds[0], locale),
    summary: p.shortDescription,
    monogram: p.branding.monogram,
    gradient: p.branding.gradient,
    logo: p.branding.logo,
    technologies: [],
    status: p.verification === 'verified' ? 'approved' : 'pending-approval',
    branding: p.branding,
    media: p.media[0],
  }));
}
