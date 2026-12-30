import { isApiError } from '../../services/api/ApiError';
import type { HttpClient } from '../../services/api/httpClient';

/** Clave de la aplicación en la API (/api/v1/apps/{app}/projects). */
export type WorkspaceApp = 'flowDiagram' | 'markdownPdf' | 'unitConverter' | 'cad3d';

/** Tope de nombre que acepta el servidor. */
export const MAX_PROJECT_NAME = 80;

export interface ProjectSummary {
  readonly id: string;
  readonly name: string;
  /** Tamaño del contenido guardado (caracteres JSON). */
  readonly size: number;
  readonly version: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface SavedProject extends Omit<ProjectSummary, 'size'> {
  readonly content: Record<string, unknown>;
}

/** Proyectos del usuario con sesión. Cada usuario ve solo los suyos (lo garantiza el servidor). */
export interface ProjectsApi {
  list(app: WorkspaceApp): Promise<ProjectSummary[]>;
  get(app: WorkspaceApp, id: string): Promise<SavedProject>;
  create(app: WorkspaceApp, name: string, content: object): Promise<ProjectSummary>;
  update(
    app: WorkspaceApp,
    id: string,
    version: number,
    name: string,
    content: object,
  ): Promise<ProjectSummary>;
  remove(app: WorkspaceApp, id: string): Promise<void>;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseSummary(raw: unknown): ProjectSummary | null {
  if (!isRecord(raw)) return null;
  const { id, name, size, version, createdAt, updatedAt } = raw;
  if (
    typeof id !== 'string' ||
    typeof name !== 'string' ||
    typeof version !== 'number' ||
    typeof createdAt !== 'string' ||
    typeof updatedAt !== 'string'
  ) {
    return null;
  }
  return { id, name, size: typeof size === 'number' ? size : 0, version, createdAt, updatedAt };
}

const base = (app: WorkspaceApp) => `/apps/${app}/projects`;

export function createProjectsApi(http: HttpClient): ProjectsApi {
  const summary = (raw: unknown) => {
    const parsed = parseSummary(raw);
    if (!parsed) throw new Error('Respuesta de proyecto inesperada');
    return parsed;
  };
  return {
    list: async (app) => {
      const raw = await http.get<unknown>(base(app));
      return Array.isArray(raw) ? raw.map(parseSummary).filter((p): p is ProjectSummary => p !== null) : [];
    },
    get: async (app, id) => {
      const raw = await http.get<unknown>(`${base(app)}/${encodeURIComponent(id)}`);
      const meta = parseSummary(raw);
      if (!meta || !isRecord(raw) || !isRecord(raw.content)) throw new Error('Proyecto inválido');
      return {
        id: meta.id,
        name: meta.name,
        version: meta.version,
        createdAt: meta.createdAt,
        updatedAt: meta.updatedAt,
        content: raw.content,
      };
    },
    create: async (app, name, content) => summary(await http.post<unknown>(base(app), { name, content })),
    update: async (app, id, version, name, content) =>
      summary(await http.put<unknown>(`${base(app)}/${encodeURIComponent(id)}`, { name, content, version })),
    remove: async (app, id) => {
      await http.delete(`${base(app)}/${encodeURIComponent(id)}`);
    },
  };
}

/** Código del error para mensajes: version-conflict, project-not-found, project-limit, etc. */
export function projectErrorCode(error: unknown): string {
  if (isApiError(error)) {
    if (error.kind === 'network' || error.kind === 'timeout') return 'network';
    if (error.problem?.code) return error.problem.code;
    if (error.status === 401) return 'unauthorized';
    if (error.status === 409) return 'version-conflict';
    if (error.status === 404) return 'project-not-found';
  }
  return 'unknown';
}
