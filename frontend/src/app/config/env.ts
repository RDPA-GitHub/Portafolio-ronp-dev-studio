/** Configuración del frontend, leída de las variables VITE_* y validada al iniciar. */

export type ContentSourceKind = 'api' | 'demo';

export interface AppConfig {
  /** Ruta base de la API (mismo origen), por ejemplo "/api/v1". */
  readonly apiBaseUrl: string;
  readonly contentSource: ContentSourceKind;
  readonly requestTimeoutMs: number;
}

interface RawEnv {
  readonly VITE_API_BASE_URL?: string | undefined;
  readonly VITE_CONTENT_SOURCE?: string | undefined;
  readonly VITE_API_TIMEOUT_MS?: string | undefined;
  readonly PROD: boolean;
}

export class ConfigError extends Error {
  override readonly name = 'ConfigError';
}

export function parseConfig(env: RawEnv): AppConfig {
  const apiBaseUrl = (env.VITE_API_BASE_URL ?? '/api/v1').replace(/\/+$/, '');
  if (!apiBaseUrl.startsWith('/') && !apiBaseUrl.startsWith('https://')) {
    throw new ConfigError(
      'VITE_API_BASE_URL debe ser una ruta del mismo origen ("/api/v1") o una URL https.',
    );
  }

  const source = env.VITE_CONTENT_SOURCE ?? 'api';
  if (source !== 'api' && source !== 'demo') {
    throw new ConfigError(`VITE_CONTENT_SOURCE inválido: "${source}" (usa "api" o "demo").`);
  }
  // Segunda barrera (la primera está en vite.config.ts): nunca datos de demostración en producción.
  if (env.PROD && source === 'demo') {
    throw new ConfigError('Los datos de demostración no están permitidos en producción.');
  }

  const timeout = Number(env.VITE_API_TIMEOUT_MS ?? '10000');
  if (!Number.isInteger(timeout) || timeout < 1000 || timeout > 60000) {
    throw new ConfigError('VITE_API_TIMEOUT_MS debe ser un entero entre 1000 y 60000.');
  }

  return { apiBaseUrl, contentSource: source, requestTimeoutMs: timeout };
}

export const config: AppConfig = parseConfig(import.meta.env);
