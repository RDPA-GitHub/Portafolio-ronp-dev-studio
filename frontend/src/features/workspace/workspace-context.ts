import { createContext, use } from 'react';
import type { ProjectsApi } from './projectsApi';

export const ProjectsApiContext = createContext<ProjectsApi | null>(null);

export function useProjectsApi(): ProjectsApi {
  const api = use(ProjectsApiContext);
  if (!api) throw new Error('useProjectsApi debe usarse dentro de <AppProviders>');
  return api;
}
