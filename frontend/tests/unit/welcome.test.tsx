import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { greetingTopic } from '../../src/features/account/greetingTopic';
import { messages } from '../../src/i18n/config';
import { renderApp } from '../renderApp';

const es = messages.es.account;
const en = messages.en.account;

async function signIn(from: string, prefix = '') {
  const user = userEvent.setup();
  const tx = prefix ? en : es;
  const view = renderApp(`${prefix}/cuenta/ingresar?volver=${encodeURIComponent(from)}`);
  await user.type(await screen.findByLabelText(tx.fields.email), 'ana@ejemplo.test');
  await user.type(screen.getByLabelText(tx.fields.password), 'frase-secreta-larga');
  await user.click(screen.getByRole('button', { name: tx.login.submit }));
  await waitFor(() => {
    expect(view.router.state.location.pathname).toBe(from);
  });
  return { ...view, user };
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Bienvenida al ingresar y despedida al salir', () => {
  it('reconoce la sección de cada vista en ambos idiomas', () => {
    expect(greetingTopic('/')).toBe('home');
    expect(greetingTopic('/en')).toBe('home');
    expect(greetingTopic('/aplicaciones/markdown-a-pdf')).toBe('apps');
    expect(greetingTopic('/en/proyectos/x')).toBe('projects');
    expect(greetingTopic('/cuenta')).toBe('account');
    expect(greetingTopic('/no-existe')).toBe('home');
  });

  it('en Aplicaciones saluda por el nombre e invita a aprovecharlas; se cierra a mano', async () => {
    const { user } = await signIn('/aplicaciones');
    expect(await screen.findByText('¡Te damos la bienvenida, Usuaria!')).toBeInTheDocument();
    const text = screen.getByText(es.greeting.views.apps);
    const card = text.closest<HTMLElement>('[aria-live]');
    expect((await axe.run(card ?? document.body)).violations).toEqual([]);
    expect(screen.queryByRole('link', { name: es.greeting.goToApps })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: es.greeting.close }));
    await waitFor(() => {
      expect(screen.queryByText(es.greeting.views.apps)).not.toBeInTheDocument();
    });
  });

  it('dentro de una aplicación el mensaje es el de esa aplicación', { timeout: 30_000 }, async () => {
    await signIn('/aplicaciones/markdown-a-pdf');
    // La aplicación se descarga aparte: el saludo aparece cuando termina de abrirse.
    expect(
      await screen.findByText(es.greeting.apps.markdownPdf, undefined, { timeout: 15_000 }),
    ).toBeInTheDocument();
  });

  it('en otra vista, y en inglés, ofrece ir a las aplicaciones', async () => {
    await signIn('/en/servicios', '/en');
    expect(await screen.findByText(en.greeting.views.services)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: en.greeting.goToApps })).toHaveAttribute(
      'href',
      '/en/aplicaciones',
    );
  });

  it('se va sola, pero espera mientras el puntero está encima', async () => {
    await signIn('/servicios');
    const text = await screen.findByText(es.greeting.views.services);
    const card = text.closest<HTMLElement>('[style]');
    if (!card) throw new Error('sin tarjeta');
    vi.useFakeTimers();
    fireEvent.pointerEnter(card);
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(text).toBeInTheDocument();
    fireEvent.pointerLeave(card);
    act(() => {
      vi.advanceTimersByTime(8000);
    });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(text).not.toBeInTheDocument();
  });

  it('al cerrar sesión se despide por el nombre', async () => {
    const { user, router } = await signIn('/aplicaciones');
    await screen.findByText(es.greeting.views.apps);
    await user.click(screen.getByRole('button', { name: es.menuLabel.replace('{name}', 'Usuaria Ejemplo') }));
    await user.click(screen.getByRole('button', { name: es.signOut }));
    expect(await screen.findByText('¡Nos vemos pronto, Usuaria!')).toBeInTheDocument();
    expect(screen.getByText(es.greeting.farewellText)).toBeInTheDocument();
    expect(screen.queryByText(es.greeting.views.apps)).not.toBeInTheDocument();
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
  });

  it('no aparece al abrir el sitio con la sesión ya iniciada', async () => {
    renderApp('/aplicaciones', undefined, { user: true });
    expect(
      await screen.findByRole('button', { name: es.menuLabel.replace('{name}', 'Usuaria Ejemplo') }),
    ).toBeInTheDocument();
    expect(screen.queryByText(es.greeting.views.apps)).not.toBeInTheDocument();
  });
});
