import type { Account, AccountApi, SessionState } from '../src/features/account/accountApi';
import type {
  ProjectSummary,
  ProjectsApi,
  SavedProject,
  WorkspaceApp,
} from '../src/features/workspace/projectsApi';
import { ApiError } from '../src/services/api/ApiError';

/** Usuario ficticio de las pruebas (sin datos reales). */
export const TEST_USER: Account = {
  id: '00000000-0000-4000-8000-000000000001',
  email: 'usuario@ejemplo.test',
  displayName: 'Usuaria Ejemplo',
  role: 'USER',
  plan: 'free',
  locale: 'es',
  createdAt: '2026-12-01T12:00:00Z',
};

const problem = (status: number, code: string) =>
  new ApiError('http', code, status, { status, code, title: code });

/** API de cuentas en memoria: arranca con sesión (user) o anónima (null). */
export function fakeAccountApi(initial: Account | null = null): AccountApi & { calls: string[] } {
  let user = initial;
  const calls: string[] = [];
  const state = (): SessionState =>
    user ? { authenticated: true, user } : { authenticated: false, user: null };
  return {
    calls,
    session: () => Promise.resolve(state()),
    register: (input) => {
      calls.push(`register:${input.email}`);
      return Promise.resolve();
    },
    resendVerification: (email) => {
      calls.push(`resend:${email}`);
      return Promise.resolve();
    },
    verify: (token) => {
      calls.push(`verify:${token}`);
      if (token.startsWith('malo')) return Promise.reject(problem(400, 'invalid-token'));
      user = TEST_USER;
      return Promise.resolve(state());
    },
    login: (email, password) => {
      calls.push(`login:${email}`);
      if (password !== 'frase-secreta-larga') return Promise.reject(problem(401, 'invalid-credentials'));
      user = { ...TEST_USER, email };
      return Promise.resolve(state());
    },
    logout: () => {
      user = null;
      return Promise.resolve();
    },
    forgotPassword: (email) => {
      calls.push(`forgot:${email}`);
      return Promise.resolve();
    },
    resetPassword: (token) => {
      calls.push(`reset:${token}`);
      user = TEST_USER;
      return Promise.resolve(state());
    },
    updateProfile: (displayName, locale) => {
      if (!user) return Promise.reject(problem(401, 'unauthorized'));
      user = { ...user, displayName, locale };
      return Promise.resolve(user);
    },
    changePassword: (current) =>
      current === 'frase-secreta-larga' ? Promise.resolve() : Promise.reject(problem(403, 'wrong-password')),
    deleteAccount: (password) => {
      if (password !== 'frase-secreta-larga') return Promise.reject(problem(403, 'wrong-password'));
      user = null;
      return Promise.resolve();
    },
  };
}

/** Proyectos guardados en memoria, con versiones como el servidor. */
export function memoryProjectsApi(): ProjectsApi & { saved: () => SavedProject[] } {
  const store = new Map<string, SavedProject & { app: WorkspaceApp }>();
  let seq = 0;
  let clock = Date.UTC(2026, 11, 29, 12, 0);
  const tick = () => new Date((clock += 60_000)).toISOString();
  const summary = (p: SavedProject): ProjectSummary => ({
    id: p.id,
    name: p.name,
    size: JSON.stringify(p.content).length,
    version: p.version,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  });
  return {
    saved: () => [...store.values()],
    list: (app) =>
      Promise.resolve(
        [...store.values()]
          .filter((p) => p.app === app)
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .map(summary),
      ),
    get: (app, id) => {
      const p = store.get(id);
      return p?.app === app
        ? Promise.resolve(structuredClone(p))
        : Promise.reject(problem(404, 'project-not-found'));
    },
    create: (app, name, content) => {
      const at = tick();
      const p = {
        app,
        id: `p-${String(++seq)}`,
        name,
        version: 1,
        createdAt: at,
        updatedAt: at,
        content: structuredClone(content) as Record<string, unknown>,
      };
      store.set(p.id, p);
      return Promise.resolve(summary(p));
    },
    update: (app, id, version, name, content) => {
      const p = store.get(id);
      if (p?.app !== app) return Promise.reject(problem(404, 'project-not-found'));
      if (p.version !== version) return Promise.reject(problem(409, 'version-conflict'));
      const next = {
        ...p,
        name,
        version: p.version + 1,
        updatedAt: tick(),
        content: structuredClone(content) as Record<string, unknown>,
      };
      store.set(id, next);
      return Promise.resolve(summary(next));
    },
    remove: (_app, id) => {
      store.delete(id);
      return Promise.resolve();
    },
  };
}
