import { TECHNOLOGY_CATEGORIES } from '../../technology/data/technologyCategories';
import type {
  Technology,
  TechnologyCatalogSource,
  TechnologyRelationship,
} from '../../technology/types/technology.types';

/**
 * SOLO DESARROLLO (§29): catálogo sintético de N tecnologías para medir el universo con 25, 50,
 * 100 y 200 nodos. Se carga con `/skills?bench=100` únicamente en `npm run dev`; la build de
 * producción no lo incluye (import dinámico bajo import.meta.env.DEV). Nombres ficticios evidentes.
 */
export function syntheticCatalog(count: number): TechnologyCatalogSource {
  const categories = TECHNOLOGY_CATEGORIES;
  const technologies: Technology[] = Array.from({ length: count }, (_, i) => {
    const category = categories[i % categories.length];
    return {
      id: `bench-${i}`,
      slug: `bench-${i}`,
      name: `Bench ${String(i + 1).padStart(3, '0')}`,
      description: { es: 'Nodo sintético de medición.', en: 'Synthetic benchmark node.' },
      categoryIds: [category?.id ?? 'backend'],
      aliases: [],
      icon: { kind: 'monogram', text: 'B' },
      type: 'tool',
      knowledge: ['ownProjects'],
      tags: [],
      displayOrder: i,
      verification: 'devOnly',
      visible: true,
    };
  });
  const relationships: TechnologyRelationship[] = technologies.slice(1).map((tech, i) => ({
    id: `bench-rel-${i}`,
    sourceTechnologyId: tech.id,
    targetTechnologyId: technologies[Math.floor(i / 2)]?.id ?? 'bench-0',
    relationshipType: i % 2 ? 'integratesWith' : 'dependsOn',
    direction: i % 2 ? 'undirected' : 'directed',
    scope: { kind: 'general' },
    verification: 'devOnly',
    visible: true,
  }));
  return {
    categories: categories.map((c) => ({ ...c, verification: 'devOnly' })),
    technologies,
    relationships,
    projects: [],
    associations: [],
  };
}
