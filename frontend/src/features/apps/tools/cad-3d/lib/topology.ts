import type { EdgeRef, FaceRef, Vec3 } from './model';

/*
 * Topología de un sólido a partir de su malla: qué triángulos forman cada cara y qué segmentos forman cada
 * arista, para poder elegirlas (redondeo, chaflán, vaciado, mover cara). Sin dependencias.
 *
 *   - cara: triángulos coplanares, o los que forman una misma superficie curva;
 *   - arista: cadena de segmentos vivos (más de 20°) que siguen de forma tangente, como la selección
 *     de «cadena tangente» de los CAD: el borde de un agujero es una sola arista.
 *
 * Las referencias guardadas en el documento son geométricas (un punto y las normales vecinas, más la
 * operación que creó cada cara): si cambian las medidas de la pieza, se busca la arista equivalente.
 */

const SHARP_COS = Math.cos((20 * Math.PI) / 180);
const FLAT_COS = 1 - 1e-6;
const TURN_COS = Math.cos((50 * Math.PI) / 180);

/** Segmento de arista a→b: `t1` queda a su izquierda (visto desde fuera) y `t2` a su derecha. */
export interface EdgeSeg {
  readonly a: number;
  readonly b: number;
  readonly t1: number;
  readonly t2: number;
}

export interface EdgeChain {
  readonly segs: readonly EdgeSeg[];
  readonly closed: boolean;
  /** Arista saliente (se le quita material) o entrante (se le agrega). */
  readonly convex: boolean;
}

export interface Topology {
  readonly verts: ArrayLike<number>;
  readonly tris: ArrayLike<number>;
  /** Normal unitaria de cada triángulo (0,0,0 si es degenerado). */
  readonly normals: Float64Array;
  /** Cara de cada triángulo. */
  readonly face: Uint32Array;
  readonly planar: Uint8Array;
  readonly chains: readonly EdgeChain[];
  /** Triángulos que tocan cada vértice (CSR). */
  readonly vertStart: Uint32Array;
  readonly vertTris: Uint32Array;
}

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const addScaled = (a: Vec3, b: Vec3, k: number): Vec3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: Vec3): Vec3 => {
  const l = length(a);
  return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
};

export const vertexAt = (t: Pick<Topology, 'verts'>, v: number): Vec3 => [
  t.verts[v * 3]!,
  t.verts[v * 3 + 1]!,
  t.verts[v * 3 + 2]!,
];
export const normalAt = (t: Pick<Topology, 'normals'>, tri: number): Vec3 => [
  t.normals[tri * 3]!,
  t.normals[tri * 3 + 1]!,
  t.normals[tri * 3 + 2]!,
];

class Groups {
  private readonly parent: Uint32Array;
  constructor(n: number) {
    this.parent = new Uint32Array(n).map((_, i) => i);
  }
  find(i: number): number {
    let r = i;
    while (this.parent[r] !== r) r = this.parent[r]!;
    while (this.parent[i] !== r) {
      const next = this.parent[i]!;
      this.parent[i] = r;
      i = next;
    }
    return r;
  }
  join(a: number, b: number): void {
    this.parent[this.find(a)] = this.find(b);
  }
}

/** `owner`: operación que creó cada triángulo (−1 si no se sabe); separa superficies de distinto origen. */
export function buildTopology(
  verts: ArrayLike<number>,
  tris: ArrayLike<number>,
  owner?: ArrayLike<number>,
): Topology {
  const triCount = tris.length / 3;
  const vertCount = verts.length / 3;
  const normals = new Float64Array(tris.length);
  const point = (v: number): Vec3 => [verts[v * 3]!, verts[v * 3 + 1]!, verts[v * 3 + 2]!];
  for (let t = 0; t < triCount; t++) {
    const a = point(tris[t * 3]!);
    const n = cross(sub(point(tris[t * 3 + 1]!), a), sub(point(tris[t * 3 + 2]!), a));
    if (length(n) > 1e-9) normals.set(unit(n), t * 3);
  }
  const vertStart = new Uint32Array(vertCount + 1);
  for (const v of Array.from(tris)) vertStart[v + 1]!++;
  for (let v = 0; v < vertCount; v++) vertStart[v + 1]! += vertStart[v]!;
  const at = vertStart.slice();
  const vertTris = new Uint32Array(tris.length);
  for (let i = 0; i < tris.length; i++) vertTris[at[tris[i]!]!++] = Math.floor(i / 3);

  const nd = (t: number, u: number) =>
    normals[t * 3]! * normals[u * 3]! +
    normals[t * 3 + 1]! * normals[u * 3 + 1]! +
    normals[t * 3 + 2]! * normals[u * 3 + 2]!;
  const flatTri = (t: number) => !normals[t * 3] && !normals[t * 3 + 1] && !normals[t * 3 + 2];

  // Aristas de la malla: cada una la comparten dos triángulos en sentidos opuestos.
  const open = new Map<number, number>();
  const sharp: EdgeSeg[] = [];
  const smooth: { t: number; u: number; angle: number }[] = [];
  const planes = new Groups(triCount);
  for (let t = 0; t < triCount; t++)
    for (let k = 0; k < 3; k++) {
      const a = tris[t * 3 + k]!;
      const b = tris[t * 3 + ((k + 1) % 3)]!;
      const u = open.get(b * vertCount + a);
      if (u === undefined) {
        open.set(a * vertCount + b, t);
        continue;
      }
      open.delete(b * vertCount + a);
      const d = flatTri(t) || flatTri(u) ? 1 : nd(t, u);
      if (d < SHARP_COS) sharp.push({ a, b, t1: t, t2: u });
      else if (d > FLAT_COS) planes.join(t, u);
      else smooth.push({ t, u, angle: Math.acos(Math.min(1, d)) });
    }

  // Caras curvas: se unen las facetas vecinas suaves, pero no un plano con el redondeo tangente a él
  // (entre plano y faceta el ángulo es la mitad que entre facetas).
  const widest = new Map<number, number>();
  for (const s of smooth)
    for (const g of [planes.find(s.t), planes.find(s.u)])
      widest.set(g, Math.max(widest.get(g) ?? 0, s.angle));
  const faces = new Groups(triCount);
  for (let t = 0; t < triCount; t++) faces.join(t, planes.find(t));
  const curved = new Set<number>();
  for (const s of smooth) {
    const g = planes.find(s.t);
    const h = planes.find(s.u);
    const wg = widest.get(g) ?? 0;
    const wh = widest.get(h) ?? 0;
    const tangent =
      (s.angle < 0.62 * wh && wg < 1.2 * s.angle) || (s.angle < 0.62 * wg && wh < 1.2 * s.angle);
    if (tangent || (owner && owner[s.t] !== owner[s.u])) continue;
    curved.add(g);
    curved.add(h);
    faces.join(s.t, s.u);
  }
  // Normal común de cada plano: la de un triángulo muy fino sale imprecisa.
  const sums = new Map<number, Vec3>();
  for (let t = 0; t < triCount; t++) {
    const a = point(tris[t * 3]!);
    const n = cross(sub(point(tris[t * 3 + 1]!), a), sub(point(tris[t * 3 + 2]!), a));
    const g = planes.find(t);
    sums.set(g, addScaled(sums.get(g) ?? [0, 0, 0], n, 1));
  }
  for (let t = 0; t < triCount; t++) normals.set(unit(sums.get(planes.find(t))!), t * 3);

  const ids = new Map<number, number>();
  const face = new Uint32Array(triCount);
  for (let t = 0; t < triCount; t++) {
    const r = faces.find(t);
    let id = ids.get(r);
    if (id === undefined) {
      id = ids.size;
      ids.set(r, id);
    }
    face[t] = id;
  }
  const planar = new Uint8Array(ids.size).fill(1);
  for (const g of curved) planar[ids.get(faces.find(g))!] = 0;

  const topo = { verts, tris, normals, face, planar, vertStart, vertTris };
  return { ...topo, chains: buildChains(topo, sharp) };
}

/** Dirección, dentro del triángulo izquierdo o derecho, que se aleja de la arista. */
const inward = (n: Vec3, along: Vec3, side: 1 | 2): Vec3 =>
  unit(side === 1 ? cross(n, along) : cross(along, n));

function buildChains(t: Omit<Topology, 'chains'>, sharp: readonly EdgeSeg[]): EdgeChain[] {
  const along = (s: EdgeSeg) => unit(sub(vertexAt(t, s.b), vertexAt(t, s.a)));
  const convex = sharp.map((s) => dot(inward(normalAt(t, s.t1), along(s), 1), normalAt(t, s.t2)) < 0);
  const touching = new Map<number, number[]>();
  sharp.forEach((s, i) => {
    for (const v of [s.a, s.b]) {
      const list = touching.get(v);
      if (list) list.push(i);
      else touching.set(v, [i]);
    }
  });
  const used = new Uint8Array(sharp.length);
  const flip = (s: EdgeSeg): EdgeSeg => ({ a: s.b, b: s.a, t1: s.t2, t2: s.t1 });

  /** Sigue la cadena desde el final de `from` mientras sea única, tangente y de la misma convexidad. */
  const walk = (from: EdgeSeg, start: number): EdgeSeg[] => {
    const out: EdgeSeg[] = [];
    let cur = from;
    for (;;) {
      const next = touching.get(cur.b)!;
      if (next.length !== 2) return out;
      const i = next.find((k) => !used[k]);
      if (i === undefined || convex[i] !== convex[start]) return out;
      const s = sharp[i]!.a === cur.b ? sharp[i]! : flip(sharp[i]!);
      if (dot(along(cur), along(s)) < TURN_COS) return out;
      used[i] = 1;
      out.push(s);
      cur = s;
    }
  };

  const chains: EdgeChain[] = [];
  sharp.forEach((s, i) => {
    if (used[i]) return;
    used[i] = 1;
    const ahead = walk(s, i);
    const back = walk(flip(s), i).map(flip).reverse();
    const segs = [...back, s, ...ahead];
    const first = segs[0]!;
    const last = segs.at(-1)!;
    const closed =
      segs.length > 2 &&
      first.a === last.b &&
      touching.get(first.a)!.length === 2 &&
      dot(along(last), along(first)) >= TURN_COS;
    chains.push({ segs, closed, convex: convex[i]! });
  });
  return chains;
}

/* ── Referencias ─────────────────────────────────────────────────────────────────────────── */

const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const tidy = (v: Vec3): Vec3 => [
  Math.round(v[0] * 1e4) / 1e4 + 0,
  Math.round(v[1] * 1e4) / 1e4 + 0,
  Math.round(v[2] * 1e4) / 1e4 + 0,
];

/** Referencia de una arista: el punto medio de su recorrido y las caras a cada lado. */
export function edgeRef(
  t: Topology,
  chain: EdgeChain,
  ownerId: (tri: number) => string | undefined,
): EdgeRef {
  const lens = chain.segs.map((s) => length(sub(vertexAt(t, s.b), vertexAt(t, s.a))));
  let left = lens.reduce((a, b) => a + b, 0) / 2;
  let i = 0;
  while (i < lens.length - 1 && left > lens[i]!) left -= lens[i++]!;
  const s = chain.segs[i]!;
  const f1 = ownerId(s.t1);
  const f2 = ownerId(s.t2);
  return {
    p: tidy(mid(vertexAt(t, s.a), vertexAt(t, s.b))),
    n1: tidy(normalAt(t, s.t1)),
    n2: tidy(normalAt(t, s.t2)),
    ...(f1 ? { f1 } : {}),
    ...(f2 ? { f2 } : {}),
  };
}

function segmentDistance(p: Vec3, a: Vec3, b: Vec3): number {
  const d = sub(b, a);
  const l2 = dot(d, d);
  const k = l2 > 0 ? Math.min(1, Math.max(0, dot(sub(p, a), d) / l2)) : 0;
  return length(sub(p, addScaled(a, d, k)));
}

/** Distancia de un punto a un triángulo. */
export function triangleDistance(t: Topology, tri: number, p: Vec3): number {
  const a = vertexAt(t, t.tris[tri * 3]!);
  const b = vertexAt(t, t.tris[tri * 3 + 1]!);
  const c = vertexAt(t, t.tris[tri * 3 + 2]!);
  const n = normalAt(t, tri);
  const h = dot(sub(p, a), n);
  const q = addScaled(p, n, -h);
  const inside = (u: Vec3, v: Vec3) => dot(cross(sub(v, u), sub(q, u)), n) >= 0;
  if (length(n) > 0 && inside(a, b) && inside(b, c) && inside(c, a)) return Math.abs(h);
  return Math.min(segmentDistance(p, a, b), segmentDistance(p, b, c), segmentDistance(p, c, a));
}

/** Penalización por no venir de la misma operación: manda sobre la distancia. */
const OTHER_OWNER = 1e4;
/** Dos normales «iguales»: con otra calidad de malla una faceta curva puede girar unos grados. */
const SAME_NORMAL = 0.95;

export function findEdge(
  t: Topology,
  ref: EdgeRef,
  ownerId: (tri: number) => string | undefined,
): EdgeChain | null {
  let best: EdgeChain | null = null;
  let score = Infinity;
  for (const chain of t.chains)
    for (const s of chain.segs) {
      const a = normalAt(t, s.t1);
      const b = normalAt(t, s.t2);
      const straight = dot(a, ref.n1) > SAME_NORMAL && dot(b, ref.n2) > SAME_NORMAL;
      const swapped = dot(a, ref.n2) > SAME_NORMAL && dot(b, ref.n1) > SAME_NORMAL;
      if (!straight && !swapped) continue;
      const [o1, o2] = straight ? [ownerId(s.t1), ownerId(s.t2)] : [ownerId(s.t2), ownerId(s.t1)];
      const other = (ref.f1 && o1 !== ref.f1 ? 1 : 0) + (ref.f2 && o2 !== ref.f2 ? 1 : 0);
      const d = segmentDistance(ref.p, vertexAt(t, s.a), vertexAt(t, s.b)) + other * OTHER_OWNER;
      if (d < score) {
        score = d;
        best = chain;
      }
    }
  return best;
}

/** Cara (índice) que corresponde a una referencia; −1 si ya no existe. */
export function findFace(t: Topology, ref: FaceRef, ownerId: (tri: number) => string | undefined): number {
  let best = -1;
  let score = Infinity;
  for (let i = 0; i < t.face.length; i++) {
    if (dot(normalAt(t, i), ref.n) < SAME_NORMAL) continue;
    const d = triangleDistance(t, i, ref.p) + (ref.f && ownerId(i) !== ref.f ? OTHER_OWNER : 0);
    if (d < score) {
      score = d;
      best = t.face[i]!;
    }
  }
  return best;
}

/* ── Datos para la vista ─────────────────────────────────────────────────────────────────── */

/** Lo que la vista necesita para elegir caras y aristas. */
export interface PickData {
  readonly triFace: Uint32Array;
  readonly planar: Uint8Array;
  /** Segmentos de arista (6 valores cada uno), su cadena y las dos caras vecinas. */
  readonly segments: Float32Array;
  readonly segChain: Uint32Array;
  readonly segFaces: Uint32Array;
  readonly edges: readonly EdgeRef[];
  readonly closed: Uint8Array;
}

export const EMPTY_PICK: PickData = {
  triFace: new Uint32Array(0),
  planar: new Uint8Array(0),
  segments: new Float32Array(0),
  segChain: new Uint32Array(0),
  segFaces: new Uint32Array(0),
  edges: [],
  closed: new Uint8Array(0),
};

export function pickData(t: Topology, ownerId: (tri: number) => string | undefined): PickData {
  const total = t.chains.reduce((n, c) => n + c.segs.length, 0);
  const segments = new Float32Array(total * 6);
  const segChain = new Uint32Array(total);
  const segFaces = new Uint32Array(total * 2);
  let i = 0;
  t.chains.forEach((c, k) => {
    for (const s of c.segs) {
      segments.set([...vertexAt(t, s.a), ...vertexAt(t, s.b)], i * 6);
      segChain[i] = k;
      segFaces[i * 2] = t.face[s.t1]!;
      segFaces[i * 2 + 1] = t.face[s.t2]!;
      i++;
    }
  });
  return {
    triFace: t.face,
    planar: t.planar,
    segments,
    segChain,
    segFaces,
    edges: t.chains.map((c) => edgeRef(t, c, ownerId)),
    closed: Uint8Array.from(t.chains, (c) => (c.closed ? 1 : 0)),
  };
}
