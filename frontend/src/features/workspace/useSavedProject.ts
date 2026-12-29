import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../account/auth-context';
import { MAX_PROJECT_NAME, projectErrorCode, type ProjectSummary, type WorkspaceApp } from './projectsApi';
import { useProjectsApi } from './workspace-context';

export interface OpenProject {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly updatedAt: string;
}

export type ListState = 'loading' | 'ready' | 'error';
export type SaveState = 'idle' | 'saving' | 'error';

export interface SavedProjectApi {
  /** Proyecto guardado que está abierto; null = proyecto nuevo, aún sin guardar. */
  readonly current: OpenProject | null;
  /** Hay cambios que no están en el historial (o el proyecto nuevo cambió desde que se creó). */
  readonly dirty: boolean;
  readonly saveState: SaveState;
  /** Código del último error de guardado (version-conflict, project-limit, network…). */
  readonly errorCode: string | null;
  readonly items: readonly ProjectSummary[];
  readonly listState: ListState;
  /** Guarda en el historial (crea o actualiza). Devuelve true si quedó guardado. */
  save(name: string): Promise<boolean>;
  /** Guarda como un proyecto nuevo (copia), sin tocar el original. */
  saveCopy(name: string): Promise<boolean>;
  /** Trae el contenido de un proyecto del historial y lo deja como el abierto. */
  open(id: string): Promise<Record<string, unknown> | null>;
  /** Contenido de un proyecto sin abrirlo (descargas, duplicados). */
  peek(id: string): Promise<Record<string, unknown> | null>;
  /** Empieza un proyecto nuevo, que NO se guarda hasta pulsar «Guardar». */
  startNew(value: object): void;
  remove(id: string): Promise<boolean>;
  refresh(): Promise<void>;
}

const serialize = (value: object) => JSON.stringify(value);
const cleanName = (name: string, fallback: string) => (name.trim() || fallback).slice(0, MAX_PROJECT_NAME);

/**
 * Proyectos guardados de una aplicación, por usuario. Nada se guarda solo: un proyecto nuevo vive en
 * la pantalla hasta que el usuario pulsa «Guardar»; desde ahí queda en su historial (en el servidor).
 *
 * @param value contenido actual (objeto JSON) de la aplicación
 * @param fallbackName nombre si el usuario lo deja vacío
 */
export function useSavedProject(app: WorkspaceApp, value: object, fallbackName: string): SavedProjectApi {
  const api = useProjectsApi();
  const auth = useAuth();
  const [current, setCurrent] = useState<OpenProject | null>(null);
  const [snapshot, setSnapshot] = useState(() => serialize(value));
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [items, setItems] = useState<readonly ProjectSummary[]>([]);
  const [listState, setListState] = useState<ListState>('loading');
  const busy = useRef(false);

  const text = useMemo(() => serialize(value), [value]);
  const dirty = text !== snapshot;

  const fail = useCallback(
    (error: unknown) => {
      const code = projectErrorCode(error);
      // Sesión vencida o cerrada en otra pestaña: el estado de cuenta se actualiza y se bloquea la app.
      if (code === 'unauthorized') void auth.refresh();
      setErrorCode(code);
      return code;
    },
    [auth],
  );

  const refresh = useCallback(async () => {
    try {
      const list = await api.list(app);
      setItems(list);
      setListState('ready');
    } catch (error) {
      fail(error);
      setListState('error');
    }
  }, [api, app, fail]);

  useEffect(() => {
    let active = true;
    api
      .list(app)
      .then((list) => {
        if (!active) return;
        setItems(list);
        setListState('ready');
      })
      .catch(() => {
        if (active) setListState('error');
      });
    return () => {
      active = false;
    };
  }, [api, app]);

  // Aviso del navegador al salir con cambios sin guardar.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [dirty]);

  const store = useCallback(
    async (name: string, asCopy: boolean) => {
      if (busy.current) return false;
      busy.current = true;
      setSaveState('saving');
      setErrorCode(null);
      const finalName = cleanName(name, fallbackName);
      const sent = text;
      const content = JSON.parse(sent) as object;
      try {
        let saved: ProjectSummary;
        if (current && !asCopy) {
          try {
            saved = await api.update(app, current.id, current.version, finalName, content);
          } catch (error) {
            // Lo borraron en otra pestaña: se guarda como proyecto nuevo para no perder el trabajo.
            if (projectErrorCode(error) !== 'project-not-found') throw error;
            saved = await api.create(app, finalName, content);
          }
        } else {
          saved = await api.create(app, finalName, content);
        }
        setCurrent({ id: saved.id, version: saved.version, name: saved.name, updatedAt: saved.updatedAt });
        setSnapshot(sent);
        setItems((list) => [saved, ...list.filter((p) => p.id !== saved.id)]);
        setSaveState('idle');
        return true;
      } catch (error) {
        fail(error);
        setSaveState('error');
        return false;
      } finally {
        busy.current = false;
      }
    },
    [api, app, current, text, fallbackName, fail],
  );

  const peek = useCallback(
    async (id: string) => {
      try {
        return (await api.get(app, id)).content;
      } catch (error) {
        fail(error);
        return null;
      }
    },
    [api, app, fail],
  );

  return {
    current,
    dirty,
    saveState,
    errorCode,
    items,
    listState,
    save: (name) => store(name, false),
    saveCopy: (name) => store(name, true),
    peek,
    open: async (id) => {
      try {
        const project = await api.get(app, id);
        setCurrent({
          id: project.id,
          version: project.version,
          name: project.name,
          updatedAt: project.updatedAt,
        });
        setSnapshot(serialize(project.content));
        setErrorCode(null);
        setSaveState('idle');
        return project.content;
      } catch (error) {
        fail(error);
        return null;
      }
    },
    startNew: (next) => {
      setCurrent(null);
      setSnapshot(serialize(next));
      setErrorCode(null);
      setSaveState('idle');
    },
    remove: async (id) => {
      try {
        await api.remove(app, id);
        setItems((list) => list.filter((p) => p.id !== id));
        if (current?.id === id) {
          // El abierto pasa a ser un proyecto nuevo sin guardar (no se pierde lo que está en pantalla).
          setCurrent(null);
          setSnapshot('');
        }
        return true;
      } catch (error) {
        fail(error);
        return false;
      }
    },
    refresh,
  };
}

/** Ctrl/⌘+S guarda (y evita el «Guardar página» del navegador). */
export function useSaveShortcut(onSave: () => void): void {
  const ref = useRef(onSave);
  useEffect(() => {
    ref.current = onSave;
  }, [onSave]);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 's') {
        event.preventDefault();
        ref.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, []);
}
