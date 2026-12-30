import type { Params, SketchShape, Vec2 } from './model';
import { num } from './model';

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
export function segmentsFor(r: number, edge: number, minSeg = 12, maxSeg = 160): number {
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

/** Contorno local (sin posición ni giro) de una figura. */
export function localContour(shape: SketchShape, q: CurveQuality = DEFAULT_CURVE): Contour {
  const seg = (r: number, min = 12) => segmentsFor(r, q.edge, min, Math.max(min, q.maxSeg));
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
      const n = Math.max(2, seg(r, 8) / 4);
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
      const n = Math.max(4, seg(r, 8) / 2);
      return [
        ...arc(l, 0, r, -Math.PI / 2, Math.PI / 2, n),
        ...arc(-l, 0, r, Math.PI / 2, (3 * Math.PI) / 2, n),
      ];
    }
    case 'poly':
      return shape.points.length >= 3 ? shape.points.map(([px, py]) => [px, py]) : [];
  }
}

/** Contorno de la figura en coordenadas del croquis, siempre CCW. */
export function shapeContour(shape: SketchShape, q: CurveQuality = DEFAULT_CURVE): Contour {
  const local = localContour(shape, q);
  if (local.length < 3) return [];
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
