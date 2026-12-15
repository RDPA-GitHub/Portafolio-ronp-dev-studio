import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './providers/AppProviders';
import { router } from './router/router';

/**
 * Contenedor de la aplicación: proveedores globales (tema, origen de contenido) + router.
 * Sin lógica de negocio ni estructura visual: el idioma lo fija RootLayout según la URL, y la
 * estructura de página la dibuja el layout de cada zona (PublicLayout; AdminLayout en el futuro).
 */
export function AppShell() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
