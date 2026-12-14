import { useEffect, useState } from 'react';

/**
 * ¿La página se ha desplazado más allá de `offset` (longitud CSS: "8px", "150vh")?
 * Sin escuchar el evento scroll: observa un centinela invisible de esa altura al inicio del
 * documento con IntersectionObserver (lo resuelve el navegador fuera del hilo de renderizado).
 * Sin IntersectionObserver (entornos antiguos o de prueba) devuelve false.
 */
export function useScrolledPast(offset: string): boolean {
  const [past, setPast] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sentinel = document.createElement('div');
    sentinel.setAttribute('aria-hidden', 'true');
    sentinel.dataset.scrollSentinel = offset;
    // Propiedades CSSOM (no el atributo style): compatibles con una CSP sin 'unsafe-inline'.
    Object.assign(sentinel.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      width: '1px',
      height: offset,
      pointerEvents: 'none',
      visibility: 'hidden',
    });
    document.body.prepend(sentinel);
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setPast(!entry.isIntersecting);
    });
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      sentinel.remove();
    };
  }, [offset]);

  return past;
}
