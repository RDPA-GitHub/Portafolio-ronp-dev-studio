/** Respuesta de error RFC 9457 que devuelve la API. */
export interface ProblemDetail {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly requestId?: string;
  /** Código estable de negocio (por ejemplo «invalid-credentials»); el frontend lo traduce. */
  readonly code?: string;
  readonly retryAfterSeconds?: number;
}

/**
 * Error de acceso a la API, normalizado para que la interfaz muestre estados controlados.
 * - http: la API respondió con un estado de error (problem opcional).
 * - network: no hubo respuesta (sin conexión, servidor caído, proxy).
 * - timeout: se superó el tiempo máximo configurado.
 * - parse: la respuesta no era el JSON esperado.
 */
export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'parse';

export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly kind: ApiErrorKind,
    message: string,
    readonly status?: number,
    readonly problem?: ProblemDetail,
    readonly requestId?: string,
  ) {
    super(message);
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;
