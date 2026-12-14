import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { LocaleLayout } from '../../components/layout/LocaleLayout';
import { InitPage } from '../../features/system/InitPage';
import { RouteErrorPage } from '../../features/system/RouteErrorPage';
import { localePrefix, LOCALES, type Locale } from '../../i18n/config';

/**
 * Carga diferida de una página: su código se descarga solo al visitarla (code splitting).
 * Patrón para secciones secundarias y para todo el panel administrativo (/admin, fase de administración).
 */
const lazyPage = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

/** Árbol de un idioma. Las secciones públicas (fases de las secciones públicas) se añaden como hijas aquí. */
function localeRoutes(locale: Locale): RouteObject {
  return {
    path: localePrefix(locale) || '/',
    element: <LocaleLayout locale={locale} />,
    // Mientras se descarga una ruta diferida en la primera carga no se pinta nada (evita parpadeos).
    HydrateFallback: () => null,
    children: [
      {
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <InitPage /> },
          { path: '*', lazy: lazyPage(() => import('../../features/system/NotFoundPage.lazy')) },
        ],
      },
    ],
  };
}

export const routes: RouteObject[] = LOCALES.map(localeRoutes);
