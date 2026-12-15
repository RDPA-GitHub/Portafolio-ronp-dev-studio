import type { ProjectMedia } from '../types/project.types';
import { PENDING_CAPTURES } from './projectMedia.captures';

/**
 * Recursos multimedia (§16). Solo capturas REALES de este portafolio en funcionamiento (tomadas de
 * la build en Chromium, sin datos privados ni direcciones). RONP Agent Center y RONP Gym no tienen
 * capturas autorizadas: se muestran con una composición de marca rotulada como tal.
 * `publicationAuthorized: false` hasta que el propietario las apruebe.
 */
export const PROJECT_MEDIA: readonly ProjectMedia[] =
  import.meta.env.VITE_PUBLIC_RELEASE === 'true' ? [] : PENDING_CAPTURES;
