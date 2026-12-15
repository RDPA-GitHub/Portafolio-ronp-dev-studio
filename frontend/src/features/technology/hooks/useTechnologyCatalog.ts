import { useCallback, useEffect, useMemo, useState } from 'react';
import { contentPolicy, type ContentPolicy } from '../../../app/config/contentPolicy';
import { useI18n } from '../../../i18n/i18n-context';
import { resolveCatalog } from '../services/technologyCatalog';
import {
  localTechnologyProvider,
  type TechnologyContentProvider,
} from '../services/technologyContentProvider';
import type { TechnologyCatalog, TechnologyCatalogSource } from '../types/technology.types';

export type CatalogState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly retry: () => void }
  | { readonly status: 'empty' }
  | { readonly status: 'ready'; readonly catalog: TechnologyCatalog };

type SourceState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'success'; readonly source: TechnologyCatalogSource };

/** Catálogo publicable en el idioma activo, con estados de carga, error y vacío. */
export function useTechnologyCatalog(
  provider: TechnologyContentProvider = localTechnologyProvider,
  policy: ContentPolicy = contentPolicy,
): CatalogState {
  const { locale } = useI18n();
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
  const catalog = useMemo(
    () => (source ? resolveCatalog(source, locale, policy) : null),
    [source, locale, policy],
  );

  if (state.status === 'loading') return { status: 'loading' };
  if (state.status === 'error') return { status: 'error', retry };
  if (!catalog || catalog.technologies.length === 0) return { status: 'empty' };
  return { status: 'ready', catalog };
}
