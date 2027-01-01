import type { SketchShape, Vec2, Vec3 } from './model';
import { sketchNormal, worldToSketch, type Placement } from './planes';
import { localContour, signedArea } from './sketch';
import type { PickData } from './topology';

/*
 * Geometría de la pieza proyectada sobre el plano del croquis: sirve de guía para dibujar (extremos,
 * puntos medios, centros, tangencias) y se puede convertir en figuras con «Proyectar geometría».
 */

export type SnapKind = 'end' | 'mid' | 'center' | 'tangent';
export interface SnapPoint {
  readonly p: Vec2;
  readonly kind: SnapKind;
}
export interface GuideCircle {
  readonly c: Vec2;
  readonly r: number;
}
export interface Guides {
  readonly points: readonly SnapPoint[];
  readonly lines: readonly (readonly [Vec2, Vec2])[];
  readonly circles: readonly GuideCircle[];
  /** Contornos cerrados que están justo sobre el plano (el borde de la cara del croquis). */
  readonly loops: readonly (readonly Vec2[])[];
}

const MAX_GUIDES = 400;
const dist = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mid = (a: Vec2, b: Vec2): Vec2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const tidy = (p: Vec2): Vec2 => [Math.round(p[0] * 1e3) / 1e3 + 0, Math.round(p[1] * 1e3) / 1e3 + 0];
const keyOf = (p: Vec2) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`;

/** Círculo que pasa por un contorno cerrado, si lo es. */
function circleOf(pts: readonly Vec2[]): GuideCircle | null {
  if (pts.length < 8) return null;
  const c: Vec2 = [
    pts.reduce((s, p) => s + p[0], 0) / pts.length,
    pts.reduce((s, p) => s + p[1], 0) / pts.length,
  ];
  const r = pts.reduce((s, p) => s + dist(p, c), 0) / pts.length;
  return r > 0.05 && pts.every((p) => Math.abs(dist(p, c) - r) < r * 0.01)
    ? { c: tidy(c), r: Math.round(r * 1e3) / 1e3 }
    : null;
}

export function buildGuides(pick: PickData, placement: Placement): Guides {
  const points = new Map<string, SnapPoint>();
  const lines = new Map<string, readonly [Vec2, Vec2]>();
  const circles = new Map<string, GuideCircle>();
  const point = (p: Vec2, kind: SnapKind) => {
    const k = keyOf(p);
    if (!points.has(k) || kind === 'center') points.set(k, { p: tidy(p), kind });
  };
  const world = (i: number): Vec3 => [pick.segments[i]!, pick.segments[i + 1]!, pick.segments[i + 2]!];
  const chains = new Map<number, [Vec2, Vec2][]>();
  const flat: [Vec2, Vec2][] = [];
  const n = sketchNormal(placement);
  const o = placement.position;
  const onPlane = (a: Vec3) =>
    Math.abs((a[0] - o[0]) * n[0] + (a[1] - o[1]) * n[1] + (a[2] - o[2]) * n[2]) < 0.01;
  for (let i = 0; i < pick.segChain.length; i++) {
    const wa = world(i * 6);
    const wb = world(i * 6 + 3);
    const a = worldToSketch(wa, placement);
    const b = worldToSketch(wb, placement);
    const list = chains.get(pick.segChain[i]!) ?? [];
    list.push([a, b]);
    chains.set(pick.segChain[i]!, list);
    if (onPlane(wa) && onPlane(wb) && dist(a, b) > 1e-4) flat.push([a, b]);
  }
  for (const [id, segs] of chains) {
    if (lines.size + circles.size >= MAX_GUIDES) break;
    const first = segs[0]![0];
    const last = segs.at(-1)![1];
    if (pick.closed[id]) {
      const circle = circleOf(segs.map((s) => s[0]));
      if (circle) {
        circles.set(`${keyOf(circle.c)}:${circle.r.toFixed(2)}`, circle);
        point(circle.c, 'center');
        continue;
      }
    }
    // Cada tramo recto de la arista.
    let start = first;
    let end = first;
    const push = () => {
      if (dist(start, end) < 0.02) return;
      const key = [keyOf(start), keyOf(end)].sort().join('|');
      lines.set(key, [tidy(start), tidy(end)]);
    };
    for (const [a, b] of segs) {
      const cross = (end[0] - start[0]) * (b[1] - a[1]) - (end[1] - start[1]) * (b[0] - a[0]);
      if (dist(start, end) > 0.02 && Math.abs(cross) > 1e-4 * dist(start, end) * dist(a, b)) {
        push();
        start = a;
      }
      end = b;
    }
    push();
    point(first, 'end');
    point(last, 'end');
    if (segs.length === 1 && dist(first, last) > 0.02) point(mid(first, last), 'mid');
  }
  return {
    points: [...points.values()],
    lines: [...lines.values()],
    circles: [...circles.values()],
    loops: closedLoops(flat),
  };
}

/** Encadena segmentos por sus extremos; devuelve solo los contornos cerrados, sin puntos alineados. */
function closedLoops(segs: readonly [Vec2, Vec2][]): Vec2[][] {
  const at = new Map<string, number[]>();
  segs.forEach(([a, b], i) => {
    for (const p of [a, b]) at.set(keyOf(p), [...(at.get(keyOf(p)) ?? []), i]);
  });
  const used = new Set<number>();
  const out: Vec2[][] = [];
  segs.forEach(([a, b], i) => {
    if (used.has(i)) return;
    used.add(i);
    const loop: Vec2[] = [a];
    let end = b;
    while (keyOf(end) !== keyOf(a)) {
      const next = at.get(keyOf(end))?.find((k) => !used.has(k));
      if (next === undefined) return;
      used.add(next);
      loop.push(end);
      const [p, q] = segs[next]!;
      end = keyOf(p) === keyOf(end) ? q : p;
    }
    const clean = loop.filter((p, k) => {
      const u = loop[(k + loop.length - 1) % loop.length]!;
      const v = loop[(k + 1) % loop.length]!;
      return Math.abs(signedArea([u, p, v])) > 1e-5 * dist(u, v);
    });
    if (clean.length >= 3) out.push(clean.map(tidy));
  });
  return out;
}

/** Puntos notables de una figura del croquis: centro, vértices, puntos medios y cuadrantes. */
export function shapeSnapPoints(shape: SketchShape): SnapPoint[] {
  const a = (shape.rotation * Math.PI) / 180;
  const at = ([x, y]: Vec2): Vec2 => [
    shape.x + x * Math.cos(a) - y * Math.sin(a),
    shape.y + x * Math.sin(a) + y * Math.cos(a),
  ];
  const out: SnapPoint[] = shape.type === 'poly' ? [] : [{ p: at([0, 0]), kind: 'center' }];
  if (shape.type === 'circle') {
    for (const q of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ] as const)
      out.push({ p: at([q[0] * shape.r, q[1] * shape.r]), kind: 'end' });
    return out;
  }
  if (shape.type === 'slot') {
    out.push({ p: at([-shape.w / 2, 0]), kind: 'center' }, { p: at([shape.w / 2, 0]), kind: 'center' });
    return out;
  }
  const pts = localContour({ ...shape, r: shape.type === 'rect' ? 0 : shape.r });
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length]!;
    out.push({ p: at(p), kind: 'end' }, { p: at(mid(p, q)), kind: 'mid' });
  });
  return out;
}

/** Puntos donde una línea desde `from` toca al círculo sin cortarlo. */
export function tangentPoints(from: Vec2, { c, r }: GuideCircle): Vec2[] {
  const d = dist(from, c);
  if (d <= r * 1.0001) return [];
  const base = Math.atan2(from[1] - c[1], from[0] - c[0]);
  const open = Math.acos(r / d);
  return [base + open, base - open].map((a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]);
}

/** Punto notable más cercano a `p` dentro del radio (mm); el centro y el extremo ganan los empates. */
export function nearestSnap(p: Vec2, radius: number, points: readonly SnapPoint[]): SnapPoint | null {
  let best: SnapPoint | null = null;
  let score = radius;
  for (const s of points) {
    const d = dist(s.p, p) * (s.kind === 'mid' ? 1.3 : 1);
    if (d < score) {
      score = d;
      best = s;
    }
  }
  return best;
}

export function lineDistance(p: Vec2, a: Vec2, b: Vec2): number {
  const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
  const k = Math.min(1, Math.max(0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2));
  return dist(p, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
}

/** Lo que «Proyectar geometría» copia al hacer clic cerca de una guía. */
export type Projected =
  | { readonly type: 'circle'; readonly circle: GuideCircle }
  | { readonly type: 'poly'; readonly points: readonly Vec2[] };

export function projectAt(g: Guides, p: Vec2, radius: number): Projected | null {
  let best: Projected | null = null;
  let score = radius;
  const offer = (d: number, item: Projected) => {
    if (d < score) {
      score = d;
      best = item;
    }
  };
  for (const circle of g.circles) offer(Math.abs(dist(p, circle.c) - circle.r), { type: 'circle', circle });
  // El contorno completo de la cara vale más que uno solo de sus lados.
  for (const loop of g.loops)
    loop.forEach((a, i) => {
      offer(lineDistance(p, a, loop[(i + 1) % loop.length]!) * 0.5, { type: 'poly', points: loop });
    });
  for (const [a, b] of g.lines) offer(lineDistance(p, a, b), { type: 'poly', points: [a, b] });
  return best;
}
