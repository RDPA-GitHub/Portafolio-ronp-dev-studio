import type { TechnologyRelationshipType } from '../../../technology/types/technology.types';

/**
 * Trazo de cada tipo de conexión (§16): el tipo se distingue por el patrón y por su nombre en la
 * leyenda, nunca solo por el color (WCAG 1.4.1). Mismo patrón en el mapa y en la leyenda.
 */
export const RELATION_DASH: Record<TechnologyRelationshipType, string | undefined> = {
  dependsOn: undefined,
  integratesWith: '9 5',
  complements: '1.5 5',
  partOfArchitecture: '14 4 2 4',
  testing: '6 3 1.5 3 1.5 3',
  deployment: '3 6',
  security: '10 3 10 8',
  automation: '4 3',
};

export const RELATION_TYPES: readonly TechnologyRelationshipType[] = [
  'dependsOn',
  'integratesWith',
  'complements',
  'partOfArchitecture',
  'testing',
  'deployment',
  'security',
  'automation',
];
