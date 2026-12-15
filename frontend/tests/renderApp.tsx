import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '../src/app/providers/AppProviders';
import { routes } from '../src/app/router/routes';
import type { ContentSource } from '../src/services/content/ContentSource';

/** Origen de contenido que nunca responde: para pruebas de layout que no dependen de la API. */
export const idleSource: ContentSource = {
  kind: 'api',
  getPublicSettings: () => new Promise(() => undefined),
};

/** Monta la aplicación real (rutas + proveedores) en una URL, con un origen de contenido falso. */
export function renderApp(path: string, contentSource: ContentSource = idleSource) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(
    <AppProviders contentSource={contentSource}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, router };
}
