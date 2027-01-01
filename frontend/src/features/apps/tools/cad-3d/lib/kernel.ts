import { BlendError, ballCorners, blendMesh, facePrism, offsetFaces, type RawMesh } from './blend';
import type { CircularQuality, CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import {
  FEATURE_SPECS,
  THROUGH_ALL,
  holeDims,
  isRepeatable,
  num,
  type Axis,
  type Feature,
  type Instance,
  type Part,
  type Profile,
  type Quality,
  type Vec2,
  type Vec3,
} from './model';
import { buildRenderData, meshStats, type PartStats } from './meshing';
import { rotate } from './planes';
import { gearContour, isLine, shapeContour, type CurveQuality } from './sketch';
import { EMPTY_PICK, buildTopology, findEdge, findFace, pickData, vertexAt, type PickData } from './topology';

/*
 * Núcleo geométrico (corre en un Web Worker; en las pruebas, en Node). Convierte el árbol de operaciones
 * de cada pieza en un sólido de Manifold con estas garantías:
 *   - Cada paso queda en caché por una huella de su contenido y de todo lo anterior: editar la operación N
 *     solo recalcula desde N; cambiar de pieza o renombrar no recalcula nada.
 *   - Una operación inválida no rompe la pieza: se marca (como la X roja de los CAD) y se omite.
 *   - Toda la memoria WASM se libera (los objetos temporales y lo que sale de la caché).
 */

export const QUALITY_SETTINGS: Readonly<Record<Quality, { edge: number; minAngle: number }>> = {
  draft: { edge: 1.5, minAngle: 15 },
  normal: { edge: 0.6, minAngle: 7.5 },
  high: { edge: 0.25, minAngle: 3.6 },
};

export type FeatureIssue =
  'invalid' | 'noEffect' | 'sourceMissing' | 'empty' | 'refMissing' | 'size' | 'line' | 'ribOpen';

export interface PartMesh {
  readonly partId: string;
  /** Huella del resultado: si no cambia, la vista conserva la geometría que ya tiene. */
  readonly key: string;
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  /** Índice de operación (en featureIds) de cada triángulo; 0xffff = sin operación. */
  readonly triFeature: Uint16Array;
  readonly featureIds: readonly string[];
  readonly edges: Float32Array;
  /** Caras y aristas que se pueden elegir. */
  readonly pick: PickData;
  /** Aristas y caras que usa cada operación (redondeo, vaciado…), para resaltarlas al editarla. */
  readonly used: Readonly<Record<string, UsedRefs>>;
  readonly stats: PartStats;
  readonly issues: Readonly<Record<string, FeatureIssue>>;
}

export interface IndexedMesh {
  readonly vertices: Float32Array;
  readonly triangles: Uint32Array;
}

export interface Interference {
  readonly a: string;
  readonly b: string;
  readonly volume: number;
}

/** Geometría de lo elegido por una operación: segmentos de arista y triángulos de cara (xyz seguidos). */
export interface UsedRefs {
  /** Una lista por cada arista o cara elegida, en el mismo orden (vacía si ya no existe). */
  readonly edges: readonly (readonly number[])[];
  readonly faces: readonly (readonly number[])[];
}

/** Zona cerrada de un croquis (entre sus contornos), que se puede extruir por separado. */
export interface SketchRegion {
  /** Punto interior: identifica la zona. */
  readonly p: Vec2;
  /** ¿Forma parte del perfil completo? */
  readonly on: boolean;
  /** Triángulos de la zona (x, y seguidos). */
  readonly tris: readonly number[];
}

interface Disposable {
  delete(): void;
}

interface StepEntry {
  readonly acc: Manifold | null;
  readonly issue: FeatureIssue | null;
  /** originalID del cuerpo de la operación (para saber qué triángulo es de qué operación). */
  readonly originalId: number;
  /** Otros cuerpos de la misma operación (un redondeo puede sumar y restar). */
  readonly moreIds?: readonly number[];
  readonly used?: UsedRefs;
}

interface PartResult {
  readonly key: string;
  readonly acc: Manifold | null;
  readonly issues: Record<string, FeatureIssue>;
  readonly origin: Map<number, number>;
  readonly featureIds: string[];
  readonly used: Record<string, UsedRefs>;
}

/* ── Huellas ─────────────────────────────────────────────────────────────────────────────── */

function fnv(text: string, seed: number): number {
  let h = seed >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function hash(text: string): string {
  return fnv(text, 2166136261).toString(36) + fnv(text, 0x9747b28c).toString(36) + text.length.toString(36);
}

const EULER: Readonly<Record<string, Vec3>> = {
  '-z': [0, 0, 0],
  '+z': [180, 0, 0],
  '-x': [0, 90, 0],
  '+x': [0, -90, 0],
  '-y': [-90, 0, 0],
  '+y': [90, 0, 0],
};

const axisOf = (v: unknown, fallback: Axis): Axis => (v === 'x' || v === 'y' || v === 'z' ? v : fallback);
const AXIS_VEC: Readonly<Record<Axis, Vec3>> = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

/** Radio menor de un cilindro o taladro: fija la cuerda para que tenga al menos 24 lados. */
function smallest(f: Feature): number {
  const p = f.params;
  if (f.kind === 'hole') return holeDims(p).d / 2;
  if (f.kind === 'cylinder') return Math.max(0.05, num(p.radius, 15) - num(p.shell, 0));
  if (f.kind === 'gear' && num(p.bore, 0) > 0) return num(p.bore, 5) / 2;
  if (f.kind === 'torus') return num(p.minorRadius, 5);
  if (f.kind === 'sphere') return num(p.radius, 15);
  return Infinity;
}

const isZero = (v: Vec3) => v[0] === 0 && v[1] === 0 && v[2] === 0;

/* ── Núcleo ──────────────────────────────────────────────────────────────────────────────── */

export class CadKernel {
  private readonly cache = new Map<string, StepEntry | Manifold>();
  private readonly touched = new Set<string>();
  private readonly scratch = new Set<Disposable>();

  constructor(
    private readonly wasm: ManifoldToplevel,
    private readonly maxEntries = 240,
  ) {}

  /** Libera toda la memoria (al cerrar el worker). */
  dispose(): void {
    for (const value of this.cache.values()) this.free(value);
    this.cache.clear();
  }

  get cacheSize(): number {
    return this.cache.size;
  }

  /* ── API pública ─────────────────────────────────────────────────────────────────────── */

  /** Sólido de una pieza (sin generar la malla). */
  evaluate(part: Part, quality: Quality): PartResult {
    try {
      return this.evaluatePart(part, quality);
    } finally {
      this.endRun();
    }
  }

  /** Pieza lista para la vista: malla con normales por arista viva, aristas y propiedades físicas. */
  partMesh(part: Part, quality: Quality): PartMesh {
    try {
      const result = this.evaluatePart(part, quality);
      return this.toPartMesh(part.id, result);
    } finally {
      this.endRun();
    }
  }

  /** Malla indexada (vértices compartidos, sin pérdida de topología) para exportar STL/3MF/OBJ. */
  indexedMesh(part: Part, quality: Quality): IndexedMesh {
    try {
      const { acc } = this.evaluatePart(part, quality);
      if (!acc) return { vertices: new Float32Array(0), triangles: new Uint32Array(0) };
      const mesh = acc.getMesh();
      const n = mesh.numProp;
      const count = mesh.vertProperties.length / n;
      const vertices = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        vertices[i * 3] = mesh.vertProperties[i * n]!;
        vertices[i * 3 + 1] = mesh.vertProperties[i * n + 1]!;
        vertices[i * 3 + 2] = mesh.vertProperties[i * n + 2]!;
      }
      return { vertices, triangles: new Uint32Array(mesh.triVerts) };
    } finally {
      this.endRun();
    }
  }

  /** Interferencias entre componentes del ensamblaje (volumen común > 0,001 mm³). */
  interferences(parts: readonly Part[], instances: readonly Instance[], quality: Quality): Interference[] {
    try {
      const byId = new Map(parts.map((p) => [p.id, p]));
      const placed: { id: string; m: Manifold; min: Vec3; max: Vec3 }[] = [];
      for (const inst of instances) {
        if (inst.hidden) continue;
        const part = byId.get(inst.partId);
        if (!part) continue;
        const { acc } = this.evaluatePart(part, quality);
        if (!acc) continue;
        const m = this.track(acc.rotate(inst.rotation).translate(inst.position));
        const box = m.boundingBox();
        placed.push({ id: inst.id, m, min: box.min, max: box.max });
      }
      const out: Interference[] = [];
      for (let i = 0; i < placed.length; i++)
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i]!;
          const b = placed[j]!;
          const overlap = [0, 1, 2].every((k) => a.min[k]! < b.max[k]! && b.min[k]! < a.max[k]!);
          if (!overlap) continue;
          const volume = this.track(a.m.intersect(b.m)).volume();
          if (volume > 1e-3) out.push({ a: a.id, b: b.id, volume });
        }
      return out;
    } finally {
      this.endRun();
    }
  }

  /* ── Evaluación de una pieza ─────────────────────────────────────────────────────────── */

  private evaluatePart(part: Part, quality: Quality): PartResult {
    const q = QUALITY_SETTINGS[quality];
    const featureKeys = new Map<string, string>();
    const issues: Record<string, FeatureIssue> = {};
    const origin = new Map<number, number>();
    const featureIds = part.features.map((f) => f.id);
    const byId = new Map(part.features.map((f, i) => [f.id, { f, i }]));
    const used: Record<string, UsedRefs> = {};
    let chain: string = quality;
    let acc: Manifold | null = null;

    part.features.forEach((feature, index) => {
      const key = this.featureKey(feature, byId, featureKeys, quality);
      featureKeys.set(feature.id, key);
      // Los croquis sin consumir son geometría de construcción: no cambian el sólido ni la caché.
      if (feature.suppressed || FEATURE_SPECS[feature.kind].construction) return;
      chain = hash(chain + '|' + key);
      const stepKey = 'step:' + chain;
      let step = this.get(stepKey) as StepEntry | undefined;
      if (!step) {
        step = this.computeStep(feature, index, byId, featureKeys, acc, q, quality, (id) => {
          const at = origin.get(id);
          return at === undefined ? undefined : featureIds[at];
        });
        this.put(stepKey, step);
      }
      if (step.issue) issues[feature.id] = step.issue;
      if (step.originalId >= 0) origin.set(step.originalId, index);
      for (const id of step.moreIds ?? []) origin.set(id, index);
      if (step.used) used[feature.id] = step.used;
      acc = step.acc;
    });
    return { key: chain, acc, issues, origin, featureIds, used };
  }

  private featureKey(
    f: Feature,
    byId: Map<string, { f: Feature; i: number }>,
    keys: Map<string, string>,
    quality: Quality,
  ): string {
    // Sin id ni nombre: renombrar o duplicar una operación no invalida la caché.
    const content = {
      kind: f.kind,
      op: f.op,
      suppressed: f.suppressed,
      params: f.params,
      position: f.position,
      rotation: f.rotation,
      // Las cotas no cambian la geometría (ya están aplicadas a las figuras).
      shapes: f.profile?.shapes,
      onSketch: f.sketch !== undefined,
      regions: f.regions,
      edges: f.edges,
      faces: f.faces,
    };
    const src = typeof f.params.source === 'string' ? f.params.source : '';
    const srcKey = src && byId.has(src) ? (keys.get(src) ?? 'pending') : '';
    return hash(JSON.stringify(content) + quality + srcKey);
  }

  private computeStep(
    feature: Feature,
    index: number,
    byId: Map<string, { f: Feature; i: number }>,
    keys: Map<string, string>,
    acc: Manifold | null,
    q: { edge: number; minAngle: number },
    quality: Quality,
    ownerOf: (originalId: number) => string | undefined,
  ): StepEntry {
    const spec = FEATURE_SPECS[feature.kind];
    if (spec.group === 'modify' || feature.kind === 'rib') {
      if (!acc) return { acc: null, issue: 'noEffect', originalId: -1 };
      try {
        return feature.kind === 'rib' ? this.rib(feature, acc) : this.modify(feature, acc, q, ownerOf);
      } catch (error) {
        return { acc, issue: error instanceof BlendError ? 'size' : 'invalid', originalId: -1 };
      }
    }
    let tool: Manifold;
    let op = feature.op;
    try {
      if (spec.group === 'pattern') {
        const src = byId.get(String(feature.params.source ?? ''));
        if (!src || src.i >= index || src.f.suppressed || !isRepeatable(src.f.kind)) {
          return { acc, issue: 'sourceMissing', originalId: -1 };
        }
        op = src.f.op;
        const base = this.toolFor(src.f, keys.get(src.f.id) ?? '', q, quality);
        tool = this.patternTool(feature, base);
      } else {
        tool = this.toolFor(feature, keys.get(feature.id) ?? '', q, quality);
      }
    } catch {
      return { acc, issue: 'invalid', originalId: -1 };
    }
    if (tool.isEmpty()) return { acc, issue: 'empty', originalId: -1 };
    const originalId = tool.originalID();

    if (!acc) {
      // Primer cuerpo: cortar o intersecar sobre nada no produce nada.
      if (op !== 'add') return { acc: null, issue: 'noEffect', originalId: -1 };
      return { acc: this.untrack(tool), issue: null, originalId };
    }
    const before = acc.volume();
    const next = op === 'add' ? acc.add(tool) : op === 'cut' ? acc.subtract(tool) : acc.intersect(tool);
    const after = next.volume();
    const unchanged = Math.abs(after - before) <= Math.max(1e-6, before * 1e-9);
    return { acc: next, issue: unchanged ? 'noEffect' : null, originalId };
  }

  /** Cuerpo de una operación, ya posicionado, con su propio originalID (en caché). */
  private toolFor(
    f: Feature,
    key: string,
    q: { edge: number; minAngle: number },
    quality: Quality,
  ): Manifold {
    const cacheKey = 'tool:' + key + quality;
    const cached = this.get(cacheKey) as Manifold | undefined;
    if (cached) return cached;
    const cq: CircularQuality = { minAngle: q.minAngle, minEdgeLength: Math.min(q.edge, smallest(f) * 0.26) };
    const curve: CurveQuality = { edge: q.edge, maxSeg: Math.ceil(360 / q.minAngle) };
    let m = this.build(f, cq, curve);
    if (FEATURE_SPECS[f.kind].placed) {
      if (!isZero(f.rotation)) m = this.track(m.rotate(f.rotation));
      if (!isZero(f.position)) m = this.track(m.translate(f.position));
    }
    const tool = m.asOriginal();
    this.put(cacheKey, tool);
    return tool;
  }

  private build(f: Feature, cq: CircularQuality, curve: CurveQuality): Manifold {
    const { Manifold: M, CrossSection: CS } = this.wasm;
    const p = f.params;
    const pos = (v: number) => Math.max(v, 0.001);
    switch (f.kind) {
      case 'box': {
        const w = pos(num(p.width, 40));
        const d = pos(num(p.depth, 30));
        const h = pos(num(p.height, 20));
        const all = p.edgeMode === 'all';
        const r = Math.max(0, num(p.edgeRadius, 0));
        const outer = this.roundedBox(w, d, h, r, all, curve, cq);
        const t = Math.max(0, num(p.shell, 0));
        if (t <= 0) return outer;
        const openTop = p.openTop !== false;
        const wi = w - 2 * t;
        const di = d - 2 * t;
        const hi = openTop ? h - t + Math.max(r, 1) + 1 : h - 2 * t;
        if (wi <= 0.01 || di <= 0.01 || hi <= 0.01) throw new Error('shell');
        const inner = this.roundedBox(wi, di, hi, Math.max(0, r - t), all, curve, cq);
        return this.track(outer.subtract(this.track(inner.translate([0, 0, t]))));
      }
      case 'cylinder': {
        const r = pos(num(p.radius, 15));
        const h = pos(num(p.height, 30));
        const outer = this.track(M.cylinder(h, r, r, cq));
        const t = Math.max(0, num(p.shell, 0));
        if (t <= 0) return outer;
        const openTop = p.openTop !== false;
        const ri = r - t;
        const hi = openTop ? h - t + 1 : h - 2 * t;
        if (ri <= 0.01 || hi <= 0.01) throw new Error('shell');
        return this.track(outer.subtract(this.track(M.cylinder(hi, ri, ri, cq).translate([0, 0, t]))));
      }
      case 'cone': {
        const rb = Math.max(0, num(p.radiusBottom, 15));
        const rt = Math.max(0, num(p.radiusTop, 5));
        const h = pos(num(p.height, 25));
        if (rb <= 0 && rt <= 0) throw new Error('cone');
        if (rb <= 0)
          return this.track(
            this.track(M.cylinder(h, rt, 0, cq))
              .mirror([0, 0, 1])
              .translate([0, 0, h]),
          );
        return this.track(M.cylinder(h, rb, rt, cq));
      }
      case 'sphere':
        return this.track(M.sphere(pos(num(p.radius, 15)), cq));
      case 'torus': {
        const major = pos(num(p.majorRadius, 20));
        const minor = Math.min(pos(num(p.minorRadius, 5)), major * 0.995);
        return this.track(this.track(CS.circle(minor, cq).translate([major, 0])).revolve(cq));
      }
      case 'extrude': {
        const cs = this.profile(f.profile, curve, f.regions);
        // «A través de todo» solo tiene sentido al cortar o intersecar (al unir crearía un bloque enorme).
        const through = p.extent === 'through' && f.op !== 'add';
        const depth = through ? THROUGH_ALL : pos(num(p.depth, 10));
        const twist = num(p.twist, 0);
        const scale = Math.max(0, num(p.topScale, 100)) / 100;
        const divisions = twist ? Math.min(180, Math.ceil(Math.abs(twist) / 5)) : 0;
        const symmetric = p.symmetric === true;
        const solid = this.track(cs.extrude(depth, divisions, twist, scale, symmetric));
        // Dirección invertida: hacia −Z del croquis (la cara del croquis queda arriba).
        return p.flip === true && !symmetric ? this.track(solid.translate([0, 0, -depth])) : solid;
      }
      case 'revolve': {
        const cs = this.profile(f.profile, curve, f.regions);
        const angle = Math.min(360, Math.max(1, num(p.angle, 360)));
        let solid = this.track(cs.revolve(cq, angle));
        if (p.flip === true && angle < 360) solid = this.track(solid.mirror([0, 1, 0]));
        // Croquis sobre un plano: el eje Y del croquis es el eje de giro y el perfil queda en su plano.
        return f.sketch ? this.track(solid.rotate([-90, 0, 0])) : solid;
      }
      case 'hole': {
        const { d, headD, headDepth } = holeDims(p);
        const head = String(p.head ?? 'none');
        const depth = p.through === false ? pos(num(p.depth, 10)) : 10_000;
        const e = 0.05; // sobresale de la cara de entrada: corte limpio, sin caras coincidentes
        let tool = this.track(M.cylinder(depth + e, d / 2, d / 2, cq).translate([0, 0, -depth]));
        if (head === 'counterbore' && headD > d && headDepth > 0) {
          tool = this.track(
            tool.add(
              this.track(M.cylinder(headDepth + e, headD / 2, headD / 2, cq).translate([0, 0, -headDepth])),
            ),
          );
        } else if (head === 'countersink' && headD > d && headDepth > 0) {
          const cone = this.track(M.cylinder(headDepth, d / 2, headD / 2, cq).translate([0, 0, -headDepth]));
          const cap = this.track(M.cylinder(e, headD / 2, headD / 2, cq));
          tool = this.track(this.track(tool.add(cone)).add(cap));
        }
        const dir = EULER[String(p.direction ?? '-z')] ?? EULER['-z']!;
        return isZero(dir) ? tool : this.track(tool.rotate(dir));
      }
      case 'gear': {
        const contour = gearContour(p, curve.edge < 0.5 ? 12 : curve.edge < 1 ? 8 : 5);
        let cs = this.track(new CS([contour]));
        const bore = Math.max(0, num(p.bore, 0));
        const root = num(p.module, 2) * (num(p.teeth, 20) - 2.5);
        if (bore > 0 && bore < root * 0.95) cs = this.track(cs.subtract(this.track(CS.circle(bore / 2, cq))));
        return this.track(cs.extrude(pos(num(p.thickness, 8))));
      }
      default:
        throw new Error('kind');
    }
  }

  private roundedBox(
    w: number,
    d: number,
    h: number,
    r: number,
    all: boolean,
    curve: CurveQuality,
    cq: CircularQuality,
  ): Manifold {
    const { Manifold: M, CrossSection: CS } = this.wasm;
    if (all && r > 0.001) {
      const rr = Math.min(r, w / 2 - 0.001, d / 2 - 0.001, h / 2 - 0.001);
      if (rr > 0.001) {
        const ball = this.track(M.sphere(rr, cq));
        const xs = [-w / 2 + rr, w / 2 - rr];
        const ys = [-d / 2 + rr, d / 2 - rr];
        const zs = [rr, h - rr];
        const corners: Manifold[] = [];
        for (const x of xs)
          for (const y of ys) for (const z of zs) corners.push(this.track(ball.translate([x, y, z])));
        return this.track(M.hull(corners));
      }
    }
    if (r > 0.001) {
      const contour = shapeContour(
        { id: 'b', type: 'rect', op: 'add', x: 0, y: 0, w, h: d, r, sides: 4, rotation: 0, points: [] },
        curve,
      );
      return this.track(this.track(new CS([contour])).extrude(h));
    }
    return this.track(M.cube([w, d, h], true).translate([0, 0, h / 2]));
  }

  private profile(
    profile: Profile | undefined,
    curve: CurveQuality,
    regions?: readonly Vec2[],
  ): CrossSection {
    const { CrossSection: CS } = this.wasm;
    if (regions) {
      const chosen = this.cells(profile, curve).filter((c) =>
        c.windingNumber(regions as Vec2[]).some((n) => n > 0),
      );
      if (!chosen.length) throw new Error('profile');
      return chosen.reduce((a, b) => this.track(a.add(b)));
    }
    let cs: CrossSection | null = null;
    for (const shape of profile?.shapes ?? []) {
      const contour = shapeContour(shape, curve);
      if (contour.length < 3) continue;
      const piece = this.track(shape.type === 'poly' ? CS.evenOdd([contour]) : new CS([contour]));
      if (!cs) {
        if (shape.op === 'add') cs = piece;
        continue;
      }
      cs = this.track(shape.op === 'add' ? cs.add(piece) : cs.subtract(piece));
    }
    if (!cs || cs.isEmpty()) throw new Error('profile');
    return cs;
  }

  /** Zonas cerradas que forman los contornos del croquis al cruzarse. */
  private cells(profile: Profile | undefined, curve: CurveQuality): CrossSection[] {
    const { CrossSection: CS } = this.wasm;
    const solid = (cs: CrossSection) => cs.area() > 1e-4;
    let cells: CrossSection[] = [];
    let cover: CrossSection | null = null;
    for (const shape of profile?.shapes ?? []) {
      const contour = shapeContour(shape, curve);
      if (contour.length < 3) continue;
      const piece = this.track(shape.type === 'poly' ? CS.evenOdd([contour]) : new CS([contour]));
      cells = cells
        .flatMap((c) => [this.track(c.intersect(piece)), this.track(c.subtract(piece))])
        .concat(cover ? this.track(piece.subtract(cover)) : piece)
        .filter(solid);
      cover = cover ? this.track(cover.add(piece)) : piece;
    }
    return cells.flatMap((c) => c.decompose().map((x) => this.track(x))).filter(solid);
  }

  /** Zonas de un croquis, para elegirlas en la vista al extruir. */
  regions(profile: Profile, quality: Quality): SketchRegion[] {
    try {
      const q = QUALITY_SETTINGS[quality];
      const curve: CurveQuality = { edge: q.edge, maxSeg: Math.ceil(360 / q.minAngle) };
      let all: CrossSection | null = null;
      try {
        all = this.profile(profile, curve);
      } catch {
        /* sin perfil completo: igual se pueden elegir zonas sueltas */
      }
      return this.cells(profile, curve).map((cell) => {
        const polygons = cell.toPolygons();
        const points = polygons.flat();
        const tris: number[] = [];
        let best: Vec2 = [0, 0];
        let most = -1;
        for (const t of this.wasm.triangulate(polygons)) {
          const [a, b, c] = [points[t[0]]!, points[t[1]]!, points[t[2]]!];
          tris.push(a[0], a[1], b[0], b[1], c[0], c[1]);
          const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
          if (area <= most) continue;
          most = area;
          best = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
        }
        return { p: best, on: !!all && all.windingNumber([best])[0]! > 0, tris };
      });
    } finally {
      this.endRun();
    }
  }

  /* ── Operaciones sobre el sólido ─────────────────────────────────────────────────────── */

  /** Malla del sólido con sus caras y aristas. */
  private topology(solid: Manifold, ownerOf: (originalId: number) => string | undefined) {
    const mesh = this.meshOf(solid);
    const owners: (string | undefined)[] = [];
    const runs = new Int32Array(mesh.tris.length / 3).fill(-1);
    for (let r = 0; r < mesh.raw.runOriginalID.length; r++) {
      owners.push(ownerOf(mesh.raw.runOriginalID[r]!));
      runs.fill(r, mesh.raw.runIndex[r]! / 3, mesh.raw.runIndex[r + 1]! / 3);
    }
    // Dos tramos de la misma operación son el mismo origen.
    const same = owners.map((o) => (o === undefined ? -1 : owners.indexOf(o)));
    const topo = buildTopology(
      mesh.verts,
      mesh.tris,
      runs.map((r) => same[r] ?? -1),
    );
    return { ...mesh, topo, ownerId: (tri: number) => owners[runs[tri]!] };
  }

  /** Posiciones y triángulos con los vértices repetidos ya unidos. */
  private meshOf(solid: Manifold) {
    const raw = solid.getMesh64();
    const n = raw.numProp;
    const verts = new Float64Array((raw.vertProperties.length / n) * 3);
    for (let i = 0; i < verts.length / 3; i++)
      for (let k = 0; k < 3; k++) verts[i * 3 + k] = raw.vertProperties[i * n + k]!;
    const to = new Map<number, number>();
    raw.mergeFromVert.forEach((v, i) => to.set(v, raw.mergeToVert[i]!));
    const tris = Uint32Array.from(raw.triVerts, (v) => to.get(v) ?? v);
    return { raw, verts, tris, to };
  }

  private fromRaw(raw: RawMesh): Manifold {
    const { Manifold: M, Mesh64 } = this.wasm;
    return this.track(new M(new Mesh64({ numProp: 3, vertProperties: raw.verts, triVerts: raw.tris })));
  }

  private modify(
    f: Feature,
    acc: Manifold,
    q: { edge: number; minAngle: number },
    ownerOf: (originalId: number) => string | undefined,
  ): StepEntry {
    const t = this.topology(acc, ownerOf);
    const { topo } = t;
    if (f.kind === 'fillet' || f.kind === 'chamfer') {
      const found = (f.edges ?? []).map((ref) => findEdge(topo, ref, t.ownerId));
      const chains = [...new Set(found)].filter((c) => c !== null);
      const used: UsedRefs = {
        edges: found.map(
          (c) => c?.segs.flatMap((s) => [...vertexAt(topo, s.a), ...vertexAt(topo, s.b)]) ?? [],
        ),
        faces: [],
      };
      if (!chains.length) return { acc, issue: 'refMissing', originalId: -1, used };
      const size = num(f.kind === 'fillet' ? f.params.radius : f.params.distance, 2);
      const step = Math.max(q.minAngle, Math.min(15, (q.edge / size) * (180 / Math.PI)));
      const cuts: Manifold[] = [];
      const fills: Manifold[] = [];
      try {
        for (const chain of chains)
          (chain.convex ? cuts : fills).push(
            this.fromRaw(blendMesh(topo, chain, { kind: f.kind, size, step })),
          );
        if (f.kind === 'fillet')
          for (const c of ballCorners(topo, chains, size)) {
            const ball = this.track(this.sphere(size, step).translate(c.center));
            const zone = this.track(this.wasm.Manifold.hull(c.hull));
            (c.convex ? cuts : fills).push(this.track(zone.subtract(ball)));
          }
      } catch (error) {
        return { acc, issue: error instanceof BlendError ? 'size' : 'invalid', originalId: -1, used };
      }
      const [fill, cut] = [fills, cuts].map((list) =>
        list.length ? this.track(this.track(this.wasm.Manifold.union(list)).asOriginal()) : null,
      );
      let next = acc;
      if (fill) next = this.track(next.add(fill));
      if (cut) next = this.track(next.subtract(cut));
      const ids = [fill, cut].flatMap((m) => (m ? [m.originalID()] : []));
      return this.changed(acc, next, {
        originalId: ids[0] ?? -1,
        moreIds: ids.slice(1),
        used,
        issue: found.includes(null) ? 'refMissing' : null,
      });
    }

    const refs = f.faces ?? [];
    const found = refs.map((ref) => findFace(topo, ref, t.ownerId));
    const faces = new Set(found.filter((i) => i >= 0));
    const tris = found.map((): number[] => []);
    topo.face.forEach((face, i) => {
      const at = found.indexOf(face);
      if (at >= 0) for (let k = 0; k < 3; k++) tris[at]!.push(...vertexAt(topo, topo.tris[i * 3 + k]!));
    });
    const used: UsedRefs = { edges: [], faces: tris };
    const missing = found.includes(-1);
    if (f.kind === 'shell') {
      if (refs.length && !faces.size) return { acc, issue: 'refMissing', originalId: -1, used };
      const wall = Math.max(0.01, num(f.params.wall, 2));
      try {
        // El hueco es la misma pieza con las paredes hacia dentro y las caras abiertas hacia fuera.
        const verts = offsetFaces(topo, (i) => (faces.has(topo.face[i]!) ? 0.5 : -wall));
        const hollow = this.track(this.fromRaw({ verts, tris: t.tris }).asOriginal());
        const next = this.track(acc.subtract(hollow));
        return this.changed(acc, next, {
          originalId: hollow.originalID(),
          used,
          issue: missing ? 'refMissing' : null,
        });
      } catch {
        return { acc, issue: 'size', originalId: -1, used };
      }
    }
    if (!faces.size) return { acc, issue: 'refMissing', originalId: -1, used };
    const shift = num(f.params.shift, 5);
    if (!shift) return { acc, issue: 'noEffect', originalId: -1, used };
    try {
      const verts = offsetFaces(topo, (i) => (faces.has(topo.face[i]!) ? shift : 0));
      const { raw } = t;
      for (let i = 0; i < verts.length / 3; i++) {
        const v = t.to.get(i) ?? i;
        for (let k = 0; k < 3; k++) raw.vertProperties[i * raw.numProp + k] = verts[v * 3 + k]!;
      }
      const next = this.track(new this.wasm.Manifold(raw));
      return this.changed(acc, next, { originalId: -1, used, issue: missing ? 'refMissing' : null });
    } catch {
      // Las paredes vecinas no se pueden prolongar (p. ej. junto a un redondeo): se extruye la cara.
      if ([...faces].some((i) => !topo.planar[i])) return { acc, issue: 'size', originalId: -1, used };
      const e = Math.min(0.01, Math.abs(shift) / 10);
      const tool = this.track(
        this.track(
          this.wasm.Manifold.union(
            [...faces].map((i) =>
              this.fromRaw(facePrism(topo, i, shift > 0 ? -e : shift, shift > 0 ? shift : e)),
            ),
          ),
        ).asOriginal(),
      );
      const next = this.track(shift > 0 ? acc.add(tool) : acc.subtract(tool));
      return this.changed(acc, next, {
        originalId: tool.originalID(),
        used,
        issue: missing ? 'refMissing' : null,
      });
    }
  }

  /** Resultado de una operación sobre el sólido, marcando si no cambió nada o si lo hizo desaparecer. */
  private changed(before: Manifold, next: Manifold, step: Omit<StepEntry, 'acc'>): StepEntry {
    const a = before.volume();
    const b = next.volume();
    if (next.isEmpty() || !(b > 0)) return { ...step, acc: before, issue: 'size', originalId: -1 };
    if (Math.abs(a - b) <= Math.max(1e-6, a * 1e-9)) return { ...step, acc: next, issue: 'noEffect' };
    return { ...step, acc: next };
  }

  /** Esfera con meridianos alineados a los arcos de los redondeos. */
  private sphere(r: number, step: number): Manifold {
    return this.track(this.wasm.Manifold.sphere(r, { minAngle: step, minEdgeLength: 1e-3 }));
  }

  /** Nervio: pared centrada en el plano del croquis, desde cada línea abierta hasta la pieza. */
  private rib(f: Feature, acc: Manifold): StepEntry {
    const { CrossSection: CS, Manifold: M } = this.wasm;
    const lines = (f.profile?.shapes ?? []).filter(isLine).map((s) => shapeContour(s));
    if (!lines.length) return { acc, issue: 'line', originalId: -1 };
    const t = Math.max(0.05, num(f.params.thickness, 5));
    const box = acc.boundingBox();
    const span = [0, 1, 2].map((k) => box.max[k]! - box.min[k]!);
    const reach = 2 * Math.hypot(...span) + Math.hypot(...f.position) + 10;
    const place = (p: Vec3): Vec3 => {
      const r = rotate(p, f.rotation);
      return [r[0] + f.position[0], r[1] + f.position[1], r[2] + f.position[2]];
    };
    const walls: Manifold[] = [];
    for (const [a, b] of lines as [Vec2, Vec2][]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 1e-6) continue;
      const sides = f.params.flip === true ? [-1, 1] : [1, -1];
      for (const side of sides) {
        const d: Vec2 = [((b[1] - a[1]) / l) * side, (-(b[0] - a[0]) / l) * side];
        const far = (p: Vec2): Vec2 => [p[0] + d[0] * reach, p[1] + d[1] * reach];
        const quad = side > 0 ? [b, a, far(a), far(b)] : [a, b, far(b), far(a)];
        const flat = this.track(this.track(new CS([quad])).extrude(t));
        const wall = this.track(
          this.track(this.track(flat.translate([0, 0, -t / 2])).rotate(f.rotation)).translate(f.position),
        );
        const loose = this.track(wall.subtract(acc))
          .decompose()
          .map((m) => this.track(m));
        const at = (k: number, depth: number) =>
          place([a[0] + (b[0] - a[0]) * k + d[0] * depth, a[1] + (b[1] - a[1]) * k + d[1] * depth, 0]);
        // Trozos que nacen en la línea y no se escapan por el otro lado de la pieza.
        const near = [0.1, 0.3, 0.5, 0.7, 0.9].map((k) => at(k, 1e-3));
        const end = [0.02, 0.25, 0.5, 0.75, 0.98].map((k) => at(k, reach * 0.999));
        const good = loose.filter(
          (m) => m.windingNumber(near).some((n) => n > 0) && !m.windingNumber(end).some((n) => n > 0),
        );
        if (!good.length) continue;
        walls.push(...good);
        break;
      }
    }
    if (!walls.length) return { acc, issue: 'ribOpen', originalId: -1 };
    const tool = this.track(this.track(M.union(walls)).asOriginal());
    return this.changed(acc, this.track(acc.add(tool)), { originalId: tool.originalID(), issue: null });
  }

  /** Copias del cuerpo de origen (sin el original) para patrones y simetría. */
  private patternTool(f: Feature, base: Manifold): Manifold {
    const { Manifold: M } = this.wasm;
    const p = f.params;
    const copies: Manifold[] = [];
    if (f.kind === 'linearPattern') {
      const a = AXIS_VEC[axisOf(p.axis, 'x')];
      const b = AXIS_VEC[axisOf(p.axis2, 'y')];
      const n1 = Math.min(100, Math.max(1, Math.round(num(p.count, 3))));
      const n2 = Math.min(100, Math.max(1, Math.round(num(p.count2, 1))));
      const s1 = num(p.spacing, 15);
      const s2 = num(p.spacing2, 15);
      if (n1 * n2 > 400) throw new Error('pattern');
      for (let i = 0; i < n1; i++)
        for (let j = 0; j < n2; j++) {
          if (i === 0 && j === 0) continue;
          copies.push(
            this.track(
              base.translate([
                a[0] * s1 * i + b[0] * s2 * j,
                a[1] * s1 * i + b[1] * s2 * j,
                a[2] * s1 * i + b[2] * s2 * j,
              ]),
            ),
          );
        }
    } else if (f.kind === 'circularPattern') {
      const axis = axisOf(p.axis, 'z');
      const n = Math.min(360, Math.max(2, Math.round(num(p.count, 6))));
      const total = Math.min(360, Math.max(1, num(p.angle, 360)));
      const step = total >= 360 ? 360 / n : total / (n - 1);
      const ca = num(p.centerA, 0);
      const cb = num(p.centerB, 0);
      const center: Vec3 = axis === 'x' ? [0, ca, cb] : axis === 'y' ? [ca, 0, cb] : [ca, cb, 0];
      const toOrigin = this.track(base.translate([-center[0], -center[1], -center[2]]));
      for (let k = 1; k < n; k++) {
        const deg = step * k;
        const rot: Vec3 = axis === 'x' ? [deg, 0, 0] : axis === 'y' ? [0, deg, 0] : [0, 0, deg];
        copies.push(this.track(this.track(toOrigin.rotate(rot)).translate(center)));
      }
    } else {
      const plane = String(p.plane ?? 'yz');
      const normal: Vec3 = plane === 'yz' ? [1, 0, 0] : plane === 'xz' ? [0, 1, 0] : [0, 0, 1];
      const o = num(p.offset, 0);
      const shift: Vec3 = [normal[0] * o, normal[1] * o, normal[2] * o];
      const moved = this.track(base.translate([-shift[0], -shift[1], -shift[2]]));
      copies.push(this.track(this.track(moved.mirror(normal)).translate(shift)));
    }
    if (!copies.length) throw new Error('pattern');
    const union = copies.length === 1 ? copies[0]! : this.track(M.union(copies));
    return this.track(union.asOriginal());
  }

  /* ── Malla para la vista ─────────────────────────────────────────────────────────────── */

  private toPartMesh(partId: string, result: PartResult): PartMesh {
    const empty: PartMesh = {
      partId,
      key: result.key,
      positions: new Float32Array(0),
      normals: new Float32Array(0),
      triFeature: new Uint16Array(0),
      featureIds: result.featureIds,
      edges: new Float32Array(0),
      pick: EMPTY_PICK,
      used: result.used,
      stats: { volume: 0, area: 0, bbox: null, centroid: null, triangles: 0, genus: 0 },
      issues: result.issues,
    };
    const acc = result.acc;
    if (!acc || acc.isEmpty()) return empty;
    const { featureIds, origin } = result;
    const t = this.topology(acc, (id) => {
      const at = origin.get(id);
      return at === undefined ? undefined : featureIds[at];
    });
    const index = new Map(featureIds.map((id, i) => [id, i]));
    const triFeature = Uint16Array.from(t.topo.face, (_, i) => index.get(t.ownerId(i) ?? '') ?? 0xffff);
    const render = buildRenderData(t.verts, 3, t.tris, triFeature);
    const stats = meshStats(t.verts, 3, t.tris);
    return {
      ...empty,
      positions: render.positions,
      normals: render.normals,
      edges: render.edges,
      pick: pickData(t.topo, t.ownerId),
      triFeature,
      stats: { ...stats, volume: acc.volume(), area: acc.surfaceArea(), genus: acc.genus() },
    };
  }

  /* ── Caché y memoria ─────────────────────────────────────────────────────────────────── */

  private get(key: string): StepEntry | Manifold | undefined {
    const value = this.cache.get(key);
    if (value !== undefined) {
      // LRU: se reinserta al final.
      this.cache.delete(key);
      this.cache.set(key, value);
      this.touched.add(key);
    }
    return value;
  }

  private put(key: string, value: StepEntry | Manifold): void {
    const held = 'acc' in value ? value.acc : value;
    if (held) this.scratch.delete(held);
    this.cache.set(key, value);
    this.touched.add(key);
  }

  private track<T extends Disposable>(value: T): T {
    this.scratch.add(value);
    return value;
  }

  private untrack<T extends Disposable>(value: T): T {
    this.scratch.delete(value);
    return value;
  }

  /** Libera el sólido de una entrada que salió de la caché, si ninguna otra entrada lo usa. */
  private free(value: StepEntry | Manifold): void {
    const target = 'acc' in value ? value.acc : value;
    if (!target) return;
    for (const v of this.cache.values()) if (('acc' in v ? v.acc : v) === target) return;
    try {
      target.delete();
    } catch {
      /* ya liberado */
    }
  }

  /** Fin de una petición: libera temporales y recorta la caché (nunca lo usado en esta petición). */
  private endRun(): void {
    const inCache = new Set<unknown>();
    for (const v of this.cache.values()) inCache.add('acc' in v ? v.acc : v);
    for (const item of this.scratch) {
      if (inCache.has(item)) continue;
      try {
        item.delete();
      } catch {
        /* ya liberado */
      }
    }
    this.scratch.clear();
    if (this.cache.size > this.maxEntries) {
      for (const [key, value] of this.cache) {
        if (this.cache.size <= this.maxEntries) break;
        if (this.touched.has(key)) continue;
        this.cache.delete(key);
        this.free(value);
      }
    }
    this.touched.clear();
  }
}
