import type { Vec3 } from './model';
import { eulerFromBasis, rotate, sketchAxes, type Placement } from './planes';

/*
 * «Unir caras» del ensamblaje (la restricción de coincidencia de los CAD mecánicos, aplicada una vez):
 * gira y desplaza un componente hasta que su cara quede contra la de otro, o nivelada con ella.
 */

/** Cara tocada en la vista: un punto y su normal, en coordenadas del ensamblaje. */
export interface FacePick {
  readonly instanceId: string;
  readonly point: Vec3;
  readonly normal: Vec3;
}

/** against: cara contra cara · flush: las dos caras miran al mismo lado, en el mismo plano. */
export type MateKind = 'against' | 'flush';

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const tidy = (v: number) => Math.round(v * 1e4) / 1e4 + 0;

/** Giro mínimo que lleva la dirección `from` a `to` (fórmula de Rodrigues). */
function turn(from: Vec3, to: Vec3): (v: Vec3) => Vec3 {
  const c = Math.max(-1, Math.min(1, dot(from, to)));
  if (c > 1 - 1e-9) return (v) => v;
  // Direcciones opuestas: media vuelta alrededor de un eje cualquiera del plano de la cara.
  const axis = c < -1 + 1e-9 ? sketchAxes(from).u : unit(cross(from, to));
  const s = c < -1 + 1e-9 ? 0 : Math.sqrt(1 - c * c);
  const cos = c < -1 + 1e-9 ? -1 : c;
  return (v) => {
    const k = cross(axis, v);
    const d = dot(axis, v) * (1 - cos);
    return [
      v[0] * cos + k[0] * s + axis[0] * d,
      v[1] * cos + k[1] * s + axis[1] * d,
      v[2] * cos + k[2] * s + axis[2] * d,
    ];
  };
}

/** Nueva ubicación del componente que se mueve; `offset` separa las caras (mm). */
export function mateFaces(
  moving: Placement,
  face: Pick<FacePick, 'point' | 'normal'>,
  target: Pick<FacePick, 'point' | 'normal'>,
  kind: MateKind,
  offset = 0,
): { position: Vec3; rotation: Vec3 } {
  const n = unit(target.normal);
  const goal: Vec3 = kind === 'against' ? [-n[0], -n[1], -n[2]] : n;
  const q = turn(unit(face.normal), goal);
  // Gira alrededor del punto tocado y después avanza solo en la dirección de la cara fija.
  const arm = q([
    moving.position[0] - face.point[0],
    moving.position[1] - face.point[1],
    moving.position[2] - face.point[2],
  ]);
  const gap =
    dot(
      [target.point[0] - face.point[0], target.point[1] - face.point[1], target.point[2] - face.point[2]],
      n,
    ) + offset;
  const axis = (v: Vec3) => q(rotate(v, moving.rotation));
  return {
    position: [
      tidy(face.point[0] + arm[0] + n[0] * gap),
      tidy(face.point[1] + arm[1] + n[1] * gap),
      tidy(face.point[2] + arm[2] + n[2] * gap),
    ],
    rotation: eulerFromBasis(axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1])).map(tidy) as unknown as Vec3,
  };
}
