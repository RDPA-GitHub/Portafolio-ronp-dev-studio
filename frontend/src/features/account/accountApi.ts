import { config } from '../../app/config/env';
import { isApiError } from '../../services/api/ApiError';
import { createHttpClient, type HttpClient } from '../../services/api/httpClient';

export type Role = 'OWNER' | 'USER';
export type AccountLocale = 'es' | 'en';

export interface Account {
  readonly id: string;
  readonly email: string;
  readonly displayName: string;
  readonly role: Role;
  /** «owner» (uso libre) o «free»; preparado para planes futuros. */
  readonly plan: string;
  readonly locale: AccountLocale;
  readonly createdAt: string;
}

export interface SessionState {
  readonly authenticated: boolean;
  readonly user: Account | null;
}

export const ANONYMOUS: SessionState = { authenticated: false, user: null };

export interface RegisterInput {
  readonly email: string;
  readonly displayName: string;
  readonly password: string;
  readonly locale: AccountLocale;
}

/** Operaciones de cuenta. Las pruebas pasan una implementación falsa (AppProviders → accountApi). */
export interface AccountApi {
  session(): Promise<SessionState>;
  register(input: RegisterInput): Promise<void>;
  resendVerification(email: string): Promise<void>;
  verify(token: string): Promise<SessionState>;
  login(email: string, password: string): Promise<SessionState>;
  logout(): Promise<void>;
  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, password: string): Promise<SessionState>;
  updateProfile(displayName: string, locale: AccountLocale): Promise<Account>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  deleteAccount(password: string): Promise<void>;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export function parseAccount(raw: unknown): Account | null {
  if (!isRecord(raw)) return null;
  const { id, email, displayName, role, plan, locale, createdAt } = raw;
  if (
    typeof id !== 'string' ||
    typeof email !== 'string' ||
    typeof displayName !== 'string' ||
    (role !== 'OWNER' && role !== 'USER') ||
    typeof plan !== 'string' ||
    typeof createdAt !== 'string'
  ) {
    return null;
  }
  return { id, email, displayName, role, plan, locale: locale === 'en' ? 'en' : 'es', createdAt };
}

export function parseSession(raw: unknown): SessionState {
  if (!isRecord(raw) || raw.authenticated !== true) return ANONYMOUS;
  const user = parseAccount(raw.user);
  return user ? { authenticated: true, user } : ANONYMOUS;
}

/**
 * Cliente real. Tras iniciar o cerrar sesión el servidor rota el token CSRF: se vuelve a pedir la
 * sesión para recibir la cookie nueva antes de la siguiente escritura.
 */
export function createAccountApi(http: HttpClient): AccountApi {
  const session = async () => parseSession(await http.get<unknown>('/auth/session'));
  const signedIn = async (raw: unknown) => {
    const state = parseSession(raw);
    const fresh = await session().catch(() => state);
    return fresh.authenticated ? fresh : state;
  };
  return {
    session,
    register: async (input) => {
      await http.post('/auth/register', input);
    },
    resendVerification: async (email) => {
      await http.post('/auth/verify/resend', { email });
    },
    verify: async (token) => signedIn(await http.post<unknown>('/auth/verify', { token })),
    login: async (email, password) => signedIn(await http.post<unknown>('/auth/login', { email, password })),
    logout: async () => {
      await http.post('/auth/logout', {});
      await session().catch(() => ANONYMOUS);
    },
    forgotPassword: async (email) => {
      await http.post('/auth/password/forgot', { email });
    },
    resetPassword: async (token, password) =>
      signedIn(await http.post<unknown>('/auth/password/reset', { token, password })),
    updateProfile: async (displayName, locale) => {
      const account = parseAccount(await http.patch<unknown>('/account', { displayName, locale }));
      if (!account) throw new Error('Respuesta de cuenta inesperada');
      return account;
    },
    changePassword: async (currentPassword, newPassword) => {
      await http.post('/account/password', { currentPassword, newPassword });
      await session().catch(() => ANONYMOUS);
    },
    deleteAccount: async (password) => {
      await http.delete('/account', { password });
      await session().catch(() => ANONYMOUS);
    },
  };
}

let shared: HttpClient | null = null;
/** Cliente HTTP de la API (mismo origen), compartido por cuentas y proyectos. */
export const apiHttp = (): HttpClient =>
  (shared ??= createHttpClient({ baseUrl: config.apiBaseUrl, timeoutMs: config.requestTimeoutMs }));

export const defaultAccountApi = (): AccountApi => createAccountApi(apiHttp());

/** Código de error para mostrar un mensaje traducido. */
export function errorCode(error: unknown): string {
  if (isApiError(error)) {
    if (error.kind === 'network' || error.kind === 'timeout') return 'network';
    if (error.problem?.code) return error.problem.code;
    if (error.status === 401) return 'unauthorized';
    if (error.status === 403) return 'forbidden';
    if (error.status === 400) return 'validation';
  }
  return 'unknown';
}

export function retryAfter(error: unknown): number | undefined {
  return isApiError(error) ? error.problem?.retryAfterSeconds : undefined;
}

/** Ruta de regreso tras ingresar: solo rutas internas del sitio (evita redirecciones abiertas). */
export function safeReturnPath(raw: string | null, fallback: string): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || raw.includes(':')) {
    return fallback;
  }
  return raw;
}
