import { useLayoutEffect, useRef } from 'react';
import { recordVisit } from './visitTracking';

/**
 * Registra una vista cada vez que cambia la ruta (no la búsqueda ni el ancla).
 * Efecto de layout: corre antes que los efectos normales de los hijos, así el contador del pie
 * espera este registro antes de pedir el resumen y nunca cuenta la misma vista dos veces.
 */
export function useVisitTracking(pathname: string): void {
  const last = useRef<string | null>(null);
  useLayoutEffect(() => {
    // En desarrollo React monta los efectos dos veces: la ruta ya registrada no se repite.
    if (last.current === pathname) return;
    last.current = pathname;
    recordVisit(pathname);
  }, [pathname]);
}
