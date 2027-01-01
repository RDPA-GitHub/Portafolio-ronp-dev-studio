import type { IndexedMesh, Interference, PartMesh, SketchRegion } from './kernel';
import type { UnchangedPart, WorkerRequest, WorkerResponse } from './kernelProtocol';
import type { Instance, Part, Profile, Quality } from './model';

export interface EvaluateResult {
  readonly meshes: readonly PartMesh[];
  readonly unchanged: readonly UnchangedPart[];
  readonly ms: number;
}

export interface KernelClient {
  /** Pide recalcular; si hay otra petición en curso, solo se conserva la última (la más reciente gana). */
  evaluate(parts: readonly Part[], quality: Quality, force?: boolean): void;
  exportMeshes(parts: readonly Part[], quality: Quality): Promise<{ partId: string; mesh: IndexedMesh }[]>;
  /** Zonas cerradas de un croquis. */
  regions(profile: Profile, quality: Quality): Promise<SketchRegion[]>;
  interferences(
    parts: readonly Part[],
    instances: readonly Instance[],
    quality: Quality,
  ): Promise<Interference[]>;
  dispose(): void;
}

export interface KernelListener {
  onReady(): void;
  onFailed(message: string): void;
  onBusy(busy: boolean): void;
  onResult(result: EvaluateResult): void;
}

/** Crea el worker del núcleo; devuelve null si el navegador no tiene Web Workers (p. ej. en las pruebas). */
export function createKernelClient(listener: KernelListener): KernelClient | null {
  if (typeof Worker === 'undefined') return null;
  let worker: Worker;
  try {
    worker = new Worker(new URL('./kernel.worker.ts', import.meta.url), {
      type: 'module',
      name: 'cad-kernel',
    });
  } catch (error) {
    // Aviso diferido: el componente aún está montando su efecto.
    queueMicrotask(() => {
      listener.onFailed(error instanceof Error ? error.message : String(error));
    });
    return null;
  }
  let nextId = 1;
  let inFlight: number | null = null;
  let pending: WorkerRequest | null = null;
  const waiters = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  const send = (req: WorkerRequest) => {
    worker.postMessage(req);
  };
  const flush = () => {
    if (inFlight !== null || !pending) {
      if (inFlight === null) listener.onBusy(false);
      return;
    }
    inFlight = pending.id;
    send(pending);
    pending = null;
    listener.onBusy(true);
  };

  worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
    const msg = event.data;
    switch (msg.type) {
      case 'ready':
        listener.onReady();
        return;
      case 'failed':
        listener.onFailed(msg.message);
        return;
      case 'evaluated':
        if (msg.id === inFlight) inFlight = null;
        listener.onResult({ meshes: msg.meshes, unchanged: msg.unchanged, ms: msg.ms });
        flush();
        return;
      case 'exported':
      case 'regions':
      case 'interferences': {
        const w = waiters.get(msg.id);
        waiters.delete(msg.id);
        w?.resolve(msg.type === 'exported' ? msg.meshes : msg.type === 'regions' ? msg.regions : msg.result);
        return;
      }
      case 'error': {
        if (msg.id === inFlight) {
          inFlight = null;
          flush();
        }
        const w = waiters.get(msg.id);
        waiters.delete(msg.id);
        w?.reject(new Error(msg.message));
      }
    }
  };
  worker.onerror = (event) => {
    listener.onFailed(event.message || 'worker');
  };

  const request = <T>(build: (id: number) => WorkerRequest) =>
    new Promise<T>((resolve, reject) => {
      const id = nextId++;
      waiters.set(id, { resolve: resolve as (v: unknown) => void, reject });
      send(build(id));
    });

  return {
    evaluate(parts, quality, force = false) {
      pending = { type: 'evaluate', id: nextId++, parts, quality, force };
      flush();
    },
    exportMeshes: (parts, quality) => request((id) => ({ type: 'export', id, parts, quality })),
    regions: (profile, quality) => request((id) => ({ type: 'regions', id, profile, quality })),
    interferences: (parts, instances, quality) =>
      request((id) => ({ type: 'interferences', id, parts, instances, quality })),
    dispose() {
      worker.terminate();
      for (const w of waiters.values()) w.reject(new Error('disposed'));
      waiters.clear();
    },
  };
}
