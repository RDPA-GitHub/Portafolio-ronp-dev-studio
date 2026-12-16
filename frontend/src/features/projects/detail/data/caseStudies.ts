import type { ProjectCaseStudy } from '../types/caseStudy.types';

/**
 * Casos de estudio disponibles, uno por proyecto, cada uno en su propio fragmento (al abrir un
 * proyecto no se descargan las arquitecturas de los demás).
 *
 * Todos están pendientes de aprobación: en una publicación pública (VITE_PUBLIC_RELEASE=true,
 * constante de compilación) el registro queda vacío y sus módulos ni siquiera se compilan.
 * Un proyecto sin entrada aquí muestra su ficha del catálogo como caso «en preparación».
 */
export const CASE_STUDY_LOADERS: Readonly<Record<string, () => Promise<ProjectCaseStudy>>> =
  import.meta.env.VITE_PUBLIC_RELEASE === 'true'
    ? {}
    : {
        'ronp-dev-studio': () => import('./ronp-dev-studio.caseStudy').then((m) => m.CASE_STUDY),
      };
