import { useCallback, useEffect, useState } from 'react';

export type ResourceState<T> =
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly data: T }
  | { readonly status: 'error'; readonly error: unknown };

/**
 * Carga un recurso asíncrono con cancelación al desmontar y reintento.
 * `load` debe ser estable (definida fuera del componente o con useCallback).
 * Es deliberadamente mínimo: si aparecen necesidades de caché compartida o revalidación,
 * se adopta TanStack Query (ver docs/architecture/FRONTEND_ARCHITECTURE.md).
 */
export function useResource<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<ResourceState<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: 'success', data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'error', error });
      },
    );
    return () => {
      controller.abort();
    };
  }, [load, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return { state, retry };
}
