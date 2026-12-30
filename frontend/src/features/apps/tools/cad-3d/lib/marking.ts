/** Radio (px) alrededor del puntero en el que el menú circular aún no elige ningún comando. */
export const DEAD_ZONE = 26;

/** Sector (0 = N, en sentido horario) hacia el que apunta un desplazamiento, o −1 en la zona muerta. */
export function sectorOf(dx: number, dy: number): number {
  if (Math.hypot(dx, dy) < DEAD_ZONE) return -1;
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90; // 0° = arriba
  return ((Math.round(angle / 45) % 8) + 8) % 8;
}
