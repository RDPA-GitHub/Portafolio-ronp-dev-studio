import { useCallback, useEffect, useMemo, useState } from 'react';
import { contentPolicy, type ContentPolicy } from '../../../app/config/contentPolicy';
import { useI18n } from '../../../i18n/i18n-context';
import { useTechnologyCatalog } from '../../technology/hooks/useTechnologyCatalog';
import {
  localTechnologyProvider,
  type TechnologyContentProvider,
} from '../../technology/services/technologyContentProvider';
import type { TechnologyCatalog } from '../../technology/types/technology.types';
import { resolveProjectCatalog } from '../services/projectCatalog';
import { localProjectProvider, type ProjectContentProvider } from '../services/projectContentProvider';
import type { ProjectCatalog, ProjectCatalogSource } from '../types/project.types';

export type ProjectCatalogState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly retry: () => void }
  | { readonly status: 'empty' }
  | {
      readonly status: 'ready';
      readonly catalog: ProjectCatalog;
      readonly technologies: TechnologyCatalog;
    };

type SourceState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'success'; readonly source: ProjectCatalogSource };

/**
 * Catálogo de proyectos publicable en el idioma activo, unido al catálogo tecnológico (P006):
 * carga, error (con reintento) y vacío. Si falla cualquiera de los dos, es un error.
 */
export function useProjectCatalog(
  provider: ProjectContentProvider = localProjectProvider,
  technologyProvider: TechnologyContentProvider = localTechnologyProvider,
  policy: ContentPolicy = contentPolicy,
): ProjectCatalogState {
  const { locale } = useI18n();
  const technologies = useTechnologyCatalog(technologyProvider, policy);
  const [attempt, setAttempt] = useState(0);
  const [remote, setRemote] = useState<SourceState>({ status: 'loading' });

  useEffect(() => {
    if (provider.kind !== 'api') return;
    const controller = new AbortController();
    provider.load(controller.signal).then(
      (source) => {
        if (!controller.signal.aborted) setRemote({ status: 'success', source });
      },
      () => {
        if (!controller.signal.aborted) setRemote({ status: 'error' });
      },
    );
    return () => {
      controller.abort();
    };
  }, [provider, attempt]);

  const retry = useCallback(() => {
    setRemote({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  const state: SourceState =
    provider.kind === 'local' ? { status: 'success', source: provider.source } : remote;
  const source = state.status === 'success' ? state.source : null;
  // Sin tecnologías publicadas, los proyectos se muestran igual (sin pila tecnológica).
  const readyTechnologies = technologies.status === 'ready' ? technologies.catalog : null;
  const noTechnologies = technologies.status === 'empty';
  const techCatalog = useMemo<TechnologyCatalog | null>(() => {
    if (readyTechnologies) return readyTechnologies;
    if (noTechnologies) return { locale, categories: [], technologies: [], relationships: [], projects: [] };
    return null;
  }, [readyTechnologies, noTechnologies, locale]);
  const catalog = useMemo(
    () => (source && techCatalog ? resolveProjectCatalog(source, techCatalog, locale, policy) : null),
    [source, techCatalog, locale, policy],
  );

  if (state.status === 'error') return { status: 'error', retry };
  if (technologies.status === 'error') return { status: 'error', retry: technologies.retry };
  if (state.status === 'loading' || technologies.status === 'loading') return { status: 'loading' };
  if (!catalog || !techCatalog || catalog.projects.length === 0) return { status: 'empty' };
  return { status: 'ready', catalog, technologies: techCatalog };
}
