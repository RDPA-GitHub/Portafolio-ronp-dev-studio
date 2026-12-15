/*
 * Capturas PENDIENTES de autorización. En una publicación pública (VITE_PUBLIC_RELEASE=true) la
 * build reemplaza este módulo por uno vacío (vite.config.ts): ni el código ni las imágenes llegan al
 * paquete publicado. Solo se importa desde projectMedia.ts.
 */
import type { Localized, ProjectMedia } from '../types/project.types';
import homeDark1440 from '../media/ronp-dev-studio/home-dark-1440.webp';
import homeDark720 from '../media/ronp-dev-studio/home-dark-720.webp';
import skillsUniverse1440 from '../media/ronp-dev-studio/skills-universe-1440.webp';
import skillsUniverse720 from '../media/ronp-dev-studio/skills-universe-720.webp';
import about1440 from '../media/ronp-dev-studio/about-1440.webp';
import about720 from '../media/ronp-dev-studio/about-720.webp';
import homeLight1440 from '../media/ronp-dev-studio/home-light-1440.webp';
import homeLight720 from '../media/ronp-dev-studio/home-light-720.webp';

const capture = (
  id: string,
  [large, small]: readonly [string, string],
  order: number,
  altText: Localized,
  caption: Localized,
): ProjectMedia => ({
  id,
  projectId: 'ronp-dev-studio',
  mediaType: 'implementationCapture',
  format: 'image',
  source: { src: large, width: 1440, height: 900 },
  thumbnail: { src: small, width: 720, height: 450 },
  altText,
  caption,
  displayOrder: order,
  publicationAuthorized: false,
  verification: 'pending',
  visible: true,
});

/**
 * Recursos multimedia (§16). Solo capturas REALES de este portafolio en funcionamiento (tomadas de
 * la build en Chromium, sin datos privados ni direcciones). RONP Agent Center y RONP Gym no tienen
 * capturas autorizadas: se muestran con una composición de marca rotulada como tal.
 * `publicationAuthorized: false` hasta que el propietario las apruebe.
 */
export const PENDING_CAPTURES: readonly ProjectMedia[] = [
  capture(
    'rds-home-dark',
    [homeDark1440, homeDark720],
    1,
    {
      es: 'Portada de RONP Dev Studio en modo oscuro: presentación de Ronald Peña junto al isotipo RONP.',
      en: 'RONP Dev Studio home page in dark mode: Ronald Peña’s introduction next to the RONP isotype.',
    },
    { es: 'Portada · modo oscuro (P004)', en: 'Home page · dark mode (P004)' },
  ),
  capture(
    'rds-skills-universe',
    [skillsUniverse1440, skillsUniverse720],
    2,
    {
      es: 'Página Skills: RONP Technology Universe con el núcleo RONP y nueve especialidades.',
      en: 'Skills page: RONP Technology Universe with the RONP core and nine specialties.',
    },
    { es: 'Technology Universe (P006)', en: 'Technology Universe (P006)' },
  ),
  capture(
    'rds-about',
    [about1440, about720],
    3,
    {
      es: 'Página Sobre mí: perfil profesional de Ronald Peña con una composición de retrato.',
      en: 'About page: Ronald Peña’s professional profile with a portrait composition.',
    },
    { es: 'Sobre mí (P005)', en: 'About (P005)' },
  ),
  capture(
    'rds-home-light',
    [homeLight1440, homeLight720],
    4,
    {
      es: 'Portada de RONP Dev Studio en modo claro.',
      en: 'RONP Dev Studio home page in light mode.',
    },
    { es: 'Portada · modo claro (P004)', en: 'Home page · light mode (P004)' },
  ),
];
