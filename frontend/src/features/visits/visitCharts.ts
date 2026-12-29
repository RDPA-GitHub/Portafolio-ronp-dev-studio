/** Escala «limpia» (1, 2, 5 × 10ⁿ) para el eje de vistas por día. */
export function niceScale(max: number): { top: number; ticks: number[] } {
  if (!Number.isFinite(max) || max <= 0) return { top: 1, ticks: [0, 1] };
  const raw = max / 2;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw) ?? 10 * power;
  const stepInt = Math.max(1, Math.round(step));
  const top = Math.max(stepInt, Math.ceil(max / stepInt) * stepInt);
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += stepInt) ticks.push(v);
  return { top, ticks };
}

/** Fecha ISO como fecha local (evita el desfase de zona de `new Date('AAAA-MM-DD')`). */
export function isoToLocalDate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}
