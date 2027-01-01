/// <reference lib="webworker" />
import Module from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { CadKernel, hash, type PartMesh } from './kernel';
import type { WorkerRequest, WorkerResponse } from './kernelProtocol';

/*
 * Web Worker del núcleo: Manifold (WASM) calcula aquí, fuera del hilo de la interfaz, así la vista 3D
 * y los paneles siguen fluidos aunque una operación tarde. Solo se devuelve la malla de las piezas que
 * cambiaron; los arreglos viajan como «transferibles» (sin copiarse).
 */

const scope = self as unknown as DedicatedWorkerGlobalScope;
let kernel: CadKernel | null = null;
const sent = new Map<string, string>();

const post = (message: WorkerResponse, transfer: Transferable[] = []) => {
  scope.postMessage(message, transfer);
};

const ready = (async () => {
  const init = Module as unknown as (o: { locateFile: () => string }) => ReturnType<typeof Module>;
  const wasm = await init({ locateFile: () => wasmUrl });
  wasm.setup();
  kernel = new CadKernel(wasm);
  post({ type: 'ready' });
})().catch((error: unknown) => {
  post({ type: 'failed', message: error instanceof Error ? error.message : String(error) });
});

const buffers = (m: PartMesh): Transferable[] =>
  [
    m.positions.buffer,
    m.normals.buffer,
    m.triFeature.buffer,
    m.edges.buffer,
    m.pick.triFace.buffer,
    m.pick.segments.buffer,
    m.pick.segChain.buffer,
    m.pick.segFaces.buffer,
    // Un arreglo vacío puede ser compartido: transferirlo dos veces fallaría.
  ].filter((b) => b.byteLength > 0);

scope.onmessage = (event: MessageEvent<WorkerRequest>) => {
  void ready.then(() => {
    handle(event.data);
  });
};

function handle(req: WorkerRequest): void {
  const k = kernel;
  if (!k) return;
  const started = performance.now();
  try {
    if (req.type === 'evaluate') {
      if (req.force) sent.clear();
      const meshes: PartMesh[] = [];
      const unchanged: WorkerResponse & { type: 'evaluated' } = {
        type: 'evaluated',
        id: req.id,
        meshes,
        unchanged: [],
        ms: 0,
      };
      const alive = new Set<string>();
      for (const part of req.parts) {
        alive.add(part.id);
        const result = k.evaluate(part, req.quality);
        // La huella incluye el orden de las operaciones (los índices por triángulo dependen de él).
        const key = hash(result.key + '|' + result.featureIds.join(','));
        if (sent.get(part.id) === key) {
          unchanged.unchanged.push({ partId: part.id, issues: result.issues });
          continue;
        }
        const mesh = k.partMesh(part, req.quality);
        sent.set(part.id, key);
        meshes.push({ ...mesh, key });
      }
      for (const id of [...sent.keys()]) if (!alive.has(id)) sent.delete(id);
      unchanged.ms = performance.now() - started;
      post(unchanged, meshes.flatMap(buffers));
      return;
    }
    if (req.type === 'regions') {
      post({ type: 'regions', id: req.id, regions: k.regions(req.profile, req.quality) });
      return;
    }
    if (req.type === 'export') {
      const meshes = req.parts.map((part) => ({ partId: part.id, mesh: k.indexedMesh(part, req.quality) }));
      post(
        { type: 'exported', id: req.id, meshes },
        meshes.flatMap((m) => [m.mesh.vertices.buffer, m.mesh.triangles.buffer]),
      );
      return;
    }
    post({
      type: 'interferences',
      id: req.id,
      result: k.interferences(req.parts, req.instances, req.quality),
    });
  } catch (error) {
    post({ type: 'error', id: req.id, message: error instanceof Error ? error.message : String(error) });
  }
}
