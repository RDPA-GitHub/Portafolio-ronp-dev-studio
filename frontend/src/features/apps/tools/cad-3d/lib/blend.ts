import type { Vec3 } from './model';
import {
  addScaled,
  cross,
  dot,
  length,
  normalAt,
  sub,
  triangleDistance,
  unit,
  vertexAt,
  type EdgeChain,
  type Topology,
} from './topology';

/*
 * Cuerpos auxiliares de las operaciones sobre aristas y caras (geometría pura, sin WASM):
 *   - redondeo y chaflán: una sección que recorre la arista; se resta en las salientes y se suma en las
 *     entrantes;
 *   - mover cara y vaciado: cada vértice se lleva a donde se cortan los planos de sus caras ya desplazados,
 *     así las paredes vecinas conservan su inclinación.
 */

export class BlendError extends Error {}

export interface RawMesh {
  readonly verts: Float64Array;
  readonly tris: Uint32Array;
}

export interface BlendSpec {
  readonly kind: 'fillet' | 'chamfer';
  /** Radio o distancia (mm). */
  readonly size: number;
  /** Ángulo máximo por tramo del arco (grados). */
  readonly step: number;
}

interface Frame {
  readonly p: Vec3;
  readonly along: Vec3;
  readonly n1: Vec3;
  readonly n2: Vec3;
}

/** Invierte los triángulos si el volumen con signo sale negativo. */
function outward(verts: Float64Array, tris: Uint32Array): RawMesh {
  const at = (v: number): Vec3 => [verts[v * 3]!, verts[v * 3 + 1]!, verts[v * 3 + 2]!];
  let vol = 0;
  for (let i = 0; i < tris.length; i += 3)
    vol += dot(at(tris[i]!), cross(at(tris[i + 1]!), at(tris[i + 2]!)));
  if (vol < 0)
    for (let i = 0; i < tris.length; i += 3) [tris[i + 1], tris[i + 2]] = [tris[i + 2]!, tris[i + 1]!];
  return { verts, tris };
}

function frames(t: Topology, chain: EdgeChain): Frame[] {
  const { segs, closed } = chain;
  const n = closed ? segs.length : segs.length + 1;
  const dir = segs.map((s) => unit(sub(vertexAt(t, s.b), vertexAt(t, s.a))));
  return Array.from({ length: n }, (_, i) => {
    const prev = i > 0 ? i - 1 : closed ? segs.length - 1 : 0;
    const next = i < segs.length ? i : segs.length - 1;
    const along = unit(addScaled(dir[prev]!, dir[next]!, 1));
    const side = (key: 't1' | 't2'): Vec3 => {
      const sum = addScaled(normalAt(t, segs[prev]![key]), normalAt(t, segs[next]![key]), 1);
      return unit(addScaled(sum, along, -dot(sum, along)));
    };
    const s = i < segs.length ? segs[i]!.a : segs.at(-1)!.b;
    return { p: vertexAt(t, s), along, n1: side('t1'), n2: side('t2') };
  });
}

/** Distancia, sobre cada cara, desde la arista hasta donde empieza el redondeo o el chaflán. */
function setback(f: Frame, spec: BlendSpec): { s: number; d1: Vec3; d2: Vec3 } {
  const d1 = unit(cross(f.n1, f.along));
  const d2 = unit(cross(f.along, f.n2));
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2))));
  return { s: spec.kind === 'chamfer' ? spec.size : spec.size / Math.tan(angle / 2), d1, d2 };
}

/** Holgura con que el cuerpo auxiliar sobresale de la pieza, para que el corte sea limpio. */
const slack = (s: number) => 0.01 + s * 0.02;

function section(f: Frame, spec: BlendSpec, convex: boolean, steps: number): Vec3[] {
  const { s, d1, d2 } = setback(f, spec);
  const sign = convex ? 1 : -1;
  const e = slack(s) * sign;
  const a = addScaled(f.p, d1, s);
  const b = addScaled(f.p, d2, s);
  const pts: Vec3[] = [addScaled(addScaled(f.p, f.n1, e), f.n2, e), addScaled(a, f.n1, e), a];
  if (spec.kind === 'fillet') {
    const r = spec.size * sign;
    const c = addScaled(a, f.n1, -r);
    const turn = Math.acos(Math.max(-1, Math.min(1, dot(f.n1, f.n2))));
    for (let i = 1; i < steps; i++) {
      const k = i / steps;
      const w1 = Math.sin((1 - k) * turn) / Math.sin(turn);
      const w2 = Math.sin(k * turn) / Math.sin(turn);
      pts.push(addScaled(addScaled(c, f.n1, r * w1), f.n2, r * w2));
    }
  }
  pts.push(b, addScaled(b, f.n2, e));
  return pts;
}

/** Cara en que termina una arista abierta: la que corta más de frente a la dirección de la arista. */
function endNormal(t: Topology, v: number, along: Vec3): Vec3 {
  let best: Vec3 = along;
  let most = 0.3;
  for (let i = t.vertStart[v]!; i < t.vertStart[v + 1]!; i++) {
    const n = normalAt(t, t.vertTris[i]!);
    const k = Math.abs(dot(n, along));
    if (k > most) {
      most = k;
      best = n;
    }
  }
  return best;
}

/** La medida cabe si la línea donde termina el redondeo todavía está sobre la cara. */
function fits(t: Topology, chain: EdgeChain, sections: readonly (readonly Vec3[])[], tol: number): boolean {
  const { segs } = chain;
  const every = Math.max(1, Math.floor(segs.length / 6));
  const along = segs.length === 1 ? [0.1, 0.3, 0.5, 0.7, 0.9] : [0.5];
  for (const [key, at] of [
    ['t1', 2],
    ['t2', -2],
  ] as const) {
    let ok = false;
    // Superficies vecinas de la arista: la propia cara y las que le siguen de forma suave.
    const faces = new Set(segs.map((s) => t.face[s[key]]!));
    const near: number[] = [];
    for (let i = 0; i < t.face.length; i++) if (faces.has(t.face[i]!)) near.push(i);
    for (let i = 0; i < segs.length && !ok; i += every) {
      const s0 = sections[i]!;
      const s1 = sections[(i + 1) % sections.length]!;
      const p = s0.at(at)!;
      const q = s1.at(at)!;
      ok = along.some((k) => {
        const x = addScaled(p, sub(q, p), k);
        return near.some((tri) => triangleDistance(t, tri, x) < tol);
      });
    }
    if (!ok) return false;
  }
  return true;
}

/** Cuerpo que se resta (arista saliente) o se suma (entrante) para redondear o achaflanar una arista. */
export function blendMesh(t: Topology, chain: EdgeChain, spec: BlendSpec): RawMesh {
  const fs = frames(t, chain);
  const turn = Math.max(...fs.map((f) => Math.acos(Math.max(-1, Math.min(1, dot(f.n1, f.n2))))));
  const steps = Math.max(3, Math.ceil((turn * 180) / Math.PI / spec.step));
  const rows = fs.map((f) => section(f, spec, chain.convex, steps));

  if (!chain.closed) {
    for (const [i, v, out] of [
      [0, chain.segs[0]!.a, -1],
      [rows.length - 1, chain.segs.at(-1)!.b, 1],
    ] as const) {
      const f = fs[i]!;
      const m = endNormal(t, v, f.along);
      const k = dot(m, f.along);
      // Hacia fuera de la pieza el corte sobresale; contra una pared, lo que sobresale es el relleno.
      const free = k * out > 0;
      const past = free === chain.convex ? slack(spec.size) * out : 0;
      rows[i] = rows[i]!.map((x) => addScaled(x, f.along, dot(sub(f.p, x), m) / k + past));
    }
  }

  const m = rows[0]!.length;
  const count = rows.length;
  const spans = chain.closed ? count : count - 1;
  for (let i = 0; i < spans; i++) {
    const a = rows[i]!;
    const b = rows[(i + 1) % count]!;
    const s = chain.segs[i]!;
    const dir = unit(sub(vertexAt(t, s.b), vertexAt(t, s.a)));
    // Si alguna línea retrocede, la medida es mayor que el radio de la arista o que su largo.
    if (a.some((p, j) => dot(sub(b[j]!, p), dir) <= 1e-9)) throw new BlendError('size');
  }
  if (!fits(t, chain, rows, 1e-3 + spec.size * 0.01)) throw new BlendError('size');

  const verts = new Float64Array(count * m * 3);
  rows.forEach((row, i) => {
    row.forEach((p, j) => {
      verts.set(p, (i * m + j) * 3);
    });
  });
  const tris: number[] = [];
  for (let i = 0; i < spans; i++) {
    const i0 = i * m;
    const i1 = ((i + 1) % count) * m;
    for (let j = 0; j < m; j++) {
      const k = (j + 1) % m;
      tris.push(i0 + j, i0 + k, i1 + k, i0 + j, i1 + k, i1 + j);
    }
  }
  if (!chain.closed) {
    const last = (count - 1) * m;
    for (let j = 1; j < m - 1; j++) {
      tris.push(0, j + 1, j);
      tris.push(last, last + j, last + j + 1);
    }
  }
  return outward(verts, Uint32Array.from(tris));
}

/** Esquina donde se juntan tres aristas redondeadas: envolvente de la zona y centro de la esfera. */
export interface BallCorner {
  readonly hull: readonly Vec3[];
  readonly center: Vec3;
  readonly convex: boolean;
}

export function ballCorners(t: Topology, chains: readonly EdgeChain[], radius: number): BallCorner[] {
  const ends = new Map<number, { chain: EdgeChain; along: Vec3 }[]>();
  for (const chain of chains) {
    if (chain.closed) continue;
    const first = chain.segs[0]!;
    const last = chain.segs.at(-1)!;
    for (const [v, from, to] of [
      [first.a, first.a, first.b],
      [last.b, last.b, last.a],
    ] as const) {
      const list = ends.get(v) ?? [];
      list.push({ chain, along: unit(sub(vertexAt(t, to), vertexAt(t, from))) });
      ends.set(v, list);
    }
  }
  const out: BallCorner[] = [];
  for (const [v, list] of ends) {
    const convex = list[0]!.chain.convex;
    if (list.length !== 3 || list.some((x) => x.chain.convex !== convex)) continue;
    const ns: Vec3[] = [];
    for (let i = t.vertStart[v]!; i < t.vertStart[v + 1]!; i++) {
      const n = normalAt(t, t.vertTris[i]!);
      if (length(n) > 0 && !ns.some((x) => dot(x, n) > 0.999)) ns.push(n);
    }
    if (ns.length !== 3) continue;
    const [a, b, c] = ns as [Vec3, Vec3, Vec3];
    const det = dot(a, cross(b, c));
    if (Math.abs(det) < 0.05) continue;
    const sign = convex ? 1 : -1;
    const p = vertexAt(t, v);
    const sum = addScaled(addScaled(cross(b, c), cross(c, a), 1), cross(a, b), 1);
    const center = addScaled(p, sum, (-radius * sign) / det);
    const e = slack(radius) * sign;
    const hull: Vec3[] = [center, addScaled(addScaled(addScaled(p, a, e), b, e), c, e)];
    for (const n of ns) hull.push(addScaled(center, n, radius * sign + e));
    for (const { along } of list) {
      const foot = addScaled(p, along, dot(sub(center, p), along));
      const near = ns.filter((n) => Math.abs(dot(n, along)) < 1e-3);
      hull.push(near.reduce<Vec3>((q, n) => addScaled(q, n, e), foot));
    }
    out.push({ hull, center, convex });
  }
  return out;
}

/* ── Desplazar caras ─────────────────────────────────────────────────────────────────────── */

/** Desplazamiento mínimo que cumple nᵢ·x = dᵢ para todos los planos (mínimos cuadrados). */
function meetPlanes(planes: readonly { n: Vec3; d: number }[]): Vec3 {
  const m = [1e-9, 0, 0, 0, 1e-9, 0, 0, 0, 1e-9];
  const r: Vec3 = [0, 0, 0];
  for (const { n, d } of planes)
    for (let i = 0; i < 3; i++) {
      r[i]! += n[i]! * d;
      for (let j = 0; j < 3; j++) m[i * 3 + j]! += n[i]! * n[j]!;
    }
  const c0: Vec3 = [m[0]!, m[3]!, m[6]!];
  const c1: Vec3 = [m[1]!, m[4]!, m[7]!];
  const c2: Vec3 = [m[2]!, m[5]!, m[8]!];
  const det = dot(c0, cross(c1, c2));
  return [dot(r, cross(c1, c2)) / det, dot(c0, cross(r, c2)) / det, dot(c0, cross(c1, r)) / det];
}

/** Malla con cada cara desplazada `shift(triángulo)` mm a lo largo de su normal. */
export function offsetFaces(t: Topology, shift: (tri: number) => number): Float64Array {
  const count = t.verts.length / 3;
  const out = new Float64Array(t.verts.length);
  for (let v = 0; v < count; v++) {
    const planes: { n: Vec3; d: number }[] = [];
    for (let i = t.vertStart[v]!; i < t.vertStart[v + 1]!; i++) {
      const tri = t.vertTris[i]!;
      const n = normalAt(t, tri);
      if (!length(n)) continue;
      const d = shift(tri);
      if (!planes.some((p) => p.d === d && dot(p.n, n) > 0.999999)) planes.push({ n, d });
    }
    const move = planes.some((p) => p.d !== 0) ? meetPlanes(planes) : ([0, 0, 0] as Vec3);
    const most = Math.max(0, ...planes.map((p) => Math.abs(p.d)));
    // Planos casi tangentes que se separan: no hay un vértice común razonable.
    if (planes.some((p) => Math.abs(dot(p.n, move) - p.d) > most * 0.05 + 1e-6)) throw new BlendError('size');
    out.set(addScaled(vertexAt(t, v), move, 1), v * 3);
  }
  const at = (v: number): Vec3 => [out[v * 3]!, out[v * 3 + 1]!, out[v * 3 + 2]!];
  // La medida se come la pieza si una cara se da vuelta o una arista cambia de sentido. En una cara plana
  // cuenta el área total: al crecer un agujero, algún triángulo de su interior puede plegarse sin problema.
  const area = new Map<number, number>();
  for (let tri = 0; tri < t.face.length; tri++) {
    const n = normalAt(t, tri);
    if (!length(n)) continue;
    const a = at(t.tris[tri * 3]!);
    const d = dot(cross(sub(at(t.tris[tri * 3 + 1]!), a), sub(at(t.tris[tri * 3 + 2]!), a)), n);
    const face = t.face[tri]!;
    if (t.planar[face]) area.set(face, (area.get(face) ?? 0) + d);
    else if (d < -1e-6) throw new BlendError('size');
  }
  if ([...area.values()].some((d) => d <= 1e-9)) throw new BlendError('size');
  for (const { segs } of t.chains)
    for (const { a, b } of segs)
      if (dot(sub(at(b), at(a)), sub(vertexAt(t, b), vertexAt(t, a))) <= 0) throw new BlendError('size');
  return out;
}

/** Prisma recto sobre una cara plana, entre `from` y `to` mm a lo largo de la normal. */
export function facePrism(t: Topology, face: number, from: number, to: number): RawMesh {
  const ids = new Map<number, number>();
  const base: Vec3[] = [];
  const edges = new Map<string, [number, number]>();
  const caps: [number, number, number][] = [];
  let n: Vec3 = [0, 0, 0];
  for (let i = 0; i < t.face.length; i++) {
    if (t.face[i] !== face) continue;
    if (length(normalAt(t, i))) n = normalAt(t, i);
    const vs = [0, 1, 2].map((k) => {
      const v = t.tris[i * 3 + k]!;
      let id = ids.get(v);
      if (id === undefined) {
        id = base.length;
        ids.set(v, id);
        base.push(vertexAt(t, v));
      }
      return id;
    }) as [number, number, number];
    caps.push(vs);
    for (let k = 0; k < 3; k++) {
      const a = vs[k]!;
      const b = vs[(k + 1) % 3]!;
      if (!edges.delete(`${String(b)},${String(a)}`)) edges.set(`${String(a)},${String(b)}`, [a, b]);
    }
  }
  const k = base.length;
  const verts = new Float64Array(k * 6);
  base.forEach((p, i) => {
    verts.set(addScaled(p, n, from), i * 3);
    verts.set(addScaled(p, n, to), (k + i) * 3);
  });
  const tris: number[] = [];
  for (const [a, b, c] of caps) tris.push(a, c, b, k + a, k + b, k + c);
  for (const [a, b] of edges.values()) tris.push(a, b, k + b, a, k + b, k + a);
  return outward(verts, Uint32Array.from(tris));
}
