/** ¿El usuario pidió reducir el movimiento? (se consulta en el momento de animar). */
export const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Id del enlace de la marca en el encabezado: destino del foco al volver arriba. */
export const HEADER_HOME_LINK_ID = 'site-home-link';

/**
 * Vuelve al inicio de la página (suave salvo movimiento reducido) y deja el foco del teclado
 * arriba, en la marca, para que el siguiente Tab recorra el encabezado.
 */
export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  document.getElementById(HEADER_HOME_LINK_ID)?.focus({ preventScroll: true });
}

/**
 * Lleva a una sección de la misma página sin pasar por el enrutador (no crea una navegación ni
 * dispara la restauración del desplazamiento): desplaza, actualiza el #ancla de la URL y deja el
 * foco en la sección para el teclado y el lector de pantalla.
 */
export function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  window.history.replaceState(window.history.state, '', `#${id}`);
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}
