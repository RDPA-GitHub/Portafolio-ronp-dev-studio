import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JOURNEY_TEXTS } from '../../src/features/services/journey/texts';
import { renderApp } from '../renderApp';

/** Forma de un objeto de textos: claves y largo de las listas, sin los valores. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

async function openJourney(path = '/servicios') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 2, name: /Tu proyecto, en vivo|Your project, live/ });
  return view;
}

const tracker = () => screen.getByRole('list', { name: 'Seguimiento del proyecto' });
const caption = () => screen.getByText(/^(Etapa|Stage) \d/).parentElement!;
const controls = () => screen.getByRole('group', { name: 'Controles de la demostración' });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Servicios · demostración del proceso', () => {
  it('textos en español e inglés con la misma forma; proyecto rotulado como ejemplo', () => {
    expect(shape(JOURNEY_TEXTS.en)).toEqual(shape(JOURNEY_TEXTS.es));
    expect(JOURNEY_TEXTS.es.steps).toHaveLength(7);
    expect(JOURNEY_TEXTS.es.sampleBadge).toBe('Proyecto de ejemplo');
    expect(JSON.stringify(JOURNEY_TEXTS)).not.toMatch(/\$|USD|CLP|€/);
  });

  it('muestra el seguimiento con la primera etapa en curso y su descripción', async () => {
    await openJourney();
    const steps = within(tracker()).getAllByRole('button');
    expect(steps).toHaveLength(7);
    expect(steps[0]).toHaveAttribute('aria-current', 'step');
    expect(steps[0]).toHaveTextContent('ConversamosEn curso');
    expect(steps[1]).toHaveTextContent('PropuestaPróxima');
    expect(within(caption()).getByRole('heading', { level: 3 })).toHaveTextContent(
      'Conversamos sobre tu idea',
    );
    expect(caption()).toHaveTextContent('Etapa 1 de 7');
    expect(screen.getByRole('progressbar', { name: 'Seguimiento del proyecto' })).toHaveAttribute(
      'value',
      '1',
    );
    expect(screen.getByText('Proyecto de ejemplo')).toBeVisible();
  });

  it('tocar una etapa la muestra y marca las anteriores como completadas', async () => {
    await openJourney();
    await userEvent.click(within(tracker()).getByRole('button', { name: /Pruebas/ }));
    const steps = within(tracker()).getAllByRole('button');
    expect(steps[4]).toHaveAttribute('aria-current', 'step');
    expect(steps[0]).toHaveTextContent('Completada');
    expect(steps[5]).toHaveTextContent('Próxima');
    expect(within(caption()).getByRole('heading', { level: 3 })).toHaveTextContent('Pruebas de calidad');
    expect(caption()).toHaveTextContent('Recibes: Informe de pruebas');
    expect(screen.getByText('71 % del proyecto')).toBeInTheDocument();
  });

  it('anterior y siguiente recorren las etapas en círculo; pausar y reproducir', async () => {
    await openJourney();
    const group = within(controls());
    await userEvent.click(group.getByRole('button', { name: 'Etapa anterior' }));
    expect(caption()).toHaveTextContent('Etapa 7 de 7');
    await userEvent.click(group.getByRole('button', { name: 'Etapa siguiente' }));
    expect(caption()).toHaveTextContent('Etapa 1 de 7');

    // Reproduce sola: el texto no se anuncia mientras avanza; pausada, sí.
    expect(caption()).toHaveAttribute('aria-live', 'off');
    await userEvent.click(group.getByRole('button', { name: 'Pausar demostración' }));
    expect(group.getByRole('button', { name: 'Reproducir demostración' })).toBeInTheDocument();
    expect(caption()).toHaveAttribute('aria-live', 'polite');

    await userEvent.click(group.getByRole('button', { name: 'Etapa siguiente' }));
    await userEvent.click(group.getByRole('button', { name: 'Ver desde el inicio' }));
    expect(caption()).toHaveTextContent('Etapa 1 de 7');
    expect(group.getByRole('button', { name: 'Pausar demostración' })).toBeInTheDocument();
  });

  it('con movimiento reducido no se reproduce sola ni ofrece reproducir', async () => {
    const base = window.matchMedia.bind(window);
    window.matchMedia = (query: string) =>
      query.includes('reduced-motion') ? Object.assign(base(query), { matches: true }) : base(query);
    await openJourney();
    const group = within(controls());
    expect(group.queryByRole('button', { name: /Pausar|Reproducir/ })).not.toBeInTheDocument();
    expect(caption()).toHaveAttribute('aria-live', 'polite');
    await userEvent.click(group.getByRole('button', { name: 'Etapa siguiente' }));
    expect(caption()).toHaveTextContent('Etapa 2 de 7');
    window.matchMedia = base;
  });

  it('en inglés', async () => {
    await openJourney('/en/servicios');
    expect(screen.getByRole('list', { name: 'Project tracking' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause demo' })).toBeInTheDocument();
    expect(screen.getByText('Sample project')).toBeVisible();
  });

  it('sin infracciones de accesibilidad (axe)', async () => {
    await openJourney();
    const section = document.getElementById('como-trabajamos')!;
    const result = await axe.run(section, { rules: { 'color-contrast': { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
