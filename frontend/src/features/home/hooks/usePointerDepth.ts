import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from '../../../utils/motion';

const FINE_POINTER = '(hover: hover) and (pointer: fine)';

/**
 * Profundidad con el puntero (solo escritorio con mouse o trackpad, nunca táctil ni con movimiento
 * reducido): publica --depth-x / --depth-y entre -1 y 1 en `target`, a lo más una vez por cuadro.
 * Las capas de la escena las usan con distinta intensidad. Escucha solo dentro de `area`.
 */
export function usePointerDepth(area: RefObject<HTMLElement | null>, target: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const zone = area.current;
    const scene = target.current;
    if (!zone || !scene || typeof window.matchMedia !== 'function') return;
    if (!window.matchMedia(FINE_POINTER).matches || prefersReducedMotion()) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const paint = () => {
      frame = 0;
      scene.style.setProperty('--depth-x', x.toFixed(3));
      scene.style.setProperty('--depth-y', y.toFixed(3));
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || 'paused' in scene.dataset) return;
      const box = zone.getBoundingClientRect();
      x = Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
      y = Math.max(-1, Math.min(1, ((event.clientY - box.top) / box.height) * 2 - 1));
      frame ||= requestAnimationFrame(paint);
    };
    const onLeave = () => {
      x = 0;
      y = 0;
      frame ||= requestAnimationFrame(paint);
    };
    zone.addEventListener('pointermove', onMove, { passive: true });
    zone.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      zone.removeEventListener('pointermove', onMove);
      zone.removeEventListener('pointerleave', onLeave);
    };
  }, [area, target]);
}
