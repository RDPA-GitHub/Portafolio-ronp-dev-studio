import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router';
import { RootLayout } from '../../components/layout/RootLayout/RootLayout';
import { PublicLayout } from '../../components/layout/PublicLayout/PublicLayout';
import { HomePage } from '../../features/home/HomePage';
import { RouteErrorPage } from '../../features/system/RouteErrorPage';
import { localePrefix, LOCALES, type Locale } from '../../i18n/config';

/** Carga diferida: el código de la página se descarga solo al visitarla (code splitting). */
const lazyPage = (load: () => Promise<{ default: ComponentType }>) => async () => ({
  Component: (await load()).default,
});

const sections = () => import('../../features/sections/sections.lazy');
const section = (pick: (m: Awaited<ReturnType<typeof sections>>) => ComponentType) => async () => ({
  Component: pick(await sections()),
});
const notFound = lazyPage(() => import('../../features/system/NotFoundPage.lazy'));

/**
 * Árbol de un idioma ("/" español, "/en" inglés):
 *   RootLayout (idioma, desplazamiento)
 *     └ PublicLayout (encabezado, pie)  ← el portafolio
 *         └ páginas, con un límite de errores que conserva encabezado y pie
 *   El panel administrativo se montará como otra rama de RootLayout con su propio AdminLayout
 *   (carga diferida, fuera de la navegación pública).
 * Las rutas públicas coinciden con NAV_ITEMS (app/navigation.ts).
 */
function localeRoutes(locale: Locale): RouteObject {
  return {
    path: localePrefix(locale) || '/',
    element: <RootLayout locale={locale} />,
    // Mientras se descarga una ruta diferida en la primera carga no se pinta nada (evita parpadeos).
    HydrateFallback: () => null,
    children: [
      {
        element: <PublicLayout />,
        children: [
          {
            errorElement: <RouteErrorPage />,
            children: [
              { index: true, element: <HomePage /> },
              { path: 'sobre-mi', lazy: lazyPage(() => import('../../features/about/AboutPage.lazy')) },
              { path: 'skills', lazy: lazyPage(() => import('../../features/skills/SkillsPage.lazy')) },
              {
                path: 'proyectos',
                lazy: lazyPage(() => import('../../features/projects/ProjectsPage.lazy')),
              },
              {
                path: 'proyectos/:slug',
                lazy: lazyPage(() => import('../../features/projects/ProjectDetailPage.lazy')),
              },
              { path: 'aplicaciones', lazy: lazyPage(() => import('../../features/apps/AppsPage.lazy')) },
              {
                path: 'aplicaciones/:slug',
                lazy: lazyPage(() => import('../../features/apps/AppDetailPage.lazy')),
              },
              {
                path: 'servicios',
                lazy: lazyPage(() => import('../../features/services/ServicesPage.lazy')),
              },
              { path: 'cuenta', lazy: lazyPage(() => import('../../features/account/AccountPage.lazy')) },
              {
                path: 'cuenta/ingresar',
                lazy: lazyPage(() => import('../../features/account/LoginPage.lazy')),
              },
              {
                path: 'cuenta/registro',
                lazy: lazyPage(() => import('../../features/account/RegisterPage.lazy')),
              },
              {
                path: 'cuenta/verificar',
                lazy: lazyPage(() => import('../../features/account/VerifyPage.lazy')),
              },
              {
                path: 'cuenta/recuperar',
                lazy: lazyPage(() => import('../../features/account/ForgotPage.lazy')),
              },
              {
                path: 'cuenta/restablecer',
                lazy: lazyPage(() => import('../../features/account/ResetPage.lazy')),
              },
              { path: 'experiencia', lazy: section((m) => m.ExperienceRoute) },
              { path: 'tech-lab', lazy: section((m) => m.TechLabRoute) },
              { path: 'contacto', lazy: section((m) => m.ContactRoute) },
              // Diagnóstico técnico de P002: fuera de la navegación y sin indexar.
              { path: 'estado', lazy: lazyPage(() => import('../../features/system/InitPage.lazy')) },
              { path: '404', lazy: notFound },
              { path: '*', lazy: notFound },
            ],
          },
        ],
      },
    ],
  };
}

export const routes: RouteObject[] = LOCALES.map(localeRoutes);
