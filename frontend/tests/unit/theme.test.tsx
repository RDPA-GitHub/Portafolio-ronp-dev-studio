import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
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
