import { useCallback, useEffect, useRef, useState } from 'react';
import { apiHttp } from '../../../account/accountApi';
import { fetchRates, type Rates } from './lib/rates';

export type RatesStatus = 'loading' | 'ready' | 'error';

export interface RatesState {
  readonly status: RatesStatus;
  readonly rates: Rates | null;
  readonly retry: () => void;
}

/** Espera antes del reintento automático. */
export const AUTO_RETRY_MS = 1500;

interface Snapshot {
  readonly status: RatesStatus;
  readonly rates: Rates | null;
}

/** Tasas por 1 USD desde la API del sitio (que las cachea y cita sus fuentes). */
export function useRates(): RatesState {
  const [state, setState] = useState<Snapshot>({ status: 'loading', rates: null });
  const controller = useRef<AbortController | null>(null);
  const timer = useRef<number | undefined>(undefined);

  /**
   * Pide las tasas; el estado cambia solo cuando llega la respuesta (o falla). Con autoRetry, un
   * primer fallo se reintenta solo una vez: la API ya habrá guardado lo que alcanzó a traer.
   */
  const request = useCallback((autoRetry: boolean) => {
    const run = (retry: boolean) => {
      window.clearTimeout(timer.current);
      controller.current?.abort();
      const current = new AbortController();
      controller.current = current;
      fetchRates(apiHttp(), current.signal).then(
        (rates) => {
          if (!current.signal.aborted) setState({ status: 'ready', rates });
        },
        () => {
          if (current.signal.aborted) return;
          if (retry) {
            timer.current = window.setTimeout(() => {
              run(false);
            }, AUTO_RETRY_MS);
            return;
          }
          // Si ya había tasas, se conservan: un reintento fallido no borra lo que se ve.
          setState((s) => ({ status: s.rates ? 'ready' : 'error', rates: s.rates }));
        },
      );
    };
    run(autoRetry);
  }, []);

  useEffect(() => {
    request(true);
    return () => {
      window.clearTimeout(timer.current);
      controller.current?.abort();
    };
  }, [request]);

  const retry = useCallback(() => {
    setState((s) => ({ status: s.rates ? 'ready' : 'loading', rates: s.rates }));
    request(false);
  }, [request]);

  return { ...state, retry };
}
