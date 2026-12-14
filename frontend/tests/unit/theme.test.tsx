import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '../../src/app/providers/ThemeProvider';
import { useTheme } from '../../src/hooks/useTheme';
import { systemTheme } from '../setup';

function Probe() {
  const { preference, resolved, setPreference } = useTheme();
  return (
    <>
      <output>{`${preference}/${resolved}`}</output>
      <button
        onClick={() => {
          setPreference('dark');
        }}
      >
        oscuro
      </button>
      <button
        onClick={() => {
          setPreference('system');
        }}
      >
        sistema
      </button>
    </>
  );
}

describe('ThemeProvider', () => {
  it('sigue al sistema por defecto sin forzar data-theme', () => {
    systemTheme.dark = true;
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('system/dark');
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('persiste la elección explícita y la aplica al documento', async () => {
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByText('oscuro'));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('rds-theme')).toBe('dark');
    expect(screen.getByRole('status')).toHaveTextContent('dark/dark');

    await userEvent.click(screen.getByText('sistema'));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem('rds-theme')).toBeNull();
  });

  it('recupera la preferencia guardada y se sincroniza entre pestañas', () => {
    localStorage.setItem('rds-theme', 'light');
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('light/light');

    act(() => {
      localStorage.setItem('rds-theme', 'dark');
      window.dispatchEvent(new StorageEvent('storage', { key: 'rds-theme' }));
    });
    expect(screen.getByRole('status')).toHaveTextContent('dark/dark');
  });
});

describe('barrido circular al cambiar de tema', () => {
  function Switch() {
    const { setPreference } = useTheme();
    return (
      <button
        onClick={() => {
          setPreference('dark', { x: 100, y: 40 });
        }}
      >
        barrido
      </button>
    );
  }

  it('usa View Transitions con un círculo que nace en el botón y aplica el tema dentro de la transición', async () => {
    const animate = vi.fn();
    document.documentElement.animate = animate;
    const ringAnimate = vi.fn();
    // jsdom no implementa Element.animate: se define solo durante esta prueba.
    Object.defineProperty(HTMLElement.prototype, 'animate', {
      value: ringAnimate,
      configurable: true,
      writable: true,
    });
    document.documentElement.animate = animate;
    const start = vi.fn((update: () => void) => {
      update();
      expect(document.documentElement.dataset.theme).toBe('dark');
      expect(document.querySelector('[data-theme-sweep-ring]')).not.toBeNull();
      return { ready: Promise.resolve(), finished: Promise.resolve(), updateCallbackDone: Promise.resolve() };
    });
    Object.assign(document, { startViewTransition: start });
    try {
      render(
        <ThemeProvider>
          <Switch />
        </ThemeProvider>,
      );
      await userEvent.click(screen.getByText('barrido'));
      expect(start).toHaveBeenCalledOnce();
      await vi.waitFor(() => {
        expect(animate).toHaveBeenCalledOnce();
      });
      const [keyframes, options] = animate.mock.calls[0] as [
        { clipPath: string[] },
        { pseudoElement: string; duration: number },
      ];
      expect(keyframes.clipPath[0]).toBe('circle(0px at 100px 40px)');
      expect(options).toMatchObject({ pseudoElement: '::view-transition-new(root)', duration: 450 });
      expect(ringAnimate).toHaveBeenCalledOnce();
      expect(ringAnimate.mock.calls[0]?.[0]).toMatchObject({
        '--sweep-r': ['0px', expect.stringMatching(/px$/)],
      });
      expect(localStorage.getItem('rds-theme')).toBe('dark');
      await vi.waitFor(() => {
        expect(document.querySelector('[data-theme-sweep-ring]')).toBeNull();
      });
    } finally {
      Reflect.deleteProperty(document, 'startViewTransition');
      Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });

  it('sin la API (o con movimiento reducido) cambia al instante, sin barrido', async () => {
    render(
      <ThemeProvider>
        <Switch />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByText('barrido'));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
