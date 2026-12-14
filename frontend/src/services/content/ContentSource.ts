import type { ContentSourceKind } from '../../app/config/env';
import type { PublicSettings } from '../../types/content';

/**
 * Origen del contenido del sitio. Las pantallas dependen de esta interfaz, no de la API:
 * pueden desarrollarse con datos de demostración y pasar a la API real sin reescribirse.
 * Cada sección (perfil, proyectos, skills…) añadirá aquí su método cuando exista su endpoint.
 */
export interface ContentSource {
  readonly kind: ContentSourceKind;
  getPublicSettings(signal?: AbortSignal): Promise<PublicSettings>;
}
