import { NAV_ITEMS, type NavItem } from '../../app/navigation';
import { localeFromPath, localePrefix } from '../../i18n/config';

export type GreetingTopic = NavItem['id'] | 'account';

/** Ruta sin idioma ni barras externas: "/en/aplicaciones/x/" → "aplicaciones/x". */
export const sitePath = (pathname: string): string =>
  pathname.slice(localePrefix(localeFromPath(pathname)).length).replace(/^\/+|\/+$/g, '');

/** Sección a la que pertenece la vista (las páginas internas usan la de su sección). */
export function greetingTopic(pathname: string): GreetingTopic {
  const section = sitePath(pathname).split('/')[0] ?? '';
  if (section === 'cuenta') return 'account';
  return NAV_ITEMS.find((item) => item.path === section)?.id ?? 'home';
}
