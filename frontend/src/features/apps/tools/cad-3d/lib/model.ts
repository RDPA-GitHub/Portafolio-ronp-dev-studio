/*
 * Modelo del documento CAD (lo que se guarda en el historial de la cuenta).
 *
 * Convenciones (como en los CAD mecánicos):
 *   - Unidades en milímetros y grados. Eje Z hacia arriba; la vista frontal mira desde −Y.
 *   - Cada pieza es un árbol de operaciones paramétricas: la geometría NO se guarda, se recalcula
 *     (por eso un proyecto ocupa pocos KB y cabe holgado en el límite de 1 MB del servidor).
 *   - Las rotaciones son ángulos de Euler extrínsecos X → Y → Z (Manifold.rotate y Euler 'ZYX' de three).
 */

export type Vec2 = [number, number];
export type Vec3 = [number, number, number];

export const CAD_FORMAT = 'ronp-cad';
export const CAD_VERSION = 1;

/* ── Operaciones ─────────────────────────────────────────────────────────────────────────── */

export type BoolOp = 'add' | 'cut' | 'intersect';
export const BOOL_OPS: readonly BoolOp[] = ['add', 'cut', 'intersect'];

export type FeatureKind =
  | 'sketch'
  | 'box'
  | 'cylinder'
  | 'cone'
  | 'sphere'
  | 'torus'
  | 'extrude'
  | 'revolve'
  | 'rib'
  | 'fillet'
  | 'chamfer'
  | 'shell'
  | 'moveFace'
  | 'hole'
  | 'gear'
  | 'linearPattern'
  | 'circularPattern'
  | 'mirror';

export type ParamValue = number | boolean | string;
export type Params = Readonly<Record<string, ParamValue>>;

export type NumberKind = 'length' | 'angle' | 'count' | 'percent';

export type ParamSpec =
  | {
      readonly key: string;
      readonly kind: NumberKind;
      readonly min: number;
      readonly max: number;
      readonly step: number;
    }
  | { readonly key: string; readonly kind: 'bool' }
  | { readonly key: string; readonly kind: 'select'; readonly options: readonly string[] }
  | { readonly key: string; readonly kind: 'source' };

export type FeatureGroup = 'solid' | 'sketch' | 'modify' | 'mechanical' | 'pattern';

export interface FeatureSpec {
  readonly group: FeatureGroup;
  readonly params: readonly ParamSpec[];
  readonly defaults: Params;
  /** Operaciones permitidas; la primera es la predeterminada. Vacío = hereda la del origen. */
  readonly ops: readonly BoolOp[];
  /** Usa un croquis 2D (extruir, revolucionar). */
  readonly profile?: true;
  /** Posición y rotación propias (los patrones y la simetría no las usan). */
  readonly placed: boolean;
  /** Geometría de construcción (croquis sin consumir): no genera sólido. */
  readonly construction?: true;
}

export const HOLE_SIZES = ['M2', 'M2.5', 'M3', 'M4', 'M5', 'M6', 'M8', 'M10', 'M12', 'custom'] as const;
export const HOLE_HEADS = ['none', 'counterbore', 'countersink'] as const;
export const DIRECTIONS = ['-z', '+z', '-x', '+x', '-y', '+y'] as const;
export const AXES = ['x', 'y', 'z'] as const;
export type Axis = (typeof AXES)[number];
export const PLANES = ['yz', 'xz', 'xy'] as const;
/** Extensión de una extrusión: distancia fija o «a través de todo» (solo para cortar o intersecar). */
export const EXTENTS = ['distance', 'through'] as const;
/** Profundidad equivalente a «a través de todo» (mayor que cualquier pieza admitida). */
export const THROUGH_ALL = 10_000;

/**
 * Agujeros pasantes métricos (ISO 273, ajuste medio) y alojamientos aproximados para tornillos
 * ISO 4762 (avellanado cilíndrico) e ISO 10642 (avellanado cónico a 90°).
 */
export const HOLE_TABLE: Readonly<
  Record<
    Exclude<(typeof HOLE_SIZES)[number], 'custom'>,
    { d: number; cb: number; cbDepth: number; cs: number }
  >
> = {
  M2: { d: 2.4, cb: 4.4, cbDepth: 2.3, cs: 4.4 },
  'M2.5': { d: 2.9, cb: 5.5, cbDepth: 2.8, cs: 5.5 },
  M3: { d: 3.4, cb: 6.5, cbDepth: 3.4, cs: 6.7 },
  M4: { d: 4.5, cb: 8, cbDepth: 4.4, cs: 9 },
  M5: { d: 5.5, cb: 10, cbDepth: 5.4, cs: 11.2 },
  M6: { d: 6.6, cb: 11, cbDepth: 6.4, cs: 13.4 },
  M8: { d: 9, cb: 15, cbDepth: 8.6, cs: 17.9 },
  M10: { d: 11, cb: 18, cbDepth: 10.6, cs: 22.4 },
  M12: { d: 13.5, cb: 20, cbDepth: 12.6, cs: 26.9 },
};

const len = (key: string, min: number, max: number, step = 1): ParamSpec => ({
  key,
  kind: 'length',
  min,
  max,
  step,
});
const ang = (key: string, min: number, max: number, step = 1): ParamSpec => ({
  key,
  kind: 'angle',
  min,
  max,
  step,
});
const count = (key: string, min: number, max: number): ParamSpec => ({
  key,
  kind: 'count',
  min,
  max,
  step: 1,
});
const bool = (key: string): ParamSpec => ({ key, kind: 'bool' });
const select = (key: string, options: readonly string[]): ParamSpec => ({ key, kind: 'select', options });
const source: ParamSpec = { key: 'source', kind: 'source' };

const MAX_LEN = 2000;
const SOLID_OPS: readonly BoolOp[] = ['add', 'cut', 'intersect'];

export const FEATURE_SPECS: Readonly<Record<FeatureKind, FeatureSpec>> = {
  // Croquis 2D sin consumir (como en Inventor): un plano con figuras y cotas que luego usa una extrusión.
  sketch: {
    group: 'sketch',
    params: [],
    defaults: {},
    ops: [],
    profile: true,
    placed: true,
    construction: true,
  },
  box: {
    group: 'solid',
    params: [
      len('width', 0.1, MAX_LEN),
      len('depth', 0.1, MAX_LEN),
      len('height', 0.1, MAX_LEN),
      len('edgeRadius', 0, MAX_LEN / 2, 0.5),
      select('edgeMode', ['vertical', 'all']),
      len('shell', 0, MAX_LEN / 2, 0.5),
      bool('openTop'),
    ],
    defaults: {
      width: 40,
      depth: 30,
      height: 20,
      edgeRadius: 0,
      edgeMode: 'vertical',
      shell: 0,
      openTop: true,
    },
    ops: SOLID_OPS,
    placed: true,
  },
  cylinder: {
    group: 'solid',
    params: [
      len('radius', 0.05, MAX_LEN / 2, 0.5),
      len('height', 0.1, MAX_LEN),
      len('shell', 0, MAX_LEN / 2, 0.5),
      bool('openTop'),
    ],
    defaults: { radius: 15, height: 30, shell: 0, openTop: true },
    ops: SOLID_OPS,
    placed: true,
  },
  cone: {
    group: 'solid',
    params: [
      len('radiusBottom', 0, MAX_LEN / 2, 0.5),
      len('radiusTop', 0, MAX_LEN / 2, 0.5),
      len('height', 0.1, MAX_LEN),
    ],
    defaults: { radiusBottom: 15, radiusTop: 5, height: 25 },
    ops: SOLID_OPS,
    placed: true,
  },
  sphere: {
    group: 'solid',
    params: [len('radius', 0.05, MAX_LEN / 2, 0.5)],
    defaults: { radius: 15 },
    ops: SOLID_OPS,
    placed: true,
  },
  torus: {
    group: 'solid',
    params: [len('majorRadius', 0.1, MAX_LEN / 2, 0.5), len('minorRadius', 0.05, MAX_LEN / 4, 0.5)],
    defaults: { majorRadius: 20, minorRadius: 5 },
    ops: SOLID_OPS,
    placed: true,
  },
  extrude: {
    group: 'sketch',
    params: [
      select('extent', EXTENTS),
      len('depth', 0.05, MAX_LEN),
      bool('symmetric'),
      bool('flip'),
      { key: 'topScale', kind: 'percent', min: 0, max: 400, step: 5 },
      ang('twist', -720, 720, 5),
    ],
    defaults: { extent: 'distance', depth: 10, symmetric: false, flip: false, topScale: 100, twist: 0 },
    ops: SOLID_OPS,
    profile: true,
    placed: true,
  },
  revolve: {
    group: 'sketch',
    params: [ang('angle', 1, 360, 1), bool('flip')],
    defaults: { angle: 360, flip: false },
    ops: SOLID_OPS,
    profile: true,
    placed: true,
  },
  // Nervio: una pared desde una línea abierta del croquis hasta encontrar la pieza.
  rib: {
    group: 'sketch',
    params: [len('thickness', 0.1, MAX_LEN, 0.5), bool('flip')],
    defaults: { thickness: 5, flip: false },
    ops: [],
    profile: true,
    placed: true,
  },
  // Operaciones sobre el sólido ya hecho: usan las aristas o caras elegidas en la vista.
  fillet: {
    group: 'modify',
    params: [len('radius', 0.05, 500, 0.5)],
    defaults: { radius: 2 },
    ops: [],
    placed: false,
  },
  chamfer: {
    group: 'modify',
    params: [len('distance', 0.05, 500, 0.5)],
    defaults: { distance: 2 },
    ops: [],
    placed: false,
  },
  shell: {
    group: 'modify',
    params: [len('wall', 0.1, 500, 0.5)],
    defaults: { wall: 2 },
    ops: [],
    placed: false,
  },
  moveFace: {
    group: 'modify',
    params: [len('shift', -MAX_LEN, MAX_LEN, 1)],
    defaults: { shift: 5 },
    ops: [],
    placed: false,
  },
  hole: {
    group: 'mechanical',
    params: [
      select('size', HOLE_SIZES),
      len('diameter', 0.1, MAX_LEN / 2, 0.1),
      bool('through'),
      len('depth', 0.1, MAX_LEN, 0.5),
      select('head', HOLE_HEADS),
      len('headDiameter', 0.1, MAX_LEN / 2, 0.1),
      len('headDepth', 0, MAX_LEN, 0.1),
      select('direction', DIRECTIONS),
    ],
    defaults: {
      size: 'M4',
      diameter: 4.5,
      through: true,
      depth: 10,
      head: 'none',
      headDiameter: 8,
      headDepth: 4.4,
      direction: '-z',
    },
    ops: ['cut'],
    placed: true,
  },
  gear: {
    group: 'mechanical',
    params: [
      len('module', 0.2, 20, 0.25),
      count('teeth', 6, 200),
      len('thickness', 0.2, MAX_LEN, 0.5),
      ang('pressureAngle', 14.5, 30, 0.5),
      len('bore', 0, MAX_LEN / 2, 0.5),
    ],
    defaults: { module: 2, teeth: 20, thickness: 8, pressureAngle: 20, bore: 5 },
    ops: SOLID_OPS,
    placed: true,
  },
  linearPattern: {
    group: 'pattern',
    params: [
      source,
      select('axis', AXES),
      count('count', 1, 100),
      len('spacing', -MAX_LEN, MAX_LEN, 0.5),
      select('axis2', AXES),
      count('count2', 1, 100),
      len('spacing2', -MAX_LEN, MAX_LEN, 0.5),
    ],
    defaults: { source: '', axis: 'x', count: 3, spacing: 15, axis2: 'y', count2: 1, spacing2: 15 },
    ops: [],
    placed: false,
  },
  circularPattern: {
    group: 'pattern',
    params: [
      source,
      select('axis', AXES),
      count('count', 2, 360),
      ang('angle', 1, 360, 1),
      len('centerA', -MAX_LEN, MAX_LEN, 0.5),
      len('centerB', -MAX_LEN, MAX_LEN, 0.5),
    ],
    defaults: { source: '', axis: 'z', count: 6, angle: 360, centerA: 0, centerB: 0 },
    ops: [],
    placed: false,
  },
  mirror: {
    group: 'pattern',
    params: [source, select('plane', PLANES), len('offset', -MAX_LEN, MAX_LEN, 0.5)],
    defaults: { source: '', plane: 'yz', offset: 0 },
    ops: [],
    placed: false,
  },
};

export const FEATURE_KINDS = Object.keys(FEATURE_SPECS) as FeatureKind[];
export const isModifyKind = (kind: FeatureKind) => FEATURE_SPECS[kind].group === 'modify';
/** ¿La puede repetir un patrón? Solo las que tienen un cuerpo propio. */
export const isRepeatable = (kind: FeatureKind) =>
  kind !== 'rib' && !['modify', 'pattern'].includes(FEATURE_SPECS[kind].group);
export const isPatternKind = (kind: FeatureKind) => FEATURE_SPECS[kind].group === 'pattern';

/* ── Croquis 2D ──────────────────────────────────────────────────────────────────────────── */

export type ShapeType = 'rect' | 'circle' | 'polygon' | 'slot' | 'poly';
export const SHAPE_TYPES: readonly ShapeType[] = ['rect', 'circle', 'polygon', 'slot', 'poly'];

export interface SketchShape {
  readonly id: string;
  readonly type: ShapeType;
  /** Suma o resta dentro del croquis (ventanas, agujeros del perfil). */
  readonly op: 'add' | 'cut';
  readonly x: number;
  readonly y: number;
  /** Ancho (rectángulo) o distancia entre centros (ranura). */
  readonly w: number;
  readonly h: number;
  /** Radio (círculo, polígono, ranura) o radio de esquina (rectángulo). */
  readonly r: number;
  readonly sides: number;
  readonly rotation: number;
  /** Vértices de la polilínea, relativos a (x, y). */
  readonly points: readonly Vec2[];
}

/**
 * Cota del croquis (como las cotas «que mandan» de Inventor): muestra una medida de una figura y,
 * al editarla, cambia la geometría. Una medida acotada queda fija al arrastrar con el ratón.
 *   w, h   ancho y alto del rectángulo · distancia entre centros de la ranura (w)
 *   d      diámetro del círculo o del polígono (circunscrito)
 *   width  ancho de la ranura (2·r)
 *   x, y   posición respecto del origen del croquis
 *   seg{i} longitud del tramo i de una polilínea
 */
export interface SketchDim {
  readonly id: string;
  readonly shape: string;
  readonly key: string;
}

export interface Profile {
  readonly shapes: readonly SketchShape[];
  readonly dims?: readonly SketchDim[];
}

/** Croquis consumido por una operación (se muestra anidado en el árbol, como en Inventor). */
export interface SketchRef {
  readonly name: string;
}

/** Arista de la pieza: un punto de su recorrido, las normales a cada lado y las operaciones que las crearon. */
export interface EdgeRef {
  readonly p: Vec3;
  readonly n1: Vec3;
  readonly n2: Vec3;
  readonly f1?: string;
  readonly f2?: string;
}

/** Cara de la pieza: un punto sobre ella, su normal y la operación que la creó. */
export interface FaceRef {
  readonly p: Vec3;
  readonly n: Vec3;
  readonly f?: string;
}

/* ── Piezas, operaciones y ensamblaje ───────────────────────────────────────────────────── */

export interface Feature {
  readonly id: string;
  readonly name: string;
  readonly kind: FeatureKind;
  readonly op: BoolOp;
  readonly suppressed: boolean;
  readonly params: Params;
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly profile?: Profile;
  /**
   * Croquis de origen. Si está, el perfil se dibujó sobre el plano de la operación (posición y rotación);
   * en una revolución el eje es el eje Y del croquis.
   */
  readonly sketch?: SketchRef;
  /** Zonas del croquis que se extruyen o giran (un punto dentro de cada una). Sin zonas: todo el perfil. */
  readonly regions?: readonly Vec2[];
  /** Aristas y caras elegidas (redondeo, chaflán, vaciado, mover cara). */
  readonly edges?: readonly EdgeRef[];
  readonly faces?: readonly FaceRef[];
}

export type MaterialId =
  'pla' | 'petg' | 'abs' | 'nylon' | 'resin' | 'aluminum' | 'steel' | 'stainless' | 'brass' | 'wood';

export interface MaterialPreset {
  /** Densidad en g/cm³. */
  readonly density: number;
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
  /** Imprimible en FDM/resina (muestra la estimación de filamento). */
  readonly printable: boolean;
}

export const MATERIALS: Readonly<Record<MaterialId, MaterialPreset>> = {
  pla: { density: 1.24, color: '#2f7cf6', metalness: 0, roughness: 0.42, printable: true },
  petg: { density: 1.27, color: '#16a34a', metalness: 0, roughness: 0.3, printable: true },
  abs: { density: 1.04, color: '#e2e8f0', metalness: 0, roughness: 0.5, printable: true },
  nylon: { density: 1.14, color: '#f1efe8', metalness: 0, roughness: 0.6, printable: true },
  resin: { density: 1.18, color: '#94a3b8', metalness: 0, roughness: 0.25, printable: true },
  aluminum: { density: 2.7, color: '#c3c9d1', metalness: 0.9, roughness: 0.32, printable: false },
  steel: { density: 7.85, color: '#8d939b', metalness: 0.92, roughness: 0.38, printable: false },
  stainless: { density: 8.0, color: '#b9bfc6', metalness: 0.95, roughness: 0.22, printable: false },
  brass: { density: 8.5, color: '#c9a043', metalness: 0.95, roughness: 0.3, printable: false },
  wood: { density: 0.7, color: '#b07a45', metalness: 0, roughness: 0.75, printable: false },
};
export const MATERIAL_IDS = Object.keys(MATERIALS) as MaterialId[];

export interface Part {
  readonly id: string;
  readonly name: string;
  readonly material: MaterialId;
  readonly color: string;
  readonly features: readonly Feature[];
}

export type MotionType = 'none' | 'rotate' | 'slide';

export interface Motion {
  readonly type: MotionType;
  readonly axis: Axis;
  /** Giro: revoluciones por minuto (negativo = sentido horario). Desplazamiento: mm/s máximos. */
  readonly speed: number;
  /** Recorrido del desplazamiento (mm). */
  readonly range: number;
  /** Desfase inicial del giro (grados), p. ej. medio diente para que dos engranajes encajen. */
  readonly phase: number;
}

export interface Instance {
  readonly id: string;
  readonly partId: string;
  readonly name: string;
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly motion: Motion;
  readonly hidden: boolean;
}

export type Quality = 'draft' | 'normal' | 'high';
export const QUALITIES: readonly Quality[] = ['draft', 'normal', 'high'];

export type SheetSize = 'A4' | 'A3';
export type Projection = 'first' | 'third';

export interface DrawingSettings {
  readonly sheet: SheetSize;
  /** 0 = automática; si no, el factor de escala (2 = 2:1, 0.5 = 1:2). */
  readonly scale: number;
  readonly projection: Projection;
  readonly author: string;
  readonly number: string;
  readonly dimensions: boolean;
  /** Qué se dibuja: una pieza o el ensamblaje completo. */
  readonly target: string;
}

export interface CadDocument {
  readonly format: typeof CAD_FORMAT;
  readonly version: typeof CAD_VERSION;
  readonly name: string;
  readonly parts: readonly Part[];
  readonly instances: readonly Instance[];
  readonly quality: Quality;
  readonly drawing: DrawingSettings;
}

/* ── Límites (también protegen el servidor: el contenido máximo es 1 MB) ────────────────── */

export const LIMITS = {
  name: 80,
  parts: 24,
  features: 160,
  instances: 64,
  shapes: 64,
  dims: 256,
  points: 256,
  refs: 200,
  text: 60,
} as const;

/* ── Fábricas ────────────────────────────────────────────────────────────────────────────── */

let counter = 0;
/** Identificador corto y único en el documento. */
export function newId(prefix: string): string {
  counter = (counter + 1) % 1_000_000;
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}${Date.now().toString(36).slice(-4)}${random}${counter.toString(36)}`;
}

export const ZERO: Vec3 = [0, 0, 0];

export function newShape(type: ShapeType, patch: Partial<SketchShape> = {}): SketchShape {
  const base: SketchShape = {
    id: newId('s'),
    type,
    op: 'add',
    x: 0,
    y: 0,
    w: type === 'slot' ? 30 : 40,
    h: 30,
    r: type === 'rect' ? 0 : type === 'slot' ? 6 : 15,
    sides: 6,
    rotation: 0,
    points:
      type === 'poly'
        ? [
            [-20, -15],
            [20, -15],
            [20, 5],
            [0, 15],
            [-20, 5],
          ]
        : [],
  };
  return { ...base, ...patch };
}

export function defaultProfile(kind: FeatureKind): Profile {
  if (kind === 'sketch') return { shapes: [] };
  if (kind === 'revolve') {
    // Perfil de revolución: X = radio, Y = altura (el eje es Y del croquis → Z de la pieza).
    return {
      shapes: [
        newShape('poly', {
          x: 0,
          y: 0,
          points: [
            [0, 0],
            [18, 0],
            [18, 4],
            [10, 8],
            [12, 26],
            [16, 30],
            [0, 30],
          ],
        }),
      ],
    };
  }
  return { shapes: [newShape('rect', { w: 40, h: 25, r: 4 })] };
}

export function newFeature(kind: FeatureKind, name: string, patch: Partial<Feature> = {}): Feature {
  const spec = FEATURE_SPECS[kind];
  const feature: Feature = {
    id: newId('f'),
    name,
    kind,
    op: spec.ops[0] ?? 'add',
    suppressed: false,
    params: { ...spec.defaults },
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    ...(spec.profile ? { profile: defaultProfile(kind) } : {}),
  };
  return { ...feature, ...patch };
}

export const DEFAULT_MOTION: Motion = { type: 'none', axis: 'z', speed: 30, range: 20, phase: 0 };

export function newPart(name: string, material: MaterialId = 'pla', features: readonly Feature[] = []): Part {
  return { id: newId('p'), name, material, color: MATERIALS[material].color, features };
}

export function newInstance(part: Part, name: string, patch: Partial<Instance> = {}): Instance {
  return {
    id: newId('i'),
    partId: part.id,
    name,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    motion: DEFAULT_MOTION,
    hidden: false,
    ...patch,
  };
}

export const DEFAULT_DRAWING: DrawingSettings = {
  sheet: 'A4',
  scale: 0,
  projection: 'first',
  author: '',
  number: '',
  dimensions: true,
  target: '',
};

export function newDocument(
  name: string,
  parts: readonly Part[],
  instances: readonly Instance[] = [],
): CadDocument {
  return {
    format: CAD_FORMAT,
    version: CAD_VERSION,
    name: name.slice(0, LIMITS.name),
    parts,
    instances,
    quality: 'normal',
    drawing: DEFAULT_DRAWING,
  };
}

/* ── Utilidades del árbol ───────────────────────────────────────────────────────────────── */

/** Resuelve el diámetro y el alojamiento de un agujero según su norma o sus valores propios. */
export function holeDims(params: Params): { d: number; headD: number; headDepth: number } {
  const size = String(params.size ?? 'custom');
  const head = String(params.head ?? 'none');
  const entry = size in HOLE_TABLE ? HOLE_TABLE[size as keyof typeof HOLE_TABLE] : null;
  const d = entry ? entry.d : num(params.diameter, 4);
  if (!entry) return { d, headD: num(params.headDiameter, d * 2), headDepth: num(params.headDepth, d) };
  if (head === 'counterbore') return { d, headD: entry.cb, headDepth: entry.cbDepth };
  if (head === 'countersink') return { d, headD: entry.cs, headDepth: (entry.cs - d) / 2 };
  return { d, headD: d, headDepth: 0 };
}

/** Diámetros de un engranaje recto (módulo m, z dientes): primitivo, exterior y de fondo. */
export function gearDims(params: Params): { pitch: number; outer: number; root: number } {
  const m = num(params.module, 2);
  const z = Math.round(num(params.teeth, 20));
  return { pitch: m * z, outer: m * (z + 2), root: m * (z - 2.5) };
}

export function num(value: ParamValue | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** Operaciones anteriores que un patrón o una simetría pueden repetir. */
export function patternSources(features: readonly Feature[], index: number): Feature[] {
  return features
    .slice(0, index)
    .filter((f) => !f.suppressed && !FEATURE_SPECS[f.kind].construction && isRepeatable(f.kind));
}

/** Croquis sin consumir de una pieza (los que una extrusión o una revolución pueden usar). */
export function openSketches(features: readonly Feature[]): Feature[] {
  return features.filter((f) => f.kind === 'sketch' && !f.suppressed);
}

/** Recorre el árbol y devuelve las operaciones que dependen (directa o indirectamente) de una. */
export function dependents(features: readonly Feature[], id: string): Set<string> {
  const out = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const f of features) {
      const src = f.params.source;
      if (typeof src === 'string' && (src === id || out.has(src)) && !out.has(f.id)) {
        out.add(f.id);
        changed = true;
      }
    }
  }
  return out;
}
