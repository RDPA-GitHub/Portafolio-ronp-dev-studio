import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { isSafeProfileLink, type ProfileLink } from '../../src/app/config/profile';
import { ErrorState } from '../../src/components/feedback/ErrorState/ErrorState';
import { LoadingState } from '../../src/components/feedback/LoadingState/LoadingState';
import { SocialLinks } from '../../src/components/ui/SocialLink/SocialLinks';
import { messages } from '../../src/i18n/config';
import { I18nContext } from '../../src/i18n/i18n-context';
import { renderApp } from '../renderApp';

const withI18n = (ui: ReactNode, locale: 'es' | 'en' = 'es') =>
  render(<I18nContext value={{ locale, t: messages[locale] }}>{ui}</I18nContext>);

/** axe-core sobre el DOM de jsdom. El contraste no se puede medir sin motor de render: se verifica en navegador real. */
async function axeViolations(root: Element = document.body) {
  const result = await axe.run(root, { rules: { 'color-contrast': { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

describe('validación de perfiles profesionales', () => {
  const ok: ProfileLink[] = [
    { kind: 'github', href: 'https://github.com/usuario-ejemplo' },
    { kind: 'linkedin', href: 'https://www.linkedin.com/in/usuario-ejemplo' },
    { kind: 'email', href: 'mailto:contacto@ejemplo.dev' },
  ];
  const bad: ProfileLink[] = [
    { kind: 'github', href: 'http://github.com/usuario' },
    { kind: 'github', href: 'javascript:alert(1)' },
    { kind: 'github', href: 'https://github.com.evil.example/usuario' },
    { kind: 'github', href: 'https://user:pass@github.com/x' },
    { kind: 'linkedin', href: 'https://github.com/usuario' },
    { kind: 'email', href: 'mailto:a@b.dev?bcc=otro@x.dev' },
    { kind: 'email', href: 'https://ejemplo.dev' },
    { kind: 'github', href: '' },
  ];

  it('acepta solo https al dominio oficial o mailto simple', () => {
    expect(ok.every(isSafeProfileLink)).toBe(true);
    expect(bad.filter(isSafeProfileLink)).toEqual([]);
  });

  it('SocialLinks: abre perfiles externos de forma segura y lo anuncia; descarta los inválidos', () => {
    withI18n(<SocialLinks links={[...ok, ...bad]} />);
    const github = screen.getByRole('link', { name: /GitHub/ });
    expect(github).toHaveAttribute('target', '_blank');
    expect(github).toHaveAttribute('rel', 'noopener noreferrer');
    expect(github).toHaveAccessibleName('GitHub (se abre en una pestaña nueva)');
    expect(screen.getByRole('link', { name: 'Correo' })).not.toHaveAttribute('target');
    expect(screen.getAllByRole('link')).toHaveLength(3);
  });

  it('SocialLinks no renderiza nada sin perfiles aprobados', () => {
    const { container } = withI18n(<SocialLinks links={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('estados de carga y error', () => {
  it('LoadingState se anuncia como estado, en el idioma activo', () => {
    withI18n(<LoadingState />, 'en');
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });

  it('ErrorState muestra el mensaje, el código de seguimiento y permite reintentar', async () => {
    const retry = vi.fn();
    withI18n(
      <ErrorState
        title="No disponible"
        message="Inténtalo más tarde."
        requestId="req-12345678"
        onRetry={retry}
      />,
    );
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Código de seguimiento: req-12345678');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe('accesibilidad automática (axe-core)', () => {
  it('inicio, página de sección y 404 sin infracciones', { timeout: 30_000 }, async () => {
    for (const path of ['/', '/sobre-mi', '/en/proyectos', '/no-existe']) {
      const { unmount } = renderApp(path);
      await screen.findByRole('heading', { level: 1 });
      expect(await axeViolations(), path).toEqual([]);
      unmount();
    }
  });

  it('menú móvil abierto sin infracciones', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    await userEvent.click(screen.getByRole('button', { name: 'Abrir menú' }));
    expect(await axeViolations(document.querySelector('dialog')!)).toEqual([]);
  });
});
