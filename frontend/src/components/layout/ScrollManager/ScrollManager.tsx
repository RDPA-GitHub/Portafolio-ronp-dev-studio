import { useEffect, useRef } from 'react';
import { ScrollRestoration, useLocation } from 'react-router';
import { takeLanguageSwitchOrigin } from '../../../i18n/languageSwitchOrigin';

/**
 * Desplazamiento y foco entre rutas, sin secuestrar el scroll del usuario:
 * - ScrollRestoration (React Router): nueva navegación → arriba; atrás/adelante → posición guardada;
 *   URL con #ancla → a ese elemento (el alto del encabezado se respeta con scroll-padding-top).
 * - Al cambiar de página, el foco pasa a <main> para que el lector de pantalla y el teclado
 *   empiecen en el contenido nuevo. Si el cambio fue de idioma, el foco vuelve al selector usado.
 *   Nunca en la carga inicial.
 */
export function ScrollManager() {
  const { pathname } = useLocation();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const origin = takeLanguageSwitchOrigin();
    const switcher = origin
      ? document.querySelector<HTMLElement>(`[data-language-switcher="${origin}"] [aria-current="true"]`)
      : null;
    (switcher ?? document.getElementById('main'))?.focus({ preventScroll: true });
  }, [pathname]);

  return <ScrollRestoration />;
}
