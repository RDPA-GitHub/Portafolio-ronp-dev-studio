import { ApiError, type ProblemDetail } from './ApiError';

/**
 * Cliente HTTP único de la aplicación: todas las llamadas a la API pasan por aquí.
 * Mismo origen, cookies solo del propio sitio, tiempo máximo, errores normalizados (ApiError)
 * y token CSRF en las escrituras (patrón de Spring Security: cookie XSRF-TOKEN → cabecera).
 */
export interface RequestOptions {
  readonly signal?: AbortSignal | undefined;
  readonly headers?: Record<string, string>;
}

export interface HttpClient {
  get<T>(path: string, options?: RequestOptions): Promise<T>;
  post<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>;
  put<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>;
  patch<T>(path: string, body: unknown, options?: RequestOptions): Promise<T>;
  delete<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T>;
}

interface HttpClientOptions {
  readonly baseUrl: string;
  readonly timeoutMs: number;
  readonly fetchImpl?: typeof fetch;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function readCookie(name: string): string | undefined {
  if (typeof document === 'undefined') return undefined;
  const entry = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : undefined;
}

export function createHttpClient({ baseUrl, timeoutMs, fetchImpl }: HttpClientOptions): HttpClient {
  const doFetch = fetchImpl ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));

  async function request<T>(
    method: string,
    path: string,
    body: unknown,
    options: RequestOptions = {},
  ): Promise<T> {
    if (!path.startsWith('/')) throw new Error(`La ruta debe empezar por "/": ${path}`);

    const headers: Record<string, string> = { Accept: 'application/json', ...options.headers };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (!SAFE_METHODS.has(method)) {
      const csrf = readCookie('XSRF-TOKEN');
      if (csrf) headers['X-XSRF-TOKEN'] = csrf;
    }

    const timeout = AbortSignal.timeout(timeoutMs);
    const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? null : JSON.stringify(body),
        credentials: 'same-origin',
        signal,
      });
    } catch (error) {
      if (options.signal?.aborted) throw error; // cancelación pedida por quien llama: no es un error de la API
      if (timeout.aborted) throw new ApiError('timeout', `Sin respuesta en ${timeoutMs} ms`);
      throw new ApiError('network', 'No fue posible conectar con la API');
    }

    const requestId = response.headers.get('X-Request-Id') ?? undefined;
    if (!response.ok) {
      const problem = await readProblem(response);
      throw new ApiError(
        'http',
        problem?.title ?? `HTTP ${response.status}`,
        response.status,
        problem,
        problem?.requestId ?? requestId,
      );
    }
    if (response.status === 204) return undefined as T;
    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(
        'parse',
        'La respuesta de la API no es JSON válido',
        response.status,
        undefined,
        requestId,
      );
    }
  }

  return {
    get: (path, options) => request('GET', path, undefined, options),
    post: (path, body, options) => request('POST', path, body, options),
    put: (path, body, options) => request('PUT', path, body, options),
    patch: (path, body, options) => request('PATCH', path, body, options),
    delete: (path, body, options) => request('DELETE', path, body, options),
  };
}

async function readProblem(response: Response): Promise<ProblemDetail | undefined> {
  const type = response.headers.get('Content-Type') ?? '';
  if (!type.includes('json')) return undefined;
  try {
    return (await response.json()) as ProblemDetail;
  } catch {
    return undefined;
  }
}
