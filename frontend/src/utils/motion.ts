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
