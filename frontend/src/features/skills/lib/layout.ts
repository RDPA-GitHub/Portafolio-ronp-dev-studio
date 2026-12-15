import type { TechnologyCategoryId } from '../../technology/types/technology.types';

/**
 * Disposición del Technology Universe (solo presentación: coordenadas del «mundo», nunca datos
 * profesionales). Núcleo en (0,0); especialidades en un anillo; las tecnologías de una especialidad
 * expandida se reparten en arcos concéntricos dentro de su sector. El estado de conocimiento NO
 * influye en la posición (§10): solo la especialidad y el orden del catálogo.
 *
 * Una especialidad expandida recibe un sector más amplio y las demás se reorganizan (§13).
 */
export interface LayoutParams {
  readonly categoryRadius: number;
  readonly firstRingRadius: number;
  readonly ringGap: number;
  /** Separación mínima entre centros de nodos en el mismo arco. */
  readonly spacing: number;
  /** Separación mínima entre especialidades vecinas en su anillo (evita que se monten). */
  readonly categorySpacing: number;
}

export const DESKTOP_LAYOUT: LayoutParams = {
  categoryRadius: 230,
  firstRingRadius: 380,
  ringGap: 92,
  spacing: 112,
  categorySpacing: 150,
};
export const COMPACT_LAYOUT: LayoutParams = {
  categoryRadius: 150,
  firstRingRadius: 270,
  ringGap: 84,
  spacing: 104,
  categorySpacing: 132,
};

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface LayoutInput {
  readonly categories: readonly {
    readonly id: TechnologyCategoryId;
    readonly technologyIds: readonly string[];
  }[];
  readonly expanded: ReadonlySet<TechnologyCategoryId>;
}

export const CORE_ID = 'core';

const polar = (radius: number, angle: number): Point => ({
  x: Math.round(radius * Math.cos(angle) * 10) / 10,
  y: Math.round(radius * Math.sin(angle) * 10) / 10,
});

/** Peso angular: una especialidad expandida ocupa más arco según cuántas tecnologías muestra. */
const weightOf = (count: number, expanded: boolean) => (expanded ? 1 + Math.min(count, 14) * 0.3 : 1);

export function computeLayout(input: LayoutInput, params: LayoutParams): ReadonlyMap<string, Point> {
  const positions = new Map<string, Point>([[CORE_ID, { x: 0, y: 0 }]]);
  const weights = input.categories.map((c) => weightOf(c.technologyIds.length, input.expanded.has(c.id)));
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  // El anillo de especialidades crece lo necesario para que la más estrecha conserve su espacio,
  // y las tecnologías empiezan siempre por fuera de ese anillo.
  const narrowest = (2 * Math.PI * Math.min(...weights, 1)) / total;
  const categoryRadius = Math.max(params.categoryRadius, params.categorySpacing / narrowest);
  const firstRing = Math.max(params.firstRingRadius, categoryRadius + 150);
  // La primera especialidad arriba; sentido horario.
  let start = -Math.PI / 2 - (Math.PI * (weights[0] ?? 1)) / total;
  input.categories.forEach((category, i) => {
    const sector = (2 * Math.PI * (weights[i] ?? 1)) / total;
    const mid = start + sector / 2;
    positions.set(`category:${category.id}`, polar(categoryRadius, mid));
    if (input.expanded.has(category.id)) {
      let placed = 0;
      let ring = 0;
      const ids = category.technologyIds;
      while (placed < ids.length) {
        const radius = firstRing + ring * params.ringGap;
        const usable = sector * 0.92;
        const capacity = Math.max(1, Math.floor((usable * radius) / params.spacing));
        const count = Math.min(capacity, ids.length - placed);
        // Anillos alternos desplazados medio paso: las etiquetas no quedan alineadas en columna.
        const step = usable / Math.max(count, 1);
        for (let k = 0; k < count; k += 1) {
          const angle =
            mid - (step * (count - 1)) / 2 + step * k + (ring % 2 === 1 && count < capacity ? step / 4 : 0);
          const id = ids[placed + k];
          if (id) positions.set(`tech:${id}`, polar(radius, angle));
        }
        placed += count;
        ring += 1;
      }
    }
    start += sector;
  });
  return positions;
}

export interface Bounds {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export function boundsOf(points: Iterable<Point>): Bounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : { minX: 0, minY: 0, maxX: 0, maxY: 0 };
}

export interface Viewport {
  readonly scale: number;
  /** Desplazamiento en píxeles del centro del mundo respecto del centro del área. */
  readonly x: number;
  readonly y: number;
}

export const ZOOM_LIMITS = { min: 0.35, max: 2.4 } as const;

export const clampScale = (scale: number) => Math.min(ZOOM_LIMITS.max, Math.max(ZOOM_LIMITS.min, scale));

/**
 * Encuadre que muestra `bounds` completo en un área de `width`×`height`, dejando `margin` px para
 * las etiquetas de los nodos (que no escalan con el zoom).
 */
export function fitViewport(
  bounds: Bounds,
  width: number,
  height: number,
  margin: number,
  maxScale = 1.25,
): Viewport {
  const w = Math.max(bounds.maxX - bounds.minX, 1);
  const h = Math.max(bounds.maxY - bounds.minY, 1);
  const scale = clampScale(Math.min((width - 2 * margin) / w, (height - 2 * margin) / h, maxScale));
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  return { scale, x: -cx * scale, y: -cy * scale };
}

/**
 * Limita el desplazamiento para que el contenido nunca quede del todo fuera del área: siempre
 * queda visible al menos `keep` px de su caja.
 */
export function clampViewport(
  v: Viewport,
  bounds: Bounds,
  width: number,
  height: number,
  keep = 120,
): Viewport {
  const left = bounds.minX * v.scale + v.x + width / 2;
  const right = bounds.maxX * v.scale + v.x + width / 2;
  const top = bounds.minY * v.scale + v.y + height / 2;
  const bottom = bounds.maxY * v.scale + v.y + height / 2;
  let { x, y } = v;
  if (right < keep) x += keep - right;
  if (left > width - keep) x -= left - (width - keep);
  if (bottom < keep) y += keep - bottom;
  if (top > height - keep) y -= top - (height - keep);
  return { scale: v.scale, x, y };
}

/** Zoom alrededor de un punto del área (px desde su centro): ese punto queda fijo. */
export function zoomAt(v: Viewport, factor: number, px = 0, py = 0): Viewport {
  const scale = clampScale(v.scale * factor);
  const k = scale / v.scale;
  return { scale, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
}
