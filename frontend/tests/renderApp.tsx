import { render } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '../src/app/providers/AppProviders';
import { routes } from '../src/app/router/routes';
import type { Account, AccountApi } from '../src/features/account/accountApi';
import type { ProjectsApi } from '../src/features/workspace/projectsApi';
import type { ContentSource } from '../src/services/content/ContentSource';
import { fakeAccountApi, memoryProjectsApi, TEST_USER } from './fakeServices';

/** Origen de contenido que nunca responde: para pruebas de layout que no dependen de la API. */
export const idleSource: ContentSource = {
  kind: 'api',
  getPublicSettings: () => new Promise(() => undefined),
};

export interface RenderOptions {
  /** true = con sesión de TEST_USER; un Account = esa sesión; por defecto, anónimo. */
  readonly user?: boolean | Account;
  readonly accountApi?: AccountApi;
  readonly projectsApi?: ProjectsApi;
}

/** Monta la aplicación real (rutas + proveedores) en una URL, con servicios falsos (sin red). */
export function renderApp(
  path: string,
  contentSource: ContentSource = idleSource,
  options: RenderOptions = {},
) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const signedIn = options.user === true ? TEST_USER : options.user === false ? null : (options.user ?? null);
  const accountApi = options.accountApi ?? fakeAccountApi(signedIn);
  const projectsApi = options.projectsApi ?? memoryProjectsApi();
  const view = render(
    <AppProviders contentSource={contentSource} accountApi={accountApi} projectsApi={projectsApi}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { ...view, router, accountApi, projectsApi };
}
