import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '../src/app/providers/AppProviders';
import { routes } from '../src/app/router/routes';
import type { ContentSource } from '../src/services/content/ContentSource';

/** Monta la aplicación real (rutas + proveedores) en una URL, con un origen de contenido falso. */
export function renderApp(path: string, contentSource: ContentSource) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  return render(
    <AppProviders contentSource={contentSource}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
}
