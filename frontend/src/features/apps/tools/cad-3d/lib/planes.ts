import type { Vec2, Vec3 } from './model';

/*
 * Planos de croquis: cómo se coloca un croquis 2D en el espacio.
 *
 * El croquis vive en el plano XY local de su operación (X a la derecha, Y hacia arriba, Z = normal) y la
 * operación guarda la posición y la rotación (ángulos de Euler extrínsecos X → Y → Z, en grados), igual
 * que el resto de las operaciones colocadas. Elegir un plano es, por lo tanto, calcular esa ubicación.
 */

export type OriginPlane = 'xy' | 'xz' | 'yz';
export const ORIGIN_PLANES: readonly OriginPlane[] = ['xy', 'xz', 'yz'];

export interface Placement {
  readonly position: Vec3;
  readonly rotation: Vec3;
}

/** Normal de cada plano de origen, orientada hacia la vista estándar que lo mira (superior, frontal, derecha). */
export const PLANE_NORMALS: Readonly<Record<OriginPlane, Vec3>> = {
  xy: [0, 0, 1],
  xz: [0, -1, 0],
  yz: [1, 0, 0],
};

const DEG = 180 / Math.PI;
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const normalize = (a: Vec3): Vec3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** Redondea a 1e-6 (evita −0 y ruido de coma flotante en el documento guardado). */
const tidy = (v: number) => {
  const r = Math.round(v * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
};

/**
 * Ejes del croquis para una normal: X del croquis horizontal (perpendicular a Z del mundo) y
 * Y = normal × X, de modo que el croquis se ve «derecho» desde la normal.
 */
export function sketchAxes(normal: Vec3): { u: Vec3; v: Vec3; n: Vec3 } {
  const n = normalize(normal);
  const u: Vec3 = Math.abs(n[2]) > 0.999 ? [1, 0, 0] : normalize(cross([0, 0, 1], n));
  const v = cross(n, u);
  return { u, v, n };
}

/** Ángulos de Euler (X → Y → Z extrínsecos, grados) de la base {u, v, n}: R = Rz·Ry·Rx. */
export function eulerFromBasis(u: Vec3, v: Vec3, n: Vec3): Vec3 {
  // Columnas de R: u, v, n.
  const r20 = u[2];
  const r21 = v[2];
  const r22 = n[2];
  const r10 = u[1];
  const r00 = u[0];
  if (Math.abs(r20) < 0.999999) {
    const b = Math.asin(-r20);
    const a = Math.atan2(r21, r22);
    const c = Math.atan2(r10, r00);
    return [tidy(a * DEG), tidy(b * DEG), tidy(c * DEG)];
  }
  // Bloqueo de cardán: Ry = ±90°; se fija el giro Z en 0.
  const b = r20 < 0 ? Math.PI / 2 : -Math.PI / 2;
  const a = Math.atan2(-n[1], v[1]);
  return [tidy(a * DEG), tidy(b * DEG), 0];
}

/** Ubicación de un croquis sobre un plano de normal dada que pasa por un punto. */
export function placementOnPlane(point: Vec3, normal: Vec3): Placement {
  const { u, v, n } = sketchAxes(normal);
  // El origen del croquis es la proyección del origen del mundo: las coordenadas coinciden con la pieza.
  const k = dot(point, n);
  return {
    position: [tidy(n[0] * k), tidy(n[1] * k), tidy(n[2] * k)],
    rotation: eulerFromBasis(u, v, n),
  };
}

export function originPlacement(plane: OriginPlane): Placement {
  return placementOnPlane([0, 0, 0], PLANE_NORMALS[plane]);
}

/** Rotación de un punto por los ángulos de Euler (X → Y → Z extrínsecos, grados). */
export function rotate(p: Vec3, rotation: Vec3): Vec3 {
  const [ax, ay, az] = rotation.map((d) => d / DEG) as Vec3;
  let [x, y, z] = p;
  // X
  [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
  // Y
  [x, z] = [x * Math.cos(ay) + z * Math.sin(ay), -x * Math.sin(ay) + z * Math.cos(ay)];
  // Z
  [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
  return [x, y, z];
}

/** Punto del croquis (2D) en coordenadas del mundo. */
export function sketchToWorld(p: Vec2, placement: Placement): Vec3 {
  const r = rotate([p[0], p[1], 0], placement.rotation);
  return [r[0] + placement.position[0], r[1] + placement.position[1], r[2] + placement.position[2]];
}

/** Punto del mundo proyectado sobre el plano del croquis (inversa de `sketchToWorld`). */
export function worldToSketch(p: Vec3, placement: Placement): Vec2 {
  const d: Vec3 = [p[0] - placement.position[0], p[1] - placement.position[1], p[2] - placement.position[2]];
  const on = (axis: Vec3) => {
    const a = rotate(axis, placement.rotation);
    return d[0] * a[0] + d[1] * a[1] + d[2] * a[2];
  };
  return [on([1, 0, 0]), on([0, 1, 0])];
}

/** Normal (Z local) de un croquis colocado. */
export function sketchNormal(placement: Placement): Vec3 {
  return rotate([0, 0, 1], placement.rotation);
}

/** Plano de origen que coincide con una ubicación, si lo hay (para nombrarlo en la interfaz). */
export function matchOriginPlane(placement: Placement): OriginPlane | null {
  for (const plane of ORIGIN_PLANES) {
    const o = originPlacement(plane);
    if (
      o.rotation.every((v, i) => Math.abs(v - (placement.rotation[i] ?? 0)) < 1e-4) &&
      placement.position.every((v) => Math.abs(v) < 1e-6)
    )
      return plane;
  }
  return null;
}
