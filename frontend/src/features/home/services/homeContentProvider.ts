import type { Locale } from '../../../i18n/config';
import { HOME_CONTENT } from '../data/homeContent';
import { homeFeaturedProjects } from '../data/featuredProjects';
import type { HomeContent } from '../types/home.types';

/**
 * Origen del contenido de la página principal. La portada depende de esta interfaz, no del
 * origen: hoy es local (sin red, sin esperas: el Hero pinta en el primer cuadro); con la API,
 * un proveedor remoto cumplirá el mismo contrato y se precargará en el loader de la ruta.
 * Regla: en producción, un error de la API se muestra como error; NUNCA se cae en silencio al contenido local.
 */
export interface HomeContentProvider {
  readonly kind: 'local' | 'api';
  getHomeContent(locale: Locale): HomeContent;
}

export const localHomeContentProvider: HomeContentProvider = {
  kind: 'local',
  getHomeContent: (locale) => ({ ...HOME_CONTENT[locale], projects: homeFeaturedProjects(locale) }),
};
