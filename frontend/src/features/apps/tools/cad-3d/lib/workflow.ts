import { updateFeature, updatePart } from './document';
import {
  FEATURE_SPECS,
  num,
  type BoolOp,
  type CadDocument,
  type EdgeRef,
  type FaceRef,
  type Feature,
  type FeatureKind,
  type Params,
  type Vec2,
  type Vec3,
} from './model';
import { placementOnPlane, sketchNormal, sketchToWorld, type Placement } from './planes';
import { profileBounds } from './sketch';
import type { Manipulator } from './viewer';

/*
 * Flujo «croquis → operación» (como en Inventor), sin interfaz: aplicar el borrador de una extrusión o
 * revolución al documento, decidir hacia dónde corta y dónde va la flecha que cambia la distancia.
 */

export type DraftKind = 'extrude' | 'revolve' | 'rib';
/** Operaciones sobre aristas o caras del sólido. */
export type ModifyKind = 'fillet' | 'chamfer' | 'shell' | 'moveFace';

const DRAFTS: readonly FeatureKind[] = [
  'extrude',
  'revolve',
  'rib',
  'fillet',
  'chamfer',
  'shell',
  'moveFace',
];
/** ¿La operación se edita con su panel (vista previa, Aceptar / Cancelar)? */
export const hasDraft = (kind: FeatureKind): kind is DraftKind | ModifyKind => DRAFTS.includes(kind);
export const isModify = (kind: FeatureKind): kind is ModifyKind => FEATURE_SPECS[kind].group === 'modify';
export const picksEdges = (kind: FeatureKind) => kind === 'fillet' || kind === 'chamfer';

/** Extrusión o revolución en curso (panel abierto, aún sin entrar al historial). */
export interface FeatureDraft {
  readonly kind: DraftKind | ModifyKind;
  /** create: consume el croquis `targetId`; edit: cambia la operación `targetId`. */
  readonly mode: 'create' | 'edit';
  readonly targetId: string;
  readonly name: string;
  readonly op: BoolOp;
  readonly params: Params;
  /** El usuario eligió la dirección (si no, al pasar a Corte se orienta hacia la pieza). */
  readonly directionSet: boolean;
  /** Operación nueva que se agrega al final (si no, se usa la que ya está en el árbol). */
  readonly fresh?: Feature;
  readonly regions?: readonly Vec2[];
  readonly edges?: readonly EdgeRef[];
  readonly faces?: readonly FaceRef[];
}

/** ¿Tiene todo lo que necesita para aceptarse? */
export function draftReady(d: FeatureDraft): boolean {
  if (picksEdges(d.kind)) return !!d.edges?.length;
  if (d.kind === 'moveFace') return !!d.faces?.length;
  return d.regions?.length !== 0;
}

/** La operación con las zonas, aristas y caras del borrador. */
function withPicks(f: Feature, d: FeatureDraft): Feature {
  const next: { -readonly [K in keyof Feature]: Feature[K] } = { ...f };
  if (d.regions) next.regions = d.regions;
  else delete next.regions;
  if (d.edges) next.edges = d.edges;
  if (d.faces) next.faces = d.faces;
  return next;
}

/** Documento con el borrador aplicado (vista previa en vivo y, al Aceptar, el cambio definitivo). */
export function applyDraft(doc: CadDocument, partId: string, draft: FeatureDraft): CadDocument {
  const { fresh } = draft;
  if (fresh) {
    const f = withPicks(
      { ...fresh, name: draft.name, kind: draft.kind, op: draft.op, params: draft.params },
      draft,
    );
    return updatePart(doc, partId, (p) => ({ ...p, features: [...p.features, f] }));
  }
  return updateFeature(doc, partId, draft.targetId, (old): Feature => {
    const f = withPicks(old, draft);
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

/** Lo que se muestra mientras se edita: al cambiar un redondeo o similar, la pieza hasta esa operación. */
export function previewDraft(doc: CadDocument, partId: string, draft: FeatureDraft): CadDocument {
  const next = applyDraft(doc, partId, draft);
  if (draft.mode === 'create' || !isModify(draft.kind)) return next;
  return updatePart(next, partId, (p) => ({
    ...p,
    features: p.features.slice(0, p.features.findIndex((f) => f.id === draft.targetId) + 1),
  }));
}

/** Flecha para empujar una cara plana. */
export function faceManipulator(draft: FeatureDraft): Manipulator | null {
  const face = draft.kind === 'moveFace' && draft.faces?.length === 1 ? draft.faces[0] : undefined;
  return face
    ? { origin: face.p, direction: face.n, length: num(draft.params.shift, 5), signed: true }
    : null;
}

/**
 * Ubicación de un taladro sobre una cara: entra perpendicular por el punto tocado (ajustado a medio
 * milímetro) o, en una cara redonda, por su centro.
 */
export function holePlacement(face: FaceRef, center: Vec3 | null): Placement {
  const axis = face.n.findIndex((v) => Math.abs(v) > 0.9999);
  const at =
    center ??
    (axis < 0 ? face.p : (face.p.map((v, i) => (i === axis ? v : Math.round(v * 2) / 2)) as unknown as Vec3));
  return { position: at, rotation: placementOnPlane(face.p, face.n).rotation };
}

/** Centro de un borde circular (segmentos xyz seguidos), o null si no es un círculo. */
export function circleCenter(lines: readonly number[]): Vec3 | null {
  const n = lines.length / 6;
  if (n < 8) return null;
  const c = [0, 1, 2].map((k) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += lines[i * 6 + k]!;
    return Math.round((sum / n) * 1e3) / 1e3 + 0;
  }) as unknown as Vec3;
  const r = (i: number) =>
    Math.hypot(lines[i * 6]! - c[0], lines[i * 6 + 1]! - c[1], lines[i * 6 + 2]! - c[2]);
  for (let i = 0; i < n; i++) if (Math.abs(r(i) - r(0)) > r(0) * 0.01) return null;
  return c;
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
