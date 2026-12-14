import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/services/api/ApiError';
import type { ContentSource } from '../../src/services/content/ContentSource';
import { renderApp } from '../renderApp';

const SETTINGS = {
  siteName: 'RONP Dev Studio',
  slogan: 'Engineering ideas. Building solutions.',
  defaultLocale: 'es',
  supportedLocales: ['es', 'en'],
};

const source = (
  impl: ContentSource['getPublicSettings'],
  kind: ContentSource['kind'] = 'api',
): ContentSource => ({
  kind,
  getPublicSettings: impl,
});

describe('aplicación (router + proveedores + pantalla técnica)', () => {
  it('muestra la API conectada y los idiomas que devuelve', async () => {
    renderApp(
      '/',
      source(() => Promise.resolve(SETTINGS)),
    );
    expect(screen.getByRole('heading', { level: 1, name: 'RONP Dev Studio' })).toBeInTheDocument();
    expect(await screen.findByText('Conectada')).toBeInTheDocument();
    expect(screen.getByText('Idiomas disponibles: ES · EN')).toBeInTheDocument();
    expect(screen.getByText('API real')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('es');
  });

  it('muestra un error controlado con código de seguimiento y permite reintentar', async () => {
    const load = vi
      .fn<ContentSource['getPublicSettings']>()
      .mockRejectedValueOnce(new ApiError('http', 'Error interno', 500, undefined, 'req-abcdef12'))
      .mockResolvedValueOnce(SETTINGS);
    renderApp('/', source(load));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No se pudo obtener la configuración pública (respuesta 500).');
    expect(alert).toHaveTextContent('Código de seguimiento: req-abcdef12');

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('Conectada')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('identifica claramente los datos de demostración', async () => {
    renderApp(
      '/',
      source(() => Promise.resolve(SETTINGS), 'demo'),
    );
    expect(await screen.findByText('Datos de demostración')).toBeInTheDocument();
  });

  it('sirve la versión en inglés bajo /en con lang="en"', async () => {
    renderApp(
      '/en',
      source(() => Promise.resolve(SETTINGS)),
    );
    expect(await screen.findByText('Connected')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByRole('link', { name: /Español/ })).toHaveAttribute('href', '/');
  });

  it('muestra «página no encontrada» en rutas inexistentes, en su idioma', async () => {
    renderApp(
      '/no-existe',
      source(() => Promise.resolve(SETTINGS)),
    );
    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    renderApp(
      '/en/missing',
      source(() => Promise.resolve(SETTINGS)),
    );
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('cambia el tema desde el selector', async () => {
    renderApp(
      '/',
      source(() => Promise.resolve(SETTINGS)),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Oscuro' }));
    await waitFor(() => {
      expect(document.documentElement.dataset.theme).toBe('dark');
    });
    expect(screen.getByRole('button', { name: 'Oscuro' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('el enlace para saltar al contenido apunta a <main>', () => {
    renderApp(
      '/',
      source(() => new Promise(() => undefined)),
    );
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
  });
});
