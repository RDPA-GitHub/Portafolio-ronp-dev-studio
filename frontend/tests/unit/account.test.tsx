import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseSession, safeReturnPath } from '../../src/features/account/accountApi';
import { checkPassword, passwordScore, passwordValid } from '../../src/features/account/passwordStrength';
import { fakeAccountApi, TEST_USER } from '../fakeServices';
import { renderApp } from '../renderApp';

const PASSWORD = 'frase-secreta-larga';

afterEach(() => {
  vi.restoreAllMocks();
  window.location.hash = '';
});

describe('Cuentas · reglas', () => {
  it('ruta de regreso: solo rutas internas', () => {
    expect(safeReturnPath('/aplicaciones/x', '/f')).toBe('/aplicaciones/x');
    for (const bad of [null, 'https://malo.test', '//malo.test', '/\\malo', 'javascript:alert(1)']) {
      expect(safeReturnPath(bad, '/f')).toBe('/f');
    }
  });

  it('contraseña: requisitos y fortaleza orientativa', () => {
    expect(passwordValid(checkPassword('corta', ''))).toBe(false);
    expect(passwordValid(checkPassword('aaaaaaaaaaaa', ''))).toBe(false);
    expect(passwordValid(checkPassword('ana@ejemplo.test', 'ana@ejemplo.test'))).toBe(false);
    expect(passwordValid(checkPassword(PASSWORD, 'ana@ejemplo.test'))).toBe(true);
    expect(passwordScore('abc')).toBeLessThanOrEqual(1);
    expect(passwordScore('Una Frase Larga 2026!')).toBeGreaterThanOrEqual(3);
  });

  it('la sesión se valida al leerla', () => {
    expect(parseSession({ authenticated: true, user: { id: 1 } }).authenticated).toBe(false);
    expect(parseSession({ authenticated: true, user: TEST_USER })).toEqual({
      authenticated: true,
      user: TEST_USER,
    });
  });
});

describe('Cuentas · flujo', { timeout: 30_000 }, () => {
  it('ingresar vuelve a la aplicación pedida y muestra el menú del usuario', async () => {
    const user = userEvent.setup();
    const target = '/aplicaciones/diagramas-de-flujo';
    const { router } = renderApp(`/cuenta/ingresar?volver=${encodeURIComponent(target)}`);
    await screen.findByRole('heading', { level: 1, name: 'Ingresar' });
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@ejemplo.test');
    await user.type(screen.getByLabelText('Contraseña'), 'equivocada-123');
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.');

    await user.clear(screen.getByLabelText('Contraseña'));
    await user.type(screen.getByLabelText('Contraseña'), PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Ingresar' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(target);
    });
    // La aplicación queda desbloqueada (ya cargó su lienzo).
    await screen.findByRole('group', { name: 'Lienzo del diagrama' }, { timeout: 10_000 });
    const menu = screen.getByRole('button', { name: `Menú de la cuenta de ${TEST_USER.displayName}` });
    await user.click(menu);
    expect(screen.getByText('ana@ejemplo.test')).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(await screen.findAllByRole('link', { name: 'Ingresar' })).not.toHaveLength(0);
  });

  it('registro: valida, envía y muestra «revisa tu correo»', async () => {
    const user = userEvent.setup();
    const accountApi = fakeAccountApi();
    renderApp('/cuenta/registro', undefined, { accountApi });
    await screen.findByRole('heading', { level: 1, name: 'Crear cuenta' });
    const submit = screen.getByRole('button', { name: 'Crear cuenta' });
    await user.type(screen.getByLabelText('Nombre'), 'Ana');
    await user.type(screen.getByLabelText('Correo electrónico'), 'ana@ejemplo.test');
    await user.type(screen.getByLabelText('Contraseña'), PASSWORD);
    await user.type(screen.getByLabelText('Repite la contraseña'), 'otra-distinta-123');
    expect(screen.getByText('Las contraseñas no coinciden.')).toBeVisible();
    expect(submit).toBeDisabled();
    await user.clear(screen.getByLabelText('Repite la contraseña'));
    await user.type(screen.getByLabelText('Repite la contraseña'), PASSWORD);
    await user.click(submit);
    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
    expect(accountApi.calls).toContain('register:ana@ejemplo.test');
  });

  it('verificar: lee el código del fragmento, lo borra de la URL y entra a las aplicaciones', async () => {
    const user = userEvent.setup();
    window.location.hash = '#token=abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG';
    const accountApi = fakeAccountApi();
    const { router } = renderApp('/cuenta/verificar', undefined, { accountApi });
    await user.click(await screen.findByRole('button', { name: 'Confirmar mi correo' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/aplicaciones');
    });
    expect(window.location.hash).toBe('');
    expect(accountApi.calls).toContain('verify:abcdefghijklmnopqrstuvwxyz0123456789ABCDEFG');
  });

  it('«Mi cuenta» pide sesión y muestra plan, perfil y seguridad', async () => {
    const user = userEvent.setup();
    const anon = renderApp('/cuenta');
    await waitFor(() => {
      expect(anon.router.state.location.pathname).toBe('/cuenta/ingresar');
    });
    anon.unmount();

    const { container } = renderApp('/cuenta', undefined, { user: true });
    expect(await screen.findByRole('heading', { level: 1, name: 'Mi cuenta' })).toBeVisible();
    expect(screen.getByText('Gratuito')).toBeVisible();
    const profile = screen.getByRole('region', { name: 'Perfil' });
    await user.clear(within(profile).getByLabelText('Nombre'));
    await user.type(within(profile).getByLabelText('Nombre'), 'Ana María');
    await user.click(within(profile).getByRole('button', { name: 'Guardar cambios' }));
    expect(await within(profile).findByText('Cambios guardados.')).toBeVisible();
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
