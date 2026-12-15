import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useI18n } from '../../../i18n/i18n-context';
import {
  applyProjectFilter,
  buildProjectIndex,
  filterOptions,
  readGalleryState,
  sanitizeState,
  writeGalleryState,
  type GalleryState,
} from '../lib/filtering';
import type { ProjectCatalog } from '../types/project.types';

/**
 * Estado ÚNICO de la galería, guardado en la URL (?q=, ?categoria=, ?tecnologia=, ?vista=,
 * ?proyecto=…): una vista filtrada se puede compartir, sobrevive al cambio de idioma (el selector
 * conserva la consulta) y a recargar. Los cambios REEMPLAZAN la entrada del historial: escribir o
 * filtrar no llena el historial; «Atrás» vuelve a la página anterior. Todo valor de la URL se valida
 * contra el catálogo antes de usarse.
 */
export function useProjectGallery(catalog: ProjectCatalog) {
  const { locale, t } = useI18n();
  const [params, setParams] = useSearchParams();
  const options = useMemo(() => filterOptions(catalog), [catalog]);
  const slugs = useMemo(() => new Set(catalog.projects.map((p) => p.slug)), [catalog]);
  const state = useMemo(
    () => sanitizeState(readGalleryState(params), options, slugs),
    [params, options, slugs],
  );

  /**
   * `sync` (por defecto): la URL y la interfaz se actualizan en el mismo evento, así una casilla o el
   * buscador (controlados) nunca muestran un valor viejo mientras escribes o marcas. Desde un efecto
   * se pasa `sync: false` (no se puede forzar un render síncrono dentro de un efecto).
   */
  const update = useCallback(
    (change: (state: GalleryState) => GalleryState, { sync = true }: { readonly sync?: boolean } = {}) => {
      setParams(
        (previous) =>
          writeGalleryState(change(sanitizeState(readGalleryState(previous), options, slugs)), previous),
        { replace: true, preventScrollReset: true, flushSync: sync },
      );
    },
    [setParams, options, slugs],
  );

  const categoryName = useCallback(
    (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? id,
    [catalog],
  );
  const index = useMemo(
    () =>
      buildProjectIndex(catalog, {
        category: categoryName,
        type: (type) => t.projects.productType[type],
        family: (id) => catalog.families.find((f) => f.id === id)?.name ?? '',
      }),
    [catalog, categoryName, t],
  );
  const results = useMemo(
    () => applyProjectFilter(catalog, state.filter, state.sort, index, locale),
    [catalog, state.filter, state.sort, index, locale],
  );

  return { state, update, options, results, categoryName };
}
