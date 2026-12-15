import { LOCAL_PROJECT_CATALOG } from '../services/projectContentProvider';
import type { Project, ProjectCatalogSource } from '../types/project.types';

/**
 * SOLO DESARROLLO (§34): catálogo sintético de N proyectos para medir búsqueda, filtros y
 * renderizado con catálogos grandes. Se carga con import() dinámico desde `?bench=N` únicamente en
 * modo desarrollo: no entra en el catálogo profesional ni en la build de producción.
 * Los registros son `devOnly` y sus nombres dicen «Demo».
 */
export function syntheticProjects(n: number): ProjectCatalogSource {
  const statuses: Project['developmentStatus'][] = [
    'concept',
    'prototype',
    'inDevelopment',
    'beta',
    'production',
  ];
  const categories = LOCAL_PROJECT_CATALOG.categories.map((c) => c.id);
  const techs = ['java', 'spring-boot', 'react', 'typescript', 'postgresql', 'docker', 'linux', 'python'];
  const projects: Project[] = Array.from({ length: n }, (_, i) => ({
    id: `demo-${String(i + 1)}`,
    slug: `demo-${String(i + 1)}`,
    name: `Demo ${String(i + 1)}`,
    shortDescription: {
      es: `Proyecto sintético ${String(i + 1)} para medición.`,
      en: `Synthetic project ${String(i + 1)} for measurement.`,
    },
    description: { es: 'Registro de desarrollo.', en: 'Development record.' },
    valueProposition: { es: 'Medición.', en: 'Measurement.' },
    categoryIds: [categories[i % categories.length] ?? 'experimental'],
    productType:
      (['webPlatform', 'saas', 'mobileApp', 'aiSystem', 'devTool'] as const)[i % 5] ?? 'webPlatform',
    familyId: 'own-products',
    developmentStatus: statuses[i % statuses.length] ?? 'concept',
    deploymentStatus: 'notDeployed',
    publicationStatus: 'inReview',
    visibility: 'public',
    branding: {
      gradient: [`hsl(${String((i * 47) % 360)} 80% 55%)`, `hsl(${String((i * 47 + 60) % 360)} 80% 45%)`],
      accent: `hsl(${String((i * 47) % 360)} 80% 60%)`,
      surface: '#07101f',
      logo: null,
      monogram: `D${String((i % 9) + 1)}`,
    },
    mediaIds: [],
    highlightTechnologyIds: [techs[i % techs.length] ?? 'java'],
    featured: i < 3,
    ...(i < 3 ? { featuredOrder: i + 1 } : {}),
    displayOrder: i + 1,
    links: [],
    caseStudy: 'none',
    tags: ['demo'],
    verification: 'devOnly',
    visible: true,
  }));
  return { ...LOCAL_PROJECT_CATALOG, projects, media: [], relationships: [] };
}
