import type { Messages } from '../i18n/locales/es/common';

/**
 * Secciones públicas del sitio: una sola lista para la navegación principal, el menú móvil, el pie
 * y el router. Las rutas son iguales en ambos idiomas ("/proyectos" y "/en/proyectos"); su
 * traducción, si se decide, se evalúa con el SEO (P017).
 * El panel administrativo NO está aquí: tendrá su propio layout y no aparece en la navegación pública.
 */
export const NAV_ITEMS = [
  { id: 'home', path: '' },
  { id: 'about', path: 'sobre-mi' },
  { id: 'skills', path: 'skills' },
  { id: 'projects', path: 'proyectos' },
  { id: 'apps', path: 'aplicaciones' },
  { id: 'services', path: 'servicios' },
  { id: 'experience', path: 'experiencia' },
  { id: 'techLab', path: 'tech-lab' },
  { id: 'contact', path: 'contacto' },
] as const satisfies readonly { id: keyof Messages['nav']; path: string }[];

export type NavItem = (typeof NAV_ITEMS)[number];
export type SectionId = Exclude<NavItem['id'], 'home'>;
