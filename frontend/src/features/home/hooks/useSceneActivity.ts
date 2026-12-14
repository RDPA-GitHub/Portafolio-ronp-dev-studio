import { useEffect, type RefObject } from 'react';

/**
 * Pausa las animaciones ambientales de una escena cuando no se ve: fuera de pantalla
 * (IntersectionObserver) o con la pestaña en segundo plano. Marca `data-paused` en el elemento,
 * sin volver a renderizar; el CSS de la escena detiene sus animaciones con ese atributo.
 */
export function useSceneActivity(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    let onScreen = true;
    const apply = () => {
      if (onScreen && document.visibilityState === 'visible') delete element.dataset.paused;
      else element.dataset.paused = '';
    };
    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
            onScreen = entry?.isIntersecting ?? true;
            apply();
          })
        : null;
    observer?.observe(element);
    document.addEventListener('visibilitychange', apply);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', apply);
    };
  }, [ref]);
}
