import { TECHNOLOGY_CATEGORIES } from '../data/technologyCategories';
import { TECHNOLOGIES } from '../data/technologies';
import { TECHNOLOGY_PROJECT_ASSOCIATIONS, TECHNOLOGY_PROJECTS } from '../data/technologyProjects';
import { TECHNOLOGY_RELATIONSHIPS } from '../data/technologyRelationships';
import type { TechnologyCatalogSource } from '../types/technology.types';

/**
 * Origen del catálogo tecnológico. Local hoy (sin red: el mapa pinta en el primer cuadro);
 * en P012, `api` cumplirá el mismo contrato. Un error de la API se muestra como error:
 * NUNCA se cae en silencio a los datos locales.
 */
export type TechnologyContentProvider =
  | { readonly kind: 'local'; readonly source: TechnologyCatalogSource }
  | { readonly kind: 'api'; readonly load: (signal: AbortSignal) => Promise<TechnologyCatalogSource> };

export const LOCAL_TECHNOLOGY_CATALOG: TechnologyCatalogSource = {
  categories: TECHNOLOGY_CATEGORIES,
  technologies: TECHNOLOGIES,
  relationships: TECHNOLOGY_RELATIONSHIPS,
  projects: TECHNOLOGY_PROJECTS,
  associations: TECHNOLOGY_PROJECT_ASSOCIATIONS,
};

export const localTechnologyProvider: TechnologyContentProvider = {
  kind: 'local',
  source: LOCAL_TECHNOLOGY_CATALOG,
};
