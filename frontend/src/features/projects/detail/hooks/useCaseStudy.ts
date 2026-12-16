import { useCallback, useEffect, useMemo, useState } from 'react';
import { contentPolicy, type ContentPolicy } from '../../../../app/config/contentPolicy';
import { resolveCaseStudy } from '../services/caseStudyContent';
import { localCaseStudyProvider, type CaseStudyProvider } from '../services/caseStudyProvider';
import type { ProjectCaseStudy } from '../types/caseStudy.types';

export type CaseStudyState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly retry: () => void }
  | { readonly status: 'none' }
  | { readonly status: 'ready'; readonly study: ProjectCaseStudy };

type Raw =
  | { readonly status: 'loading'; readonly slug: string }
  | { readonly status: 'error'; readonly slug: string }
  | { readonly status: 'done'; readonly slug: string; readonly study: ProjectCaseStudy | null };

/** Caso de estudio de un proyecto, cargado bajo demanda y filtrado por la política de publicación. */
export function useCaseStudy(
  slug: string,
  provider: CaseStudyProvider = localCaseStudyProvider,
  policy: ContentPolicy = contentPolicy,
): CaseStudyState {
  const [raw, setRaw] = useState<Raw>({ status: 'loading', slug });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    provider.load(slug, controller.signal).then(
      (study) => {
        if (!controller.signal.aborted) setRaw({ status: 'done', slug, study });
      },
      () => {
        if (!controller.signal.aborted) setRaw({ status: 'error', slug });
      },
    );
    return () => {
      controller.abort();
    };
  }, [slug, provider, attempt]);

  const retry = useCallback(() => {
    setRaw({ status: 'loading', slug });
    setAttempt((n) => n + 1);
  }, [slug]);

  const resolved = useMemo(
    () => (raw.status === 'done' && raw.study ? resolveCaseStudy(raw.study, policy) : null),
    [raw, policy],
  );

  if (raw.slug !== slug || raw.status === 'loading') return { status: 'loading' };
  if (raw.status === 'error') return { status: 'error', retry };
  return resolved ? { status: 'ready', study: resolved } : { status: 'none' };
}
