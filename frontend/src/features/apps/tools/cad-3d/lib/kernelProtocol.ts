import type { FeatureIssue, IndexedMesh, Interference, PartMesh, SketchRegion } from './kernel';
import type { Instance, Part, Profile, Quality } from './model';

/** Mensajes entre la interfaz y el worker del núcleo. */
export type WorkerRequest =
  | { type: 'evaluate'; id: number; parts: readonly Part[]; quality: Quality; force?: boolean }
  | { type: 'regions'; id: number; profile: Profile; quality: Quality }
  | { type: 'export'; id: number; parts: readonly Part[]; quality: Quality }
  | {
      type: 'interferences';
      id: number;
      parts: readonly Part[];
      instances: readonly Instance[];
      quality: Quality;
    };

export interface UnchangedPart {
  readonly partId: string;
  readonly issues: Readonly<Record<string, FeatureIssue>>;
}

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'failed'; message: string }
  | { type: 'evaluated'; id: number; meshes: PartMesh[]; unchanged: UnchangedPart[]; ms: number }
  | { type: 'exported'; id: number; meshes: { partId: string; mesh: IndexedMesh }[] }
  | { type: 'interferences'; id: number; result: Interference[] }
  | { type: 'regions'; id: number; regions: SketchRegion[] }
  | { type: 'error'; id: number; message: string };
