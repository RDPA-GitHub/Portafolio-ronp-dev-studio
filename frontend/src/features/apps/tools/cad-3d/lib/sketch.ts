import type { Params, Profile, SketchDim, SketchShape, Vec2 } from './model';
import { newId, num } from './model';

/*
 * Geometría 2D sin dependencias: contornos de las figuras del croquis y del engranaje.
 * Todos los contornos salen en sentido antihorario (CCW), como los espera Manifold.
 */

export type Contour = Vec2[];

/** Calidad de las curvas: cuerda máxima (mm) y tope de segmentos por vuelta (según el ángulo mínimo). */
export interface CurveQuality {
  readonly edge: number;
  readonly maxSeg: number;
}

export const DEFAULT_CURVE: CurveQuality = { edge: 0.8, maxSeg: 48 };

/** Segmentos para un arco completo de radio r según la tolerancia de calidad (mm de cuerda). */
export function segmentsFor(r: number, edge: number, minSeg = 24, maxSeg = 160): number {
  if (!(r > 0)) return minSeg;
  const n = Math.ceil((2 * Math.PI * r) / Math.max(edge, 0.05));
  return Math.min(maxSeg, Math.max(minSeg, Math.ceil(n / 4) * 4));
}

export function signedArea(c: readonly Vec2[]): number {
  let a = 0;
  for (let i = 0; i < c.length; i++) {
    const p = c[i]!;
    const q = c[(i + 1) % c.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export function ensureCcw(c: Contour): Contour {
  return signedArea(c) < 0 ? [...c].reverse() : c;
}

function transform(points: readonly Vec2[], x: number, y: number, deg: number): Contour {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return points.map(([px, py]) => [x + px * cos - py * sin, y + px * sin + py * cos]);
}

function arc(cx: number, cy: number, r: number, from: number, to: number, n: number): Contour {
  const out: Contour = [];
  for (let i = 0; i <= n; i++) {
    const t = from + ((to - from) * i) / n;
    out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return out;
}

/** Línea abierta de dos puntos. */
export const isLine = (shape: SketchShape) => shape.type === 'poly' && shape.points.length === 2;

/** Contorno local (sin posición ni giro) de una figura. */
export function localContour(shape: SketchShape, q: CurveQuality = DEFAULT_CURVE): Contour {
  const seg = (r: number, min = 24) => segmentsFor(r, q.edge, min, Math.max(min, q.maxSeg));
  switch (shape.type) {
    case 'rect': {
      const w = Math.max(shape.w, 0.01) / 2;
      const h = Math.max(shape.h, 0.01) / 2;
      const r = Math.min(Math.max(shape.r, 0), w, h);
      if (r <= 0.001) {
        return [
          [-w, -h],
          [w, -h],
          [w, h],
          [-w, h],
        ];
      }
      const n = Math.max(2, seg(r) / 4);
      const q = Math.PI / 2;
      return [
        ...arc(w - r, -h + r, r, -q, 0, n),
        ...arc(w - r, h - r, r, 0, q, n),
        ...arc(-w + r, h - r, r, q, 2 * q, n),
        ...arc(-w + r, -h + r, r, 2 * q, 3 * q, n),
      ];
    }
    case 'circle': {
      const r = Math.max(shape.r, 0.01);
      const n = seg(r);
      return arc(0, 0, r, 0, 2 * Math.PI, n).slice(0, n);
    }
    case 'polygon': {
      const r = Math.max(shape.r, 0.01);
      const sides = Math.min(64, Math.max(3, Math.round(shape.sides)));
      // Un lado plano abajo (como una tuerca hexagonal vista de frente).
      const start = -Math.PI / 2 + Math.PI / sides;
      return arc(0, 0, r, start, start + 2 * Math.PI, sides).slice(0, sides);
    }
    case 'slot': {
      const r = Math.max(shape.r, 0.01);
      const l = Math.max(shape.w, 0) / 2;
      const n = Math.max(4, seg(r) / 2);
      return [
        ...arc(l, 0, r, -Math.PI / 2, Math.PI / 2, n),
        ...arc(-l, 0, r, Math.PI / 2, (3 * Math.PI) / 2, n),
      ];
    }
    case 'poly':
      // Con dos puntos es una línea abierta (la de un nervio): no encierra área.
      return shape.points.length >= 2 ? shape.points.map(([px, py]) => [px, py]) : [];
  }
}

/** Contorno de la figura en coordenadas del croquis, siempre CCW. */
export function shapeContour(shape: SketchShape, q: CurveQuality = DEFAULT_CURVE): Contour {
  const local = localContour(shape, q);
  if (local.length < 2) return [];
  return ensureCcw(transform(local, shape.x, shape.y, shape.rotation));
}

export interface Bounds2 {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function contourBounds(contours: readonly (readonly Vec2[])[]): Bounds2 | null {
  let b: Bounds2 | null = null;
  for (const c of contours)
    for (const [x, y] of c) {
      if (!b) b = { minX: x, minY: y, maxX: x, maxY: y };
      else {
        b.minX = Math.min(b.minX, x);
        b.minY = Math.min(b.minY, y);
        b.maxX = Math.max(b.maxX, x);
        b.maxY = Math.max(b.maxY, y);
      }
    }
  return b;
}

/* ── Engranaje recto de evolvente ───────────────────────────────────────────────────────── */

const involute = (a: number) => Math.tan(a) - a;

/**
 * Contorno exterior de un engranaje recto con dientes de evolvente (perfil estándar:
 * addendum = m, dedendum = 1,25·m). Centrado en el origen, un diente apuntando a +X.
 */
export function gearContour(params: Params, flankPoints = 8): Contour {
  const m = Math.max(num(params.module, 2), 0.05);
  const z = Math.min(200, Math.max(6, Math.round(num(params.teeth, 20))));
  const alpha = (Math.min(30, Math.max(14.5, num(params.pressureAngle, 20))) * Math.PI) / 180;
  const rp = (m * z) / 2;
  const rb = rp * Math.cos(alpha);
  const ra = rp + m;
  const rf = Math.max(rp - 1.25 * m, m * 0.5);
  const pitchHalf = Math.PI / (2 * z) + involute(alpha);
  const pitchStep = (2 * Math.PI) / z;
  // Medio ángulo del diente a un radio r (≥ radio base).
  const half = (r: number) => pitchHalf - involute(Math.acos(Math.min(1, rb / Math.max(r, rb))));
  const rStart = Math.max(rb, rf);
  const tipHalf = Math.max(half(ra), 0.0005);
  const rootHalf = Math.min(half(rStart), pitchStep / 2 - 0.0005);

  const out: Contour = [];
  for (let k = 0; k < z; k++) {
    const c = k * pitchStep;
    // Fondo desde el diente anterior.
    if (rf < rStart) out.push([rf * Math.cos(c - rootHalf), rf * Math.sin(c - rootHalf)]);
    // Flanco izquierdo (ángulo creciente al alejarse).
    for (let i = 0; i <= flankPoints; i++) {
      const r = rStart + ((ra - rStart) * i) / flankPoints;
      const a = c - Math.min(half(r), pitchStep / 2 - 0.0005);
      out.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    // Punta.
    const tipN = 3;
    for (let i = 1; i < tipN; i++) {
      const a = c - tipHalf + (2 * tipHalf * i) / tipN;
      out.push([ra * Math.cos(a), ra * Math.sin(a)]);
    }
    // Flanco derecho, hacia adentro.
    for (let i = flankPoints; i >= 0; i--) {
      const r = rStart + ((ra - rStart) * i) / flankPoints;
      const a = c + Math.min(half(r), pitchStep / 2 - 0.0005);
      out.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    if (rf < rStart) out.push([rf * Math.cos(c + rootHalf), rf * Math.sin(c + rootHalf)]);
  }
  return ensureCcw(out);
}

/* ── Cotas del croquis (medidas que mandan sobre la geometría) ─────────────────────────── */

/** Medidas que se pueden acotar en una figura, en el orden en que se piden. */
export function dimKeys(shape: SketchShape): string[] {
  const pos = ['x', 'y'];
  switch (shape.type) {
    case 'rect':
      return ['w', 'h', ...pos];
    case 'circle':
    case 'polygon':
      return ['d', ...pos];
    case 'slot':
      return ['w', 'width', ...pos];
    case 'poly':
      return [...shape.points.slice(isLine(shape) ? 1 : 0).map((_, i) => `seg${String(i)}`), ...pos];
  }
}

/** Medidas de tamaño que se ofrecen a cada lado de la figura (sin la posición). */
export function sizeKeys(shape: SketchShape): string[] {
  const keys = dimKeys(shape).filter((k) => k !== 'x' && k !== 'y');
  return shape.type === 'polygon' ? ['side', ...keys] : keys;
}

/** ¿La medida está acotada? En un polígono, acotar el lado fija también el diámetro (y al revés). */
export function isDimmed(dims: readonly SketchDim[], shape: SketchShape, key: string): boolean {
  const same = shape.type === 'polygon' && (key === 'd' || key === 'side') ? ['d', 'side'] : [key];
  return dims.some((d) => d.shape === shape.id && same.includes(d.key));
}

const polygonSides = (shape: SketchShape) => Math.min(64, Math.max(3, Math.round(shape.sides)));

const segIndex = (key: string): number => (key.startsWith('seg') ? Number(key.slice(3)) : -1);

/** Valor actual de una medida (mm). */
export function dimValue(shape: SketchShape, key: string): number {
  switch (key) {
    case 'w':
      return shape.w;
    case 'h':
      return shape.h;
    case 'd':
      return shape.r * 2;
    case 'width':
      return shape.r * 2;
    case 'side':
      return 2 * shape.r * Math.sin(Math.PI / polygonSides(shape));
    case 'x':
      return shape.x;
    case 'y':
      return shape.y;
  }
  const i = segIndex(key);
  const pts = shape.points;
  const a = pts[i];
  const b = pts[(i + 1) % pts.length];
  return a && b ? Math.hypot(b[0] - a[0], b[1] - a[1]) : 0;
}

/** Aplica una medida nueva y devuelve la figura modificada (sin tocar las demás medidas). */
export function applyDim(shape: SketchShape, key: string, value: number): SketchShape {
  const v = Number.isFinite(value) ? value : dimValue(shape, key);
  const size = Math.max(0.01, Math.abs(v));
  switch (key) {
    case 'w':
      return { ...shape, w: shape.type === 'slot' ? Math.max(0, Math.abs(v)) : size };
    case 'h':
      return { ...shape, h: size };
    case 'd':
    case 'width':
      return { ...shape, r: size / 2 };
    case 'side':
      return { ...shape, r: size / (2 * Math.sin(Math.PI / polygonSides(shape))) };
    case 'x':
      return { ...shape, x: v };
    case 'y':
      return { ...shape, y: v };
  }
  const i = segIndex(key);
  const pts = shape.points;
  const n = pts.length;
  const a = pts[i];
  const b = pts[(i + 1) % n];
  if (!a || !b || i < 0) return shape;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = len > 1e-9 ? [(b[0] - a[0]) / len, (b[1] - a[1]) / len] : [1, 0];
  const dx = ux * size - (b[0] - a[0]);
  const dy = uy * size - (b[1] - a[1]);
  // Estira el tramo moviendo su vértice final y arrastra los siguientes (como una cadena),
  // salvo el primero, que es el punto de partida de la polilínea.
  const next = pts.map((p, k): Vec2 => (k > i || (i === n - 1 && k === 0) ? [p[0] + dx, p[1] + dy] : p));
  if (i === n - 1) {
    // Último tramo (cierra hacia el vértice 0): mover el 0 desplaza el origen de la figura.
    const [ox, oy] = next[0] ?? [0, 0];
    return {
      ...shape,
      x: shape.x + ox,
      y: shape.y + oy,
      points: next.map(([px, py]) => [px - ox, py - oy]),
    };
  }
  return { ...shape, points: next };
}

/** Medidas de cada figura que aún no tienen cota (el croquis está «totalmente acotado» con 0). */
export function missingDims(shapes: readonly SketchShape[], dims: readonly SketchDim[]): number {
  let missing = 0;
  for (const s of shapes) {
    missing += dimKeys(s).filter((k) => !isDimmed(dims, s, k)).length;
  }
  return missing;
}

/** Quita las cotas de figuras que ya no existen o de medidas que la figura ya no tiene. */
export function cleanDims(shapes: readonly SketchShape[], dims: readonly SketchDim[]): SketchDim[] {
  const byId = new Map(shapes.map((s) => [s.id, s]));
  const seen = new Set<string>();
  return dims.filter((d) => {
    const s = byId.get(d.shape);
    // Lado y diámetro del polígono son la misma medida: queda una sola cota.
    const k = `${d.shape}:${d.key === 'side' ? 'd' : d.key}`;
    if (!s || seen.has(k) || !(dimKeys(s).includes(d.key) || sizeKeys(s).includes(d.key))) return false;
    seen.add(k);
    return true;
  });
}

/** ¿El punto está en la zona (triángulos x, y seguidos)? */
export function inTriangles([x, y]: Vec2, tris: readonly number[]): boolean {
  for (let i = 0; i + 5 < tris.length; i += 6) {
    const side = (a: number, b: number) =>
      (tris[b]! - tris[a]!) * (y - tris[a + 1]!) - (tris[b + 1]! - tris[a + 1]!) * (x - tris[a]!);
    const s = [side(i, i + 2), side(i + 2, i + 4), side(i + 4, i)];
    if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) return true;
  }
  return false;
}

/** Contornos del croquis (figuras que suman) y su centro, para colocar la flecha de la extrusión. */
export function profileBounds(
  shapes: readonly SketchShape[],
  q: CurveQuality = DEFAULT_CURVE,
): Bounds2 | null {
  return contourBounds(shapes.map((s) => shapeContour(s, q)));
}

/** Copia de un perfil con ids nuevos (al duplicar una operación), conservando sus cotas. */
export function cloneProfile(profile: Profile): Profile {
  const ids = new Map(profile.shapes.map((s) => [s.id, newId('s')]));
  const shapes = profile.shapes.map((s) => ({ ...s, id: ids.get(s.id) ?? newId('s') }));
  const dims = (profile.dims ?? []).flatMap((d) => {
    const shape = ids.get(d.shape);
    return shape ? [{ ...d, id: newId('d'), shape }] : [];
  });
  return dims.length ? { shapes, dims } : { shapes };
}
