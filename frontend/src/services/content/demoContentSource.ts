import type { PublicSettings } from '../../types/content';
import type { ContentSource } from './ContentSource';

/**
 * DATOS DE DEMOSTRACIÓN, solo para desarrollo sin backend (VITE_CONTENT_SOURCE=demo).
 * No contienen información profesional: únicamente la marca aprobada en P000/P001.
 * El build de producción falla si se intenta usar esta fuente (vite.config.ts y env.ts).
 */
const DEMO_SETTINGS: PublicSettings = {
  siteName: 'RONP Dev Studio',
  slogan: 'Engineering ideas. Building solutions.',
  defaultLocale: 'es',
  supportedLocales: ['es', 'en'],
};

export function createDemoContentSource(delayMs = 150): ContentSource {
  const wait = <T>(value: T, signal?: AbortSignal) =>
    new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => {
        resolve(value);
      }, delayMs);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(signal.reason as Error);
      });
    });
  return {
    kind: 'demo',
    getPublicSettings: (signal) => wait(DEMO_SETTINGS, signal),
  };
}
