import { useState, type ReactNode } from 'react';
import { config } from '../config/env';
import { createContentSource } from '../../services/content/createContentSource';
import type { ContentSource } from '../../services/content/ContentSource';
import { apiHttp, type AccountApi } from '../../features/account/accountApi';
import { AuthProvider } from '../../features/account/AuthProvider';
import { createProjectsApi, type ProjectsApi } from '../../features/workspace/projectsApi';
import { ProjectsApiContext } from '../../features/workspace/workspace-context';
import { ContentSourceContext } from './content-context';
import { ThemeProvider } from './ThemeProvider';

interface Props {
  readonly children: ReactNode;
  /** Solo para pruebas: sustituye el origen de contenido configurado. */
  readonly contentSource?: ContentSource;
  /** Solo para pruebas: sustituye la API de cuentas. */
  readonly accountApi?: AccountApi | undefined;
  /** Solo para pruebas: sustituye la API de proyectos guardados. */
  readonly projectsApi?: ProjectsApi | undefined;
}

/**
 * Proveedores globales: tema, origen de contenido, sesión del usuario y proyectos guardados.
 * El idioma no está aquí: lo define la URL (ver i18n y el router).
 */
export function AppProviders({ children, contentSource, accountApi, projectsApi }: Props) {
  const [source] = useState(() => contentSource ?? createContentSource(config));
  const [projects] = useState(() => projectsApi ?? createProjectsApi(apiHttp()));
  return (
    <ThemeProvider>
      <ContentSourceContext value={source}>
        <AuthProvider api={accountApi}>
          <ProjectsApiContext value={projects}>{children}</ProjectsApiContext>
        </AuthProvider>
      </ContentSourceContext>
    </ThemeProvider>
  );
}
