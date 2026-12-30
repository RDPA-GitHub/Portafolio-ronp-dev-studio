import { updateFeature } from './document';
import { FEATURE_SPECS, type BoolOp, type CadDocument, type Feature, type Params, type Vec3 } from './model';
import { sketchNormal, sketchToWorld, type Placement } from './planes';
import { profileBounds } from './sketch';
import type { Manipulator } from './viewer';

/*
 * Flujo «croquis → operación» (como en Inventor), sin interfaz: aplicar el borrador de una extrusión o
 * revolución al documento, decidir hacia dónde corta y dónde va la flecha que cambia la distancia.
 */

export type DraftKind = 'extrude' | 'revolve';

/** Extrusión o revolución en curso (panel abierto, aún sin entrar al historial). */
export interface FeatureDraft {
  readonly kind: DraftKind;
  /** create: consume el croquis `targetId`; edit: cambia la operación `targetId`. */
  readonly mode: 'create' | 'edit';
  readonly targetId: string;
  readonly name: string;
  readonly op: BoolOp;
  readonly params: Params;
  /** El usuario eligió la dirección (si no, al pasar a Corte se orienta hacia la pieza). */
  readonly directionSet: boolean;
}

/** Documento con el borrador aplicado (vista previa en vivo y, al Aceptar, el cambio definitivo). */
export function applyDraft(doc: CadDocument, partId: string, draft: FeatureDraft): CadDocument {
  return updateFeature(doc, partId, draft.targetId, (f): Feature => {
    const params = { ...FEATURE_SPECS[draft.kind].defaults, ...draft.params };
    if (draft.mode === 'edit') return { ...f, name: draft.name, op: draft.op, params };
    // Crear: el croquis se consume y pasa a ser la operación (queda anidado en el árbol).
    return {
      ...f,
      kind: draft.kind,
      name: draft.name,
      op: draft.op,
      params,
      sketch: { name: f.name },
      profile: f.profile ?? { shapes: [] },
    };
  });
}

/**
 * Dirección para cortar: hacia el lado del plano donde está la pieza (un croquis sobre una cara mira
 * hacia afuera; cortar «hacia adelante» no tocaría nada).
 */
export function cutFlip(placement: Placement, bbox: { min: Vec3; max: Vec3 } | null | undefined): boolean {
  if (!bbox) return false;
  const n = sketchNormal(placement);
  const c: Vec3 = [
    (bbox.min[0] + bbox.max[0]) / 2 - placement.position[0],
    (bbox.min[1] + bbox.max[1]) / 2 - placement.position[1],
    (bbox.min[2] + bbox.max[2]) / 2 - placement.position[2],
  ];
  return c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0;
}

/** Flecha de la extrusión: sale del centro del perfil, a lo largo de la normal (o de su inversa). */
export function extrudeManipulator(feature: Feature, params: Params): Manipulator | null {
  if (feature.kind !== 'extrude' && feature.kind !== 'sketch') return null;
  if (params.extent === 'through') return null;
  const shapes = feature.profile?.shapes.filter((s) => s.op === 'add') ?? [];
  const b = profileBounds(shapes);
  if (!b) return null;
  const placement = { position: feature.position, rotation: feature.rotation };
  const origin = sketchToWorld([(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2], placement);
  const n = sketchNormal(placement);
  const sign = params.flip === true && params.symmetric !== true ? -1 : 1;
  const depth = typeof params.depth === 'number' ? params.depth : 10;
  return {
    origin,
    direction: [n[0] * sign, n[1] * sign, n[2] * sign],
    length: params.symmetric === true ? depth / 2 : depth,
  };
}
