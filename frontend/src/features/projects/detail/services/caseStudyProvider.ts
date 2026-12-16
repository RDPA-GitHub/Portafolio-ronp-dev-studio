import { CASE_STUDY_LOADERS } from '../data/caseStudies';
import type { ProjectCaseStudy } from '../types/caseStudy.types';

/**
 * Origen de los casos de estudio (§35):
 * - local: módulos autorizados del repositorio, uno por proyecto y bajo demanda (hoy);
 * - api: `GET /api/v1/projects/{slug}` (P012), con el mismo contrato.
 * `null` = el proyecto no tiene caso de estudio. Un error de la API es un error: nunca se cae en
 * silencio a datos locales ni simulados.
 */
export interface CaseStudyProvider {
  readonly kind: 'local' | 'api';
  load(slug: string, signal: AbortSignal): Promise<ProjectCaseStudy | null>;
}

export const localCaseStudyProvider: CaseStudyProvider = {
  kind: 'local',
  load: async (slug) => {
    const loader = Object.hasOwn(CASE_STUDY_LOADERS, slug) ? CASE_STUDY_LOADERS[slug] : undefined;
    return loader ? loader() : null;
  },
};
