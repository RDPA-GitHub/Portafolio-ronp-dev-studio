import {
  AXES,
  BOOL_OPS,
  CAD_FORMAT,
  DEFAULT_DRAWING,
  DEFAULT_MOTION,
  FEATURE_SPECS,
  LIMITS,
  MATERIALS,
  QUALITIES,
  SHAPE_TYPES,
  newDocument,
  newPart,
  type BoolOp,
  type CadDocument,
  type DrawingSettings,
  type EdgeRef,
  type FaceRef,
  type Feature,
  type FeatureKind,
  type Instance,
  type MaterialId,
  type Motion,
  type ParamValue,
  type Part,
  type Profile,
  type SketchShape,
  type Vec2,
  type Vec3,
} from './model';
import { cleanDims } from './sketch';

/*
 * Lectura defensiva de un documento (del historial, de un archivo .json o de una versión anterior):
 * todo valor se valida y se acota; lo desconocido se descarta. Nunca lanza: devuelve null si no es un
 * documento CAD.
 */

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback: string, max: number = LIMITS.text) =>
  typeof v === 'string' ? v.replace(/\p{Cc}/gu, ' ').slice(0, max) : fallback;
const finite = (v: unknown, fallback: number, min = -1e5, max = 1e5) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
const vec3 = (v: unknown): Vec3 =>
  Array.isArray(v) && v.length === 3 ? [finite(v[0], 0), finite(v[1], 0), finite(v[2], 0)] : [0, 0, 0];
const vec2 = (v: unknown): Vec2 | null =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && Number.isFinite(n))
    ? [finite(v[0], 0), finite(v[1], 0)]
    : null;
const id = (v: unknown, prefix: string, used: Set<string>): string => {
  let out = typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : `${prefix}${used.size + 1}x`;
  while (used.has(out)) out += 'x';
  used.add(out);
  return out;
};
const HEX = /^#[0-9a-f]{6}$/i;

function parseShape(raw: unknown, used: Set<string>): SketchShape | null {
  if (!isObj(raw) || !SHAPE_TYPES.includes(raw.type as SketchShape['type'])) return null;
  const points = Array.isArray(raw.points)
    ? raw.points
        .slice(0, LIMITS.points)
        .map(vec2)
        .filter((p): p is Vec2 => p !== null)
    : [];
  return {
    id: id(raw.id, 's', used),
    type: raw.type as SketchShape['type'],
    op: raw.op === 'cut' ? 'cut' : 'add',
    x: finite(raw.x, 0),
    y: finite(raw.y, 0),
    w: finite(raw.w, 40, 0, 1e4),
    h: finite(raw.h, 30, 0, 1e4),
    r: finite(raw.r, 10, 0, 1e4),
    sides: Math.round(finite(raw.sides, 6, 3, 64)),
    rotation: finite(raw.rotation, 0, -360, 360),
    points,
  };
}

function parseProfile(raw: unknown, used: Set<string>): Profile {
  const rawShapes = isObj(raw) && Array.isArray(raw.shapes) ? raw.shapes : [];
  const shapes = rawShapes
    .slice(0, LIMITS.shapes)
    .map((s) => parseShape(s, used))
    .filter((s): s is SketchShape => s !== null);
  const rawDims = isObj(raw) && Array.isArray(raw.dims) ? raw.dims : [];
  const dims = cleanDims(
    shapes,
    rawDims
      .slice(0, LIMITS.dims)
      .filter(isObj)
      .filter((d) => typeof d.shape === 'string' && typeof d.key === 'string')
      .map((d) => ({ id: id(d.id, 'd', used), shape: String(d.shape), key: String(d.key).slice(0, 12) })),
  );
  return dims.length ? { shapes, dims } : { shapes };
}

const point3 = (raw: unknown): Vec3 | null =>
  Array.isArray(raw) &&
  raw.length >= 3 &&
  raw.slice(0, 3).every((v) => typeof v === 'number' && Number.isFinite(v))
    ? vec3(raw)
    : null;

function parseList<T>(raw: unknown, read: (item: Record<string, unknown>) => T | null): T[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, LIMITS.refs)
    .filter(isObj)
    .map(read)
    .filter((x): x is T & {} => x !== null);
}
const ref = (raw: unknown, key: string) => (typeof raw === 'string' ? { [key]: raw.slice(0, 40) } : {});

const parseEdges = (raw: unknown): EdgeRef[] =>
  parseList(raw, (e) => {
    const [p, n1, n2] = [point3(e.p), point3(e.n1), point3(e.n2)];
    return p && n1 && n2 ? { p, n1, n2, ...ref(e.f1, 'f1'), ...ref(e.f2, 'f2') } : null;
  });
const parseFaces = (raw: unknown): FaceRef[] =>
  parseList(raw, (e) => {
    const [p, n] = [point3(e.p), point3(e.n)];
    return p && n ? { p, n, ...ref(e.f, 'f') } : null;
  });

function parseFeature(raw: unknown, used: Set<string>): Feature | null {
  if (!isObj(raw) || typeof raw.kind !== 'string' || !(raw.kind in FEATURE_SPECS)) return null;
  const kind = raw.kind as FeatureKind;
  const spec = FEATURE_SPECS[kind];
  const rawParams = isObj(raw.params) ? raw.params : {};
  const params: Record<string, ParamValue> = { ...spec.defaults };
  for (const p of spec.params) {
    const v = rawParams[p.key];
    if (p.kind === 'bool') params[p.key] = typeof v === 'boolean' ? v : spec.defaults[p.key]!;
    else if (p.kind === 'select')
      params[p.key] = typeof v === 'string' && p.options.includes(v) ? v : spec.defaults[p.key]!;
    else if (p.kind === 'source') params[p.key] = typeof v === 'string' ? v.slice(0, 40) : '';
    else params[p.key] = finite(v, spec.defaults[p.key] as number, p.min, p.max);
  }
  const op = BOOL_OPS.includes(raw.op as BoolOp) ? (raw.op as BoolOp) : (spec.ops[0] ?? 'add');
  return {
    id: id(raw.id, 'f', used),
    name: str(raw.name, kind),
    kind,
    op: spec.ops.length && !spec.ops.includes(op) ? spec.ops[0]! : op,
    suppressed: raw.suppressed === true,
    params,
    position: vec3(raw.position),
    rotation: vec3(raw.rotation),
    ...(spec.profile ? { profile: parseProfile(raw.profile, used) } : {}),
    ...(spec.profile && Array.isArray(raw.regions) && raw.regions.length
      ? {
          regions: raw.regions
            .slice(0, LIMITS.refs)
            .map(vec2)
            .filter((p): p is Vec2 => p !== null),
        }
      : {}),
    ...(spec.group === 'modify' ? { edges: parseEdges(raw.edges), faces: parseFaces(raw.faces) } : {}),
    ...(spec.profile && isObj(raw.sketch) ? { sketch: { name: str(raw.sketch.name, 'Sketch') } } : {}),
  };
}

function parsePart(raw: unknown, used: Set<string>): Part | null {
  if (!isObj(raw)) return null;
  const material =
    typeof raw.material === 'string' && raw.material in MATERIALS ? (raw.material as MaterialId) : 'pla';
  const features = Array.isArray(raw.features) ? raw.features : [];
  return {
    id: id(raw.id, 'p', used),
    name: str(raw.name, 'Pieza'),
    material,
    color: typeof raw.color === 'string' && HEX.test(raw.color) ? raw.color : MATERIALS[material].color,
    features: features
      .slice(0, LIMITS.features)
      .map((f) => parseFeature(f, used))
      .filter((f): f is Feature => f !== null),
  };
}

function parseMotion(raw: unknown): Motion {
  if (!isObj(raw)) return DEFAULT_MOTION;
  return {
    type: raw.type === 'rotate' || raw.type === 'slide' ? raw.type : 'none',
    axis: AXES.includes(raw.axis as Motion['axis']) ? (raw.axis as Motion['axis']) : 'z',
    speed: finite(raw.speed, 30, -600, 600),
    range: finite(raw.range, 20, 0, 1e4),
    phase: finite(raw.phase, 0, -360, 360),
  };
}

function parseInstance(raw: unknown, parts: ReadonlySet<string>, used: Set<string>): Instance | null {
  if (!isObj(raw) || typeof raw.partId !== 'string' || !parts.has(raw.partId)) return null;
  return {
    id: id(raw.id, 'i', used),
    partId: raw.partId,
    name: str(raw.name, 'Componente'),
    position: vec3(raw.position),
    rotation: vec3(raw.rotation),
    motion: parseMotion(raw.motion),
    hidden: raw.hidden === true,
  };
}

function parseDrawing(raw: unknown): DrawingSettings {
  if (!isObj(raw)) return DEFAULT_DRAWING;
  return {
    sheet: raw.sheet === 'A3' ? 'A3' : 'A4',
    scale: finite(raw.scale, 0, 0, 100),
    projection: raw.projection === 'third' ? 'third' : 'first',
    author: str(raw.author, ''),
    number: str(raw.number, ''),
    dimensions: raw.dimensions !== false,
    target: str(raw.target, '', 40),
  };
}

export function parseDocument(raw: unknown, fallbackName: string): CadDocument | null {
  if (!isObj(raw) || raw.format !== CAD_FORMAT || !Array.isArray(raw.parts)) return null;
  const used = new Set<string>();
  const parts = raw.parts
    .slice(0, LIMITS.parts)
    .map((p) => parsePart(p, used))
    .filter((p): p is Part => p !== null);
  if (!parts.length) return null;
  const partIds = new Set(parts.map((p) => p.id));
  const instances = (Array.isArray(raw.instances) ? raw.instances : [])
    .slice(0, LIMITS.instances)
    .map((i) => parseInstance(i, partIds, used))
    .filter((i): i is Instance => i !== null);
  const doc = newDocument(str(raw.name, fallbackName, LIMITS.name) || fallbackName, parts, instances);
  return {
    ...doc,
    quality: QUALITIES.includes(raw.quality as CadDocument['quality'])
      ? (raw.quality as CadDocument['quality'])
      : 'normal',
    drawing: parseDrawing(raw.drawing),
  };
}

/** Documento en blanco: una pieza vacía. */
export function blankDocument(name: string, partName: string): CadDocument {
  return newDocument(name, [newPart(partName)]);
}

/* ── Deshacer / rehacer ─────────────────────────────────────────────────────────────────── */

export interface History {
  readonly doc: CadDocument;
  readonly past: readonly CadDocument[];
  readonly future: readonly CadDocument[];
  /** Clave del último cambio: los cambios seguidos de la misma clave (arrastrar, teclear) se agrupan. */
  readonly lastKey: string | null;
  readonly lastAt: number;
}

export type HistoryAction =
  | { type: 'change'; doc: CadDocument; key?: string; now?: number }
  | { type: 'reset'; doc: CadDocument }
  | { type: 'undo' }
  | { type: 'redo' };

/** Devuelve el valor o lanza: para invariantes del documento (siempre hay al menos una pieza). */
export function must<T>(value: T | undefined, what = 'valor'): T {
  if (value === undefined) throw new Error(`Falta ${what}`);
  return value;
}

export const HISTORY_LIMIT = 120;
const COALESCE_MS = 900;

export const initHistory = (doc: CadDocument): History => ({
  doc,
  past: [],
  future: [],
  lastKey: null,
  lastAt: 0,
});

export function historyReducer(state: History, action: HistoryAction): History {
  switch (action.type) {
    case 'change': {
      if (action.doc === state.doc) return state;
      const now = action.now ?? Date.now();
      const merge =
        action.key !== undefined && action.key === state.lastKey && now - state.lastAt < COALESCE_MS;
      return {
        doc: action.doc,
        past: merge ? state.past : [...state.past, state.doc].slice(-HISTORY_LIMIT),
        future: [],
        lastKey: action.key ?? null,
        lastAt: now,
      };
    }
    case 'reset':
      return initHistory(action.doc);
    case 'undo': {
      const prev = state.past.at(-1);
      if (!prev) return state;
      return {
        doc: prev,
        past: state.past.slice(0, -1),
        future: [state.doc, ...state.future],
        lastKey: null,
        lastAt: 0,
      };
    }
    case 'redo': {
      const next = state.future[0];
      if (!next) return state;
      return {
        doc: next,
        past: [...state.past, state.doc],
        future: state.future.slice(1),
        lastKey: null,
        lastAt: 0,
      };
    }
  }
}

/* ── Ediciones inmutables ───────────────────────────────────────────────────────────────── */

export function updatePart(doc: CadDocument, partId: string, fn: (p: Part) => Part): CadDocument {
  return { ...doc, parts: doc.parts.map((p) => (p.id === partId ? fn(p) : p)) };
}

export function updateFeature(
  doc: CadDocument,
  partId: string,
  featureId: string,
  fn: (f: Feature) => Feature,
): CadDocument {
  return updatePart(doc, partId, (p) => ({
    ...p,
    features: p.features.map((f) => (f.id === featureId ? fn(f) : f)),
  }));
}

export function updateInstance(
  doc: CadDocument,
  instanceId: string,
  fn: (i: Instance) => Instance,
): CadDocument {
  return { ...doc, instances: doc.instances.map((i) => (i.id === instanceId ? fn(i) : i)) };
}

/** Siguiente nombre libre: «Caja 1», «Caja 2»… */
export function nextName(base: string, taken: readonly string[]): string {
  const used = new Set(taken);
  for (let n = 1; ; n++) {
    const name = `${base} ${n}`;
    if (!used.has(name)) return name;
  }
}
