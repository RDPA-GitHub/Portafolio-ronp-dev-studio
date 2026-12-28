import { act, fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  activity,
  approve,
  initialSim,
  moveTo,
  requestChange,
  schedule,
  snapshot,
} from '../../src/features/services/portal/model';
import { PORTAL_TEXTS } from '../../src/features/services/portal/texts';
import { renderApp } from '../renderApp';

/** Forma de un objeto de textos: claves y largo de las listas, sin los valores. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

async function openPortal(path = '/servicios') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 2, name: /Mira tu proyecto avanzar|Watch your project/ });
  return view;
}

const portal = () => document.getElementById('seguimiento')!;
const kpi = (name: RegExp) => within(portal()).getByRole('button', { name });
const tab = (name: string) => within(portal()).getByRole('tab', { name: new RegExp(`^${name}`) });
const panel = () => within(portal()).getByRole('tabpanel');
const timeline = () => within(portal()).getByRole('slider', { name: 'Línea de tiempo de la simulación' });

afterEach(() => {
  vi.useRealTimers();
});

describe('Servicios · portal del cliente: modelo', () => {
  it('estado inicial: el diseño espera la revisión y el % mide solo el desarrollo', () => {
    const snap = snapshot(initialSim('web'));
    expect(snap.reachable).toBe(7);
    expect(snap.counts).toEqual({ done: 5, left: 11, waiting: 1, deliverables: 3, all: 16 });
    expect(snap.groups).toEqual({ development: 38, integration: 0, deployment: 0 });
    expect(snap.current).toBe('design');
    expect(snap.stage).toBe(1);
    expect(snap.states.get('design')).toBe('waiting');
  });

  it('aprobar deja avanzar hasta la siguiente revisión', () => {
    const sim = approve(initialSim('web'), 'design');
    const snap = snapshot(sim);
    expect(snap.reachable).toBe(16);
    expect(snap.stage).toBe(2);
    expect(moveTo(sim, 30).step).toBe(16);
  });

  it('pedir un cambio agrega un ajuste y corre lo que viene después', () => {
    const sim = requestChange(initialSim('web'), 'design', 'texts');
    const tasks = schedule(sim.changes);
    const find = (key: string) => tasks.find((t) => t.key === key);
    expect(find('adjust-design-1')).toMatchObject({ start: 7, end: 9, reason: 'texts' });
    expect(find('design')).toMatchObject({ start: 9 });
    expect(find('build1')).toMatchObject({ start: 9, end: 12 });
    expect(find('final')).toMatchObject({ start: 18 });
    expect(snapshot(sim).total).toBe(20);
    expect(snapshot(sim).reachable).toBe(9);
    // Máximo de cambios por revisión.
    const twice = requestChange(requestChange(sim, 'design', 'look'), 'design', 'feature');
    expect(twice.changes).toHaveLength(2);
  });

  it('retroceder deshace aprobaciones y cambios posteriores', () => {
    const changed = requestChange(initialSim('web'), 'design', 'look');
    const approved = approve(moveTo(changed, 9), 'design');
    const later = moveTo(approved, 12);
    expect(later.step).toBe(12);
    const back = moveTo(later, 6);
    expect(back).toMatchObject({ step: 6, approved: ['proposal'], changes: [] });
  });

  it('el proyecto termina publicado, con la vista previa en línea', () => {
    let sim = approve(initialSim('mobile'), 'design');
    sim = approve(moveTo(sim, 16), 'final');
    sim = moveTo(sim, 99);
    const snap = snapshot(sim);
    expect(sim.step).toBe(18);
    expect(snap.finished).toBe(true);
    expect(snap.stage).toBe(4);
    expect(snap.groups).toEqual({ development: 100, integration: 100, deployment: 100 });
    const events = activity(sim);
    expect(events[0]).toMatchObject({ kind: 'done', at: 18 });
    expect(events.some((e) => e.kind === 'approved' && e.task.key === 'final')).toBe(true);
  });
});

describe('Servicios · portal del cliente: interfaz', () => {
  it('textos en español e inglés con la misma forma; proyectos rotulados como ejemplo', () => {
    expect(shape(PORTAL_TEXTS.en)).toEqual(shape(PORTAL_TEXTS.es));
    expect(PORTAL_TEXTS.es.sampleBadge).toBe('Proyecto de ejemplo · datos simulados');
    expect(JSON.stringify(PORTAL_TEXTS)).not.toMatch(/\$|USD|CLP|UF\b|€/);
  });

  it('abre con el diseño esperando la respuesta del visitante', async () => {
    await openPortal();
    expect(within(portal()).getByText('Proyecto de ejemplo · datos simulados')).toBeVisible();
    expect(within(portal()).getByRole('heading', { level: 3 })).toHaveTextContent('Tienda Aurora38 %');
    expect(kpi(/Esperan tu respuesta/)).toHaveTextContent('1Esperan tu respuesta');
    expect(tab('Tu parte')).toHaveAttribute('aria-selected', 'true');
    expect(within(panel()).getByRole('heading', { level: 4, name: 'Aprobar el diseño' })).toBeVisible();
    expect(within(portal()).getByText('El proyecto espera tu respuesta en «Tu parte».')).toBeVisible();
    expect(timeline()).toHaveValue('7');
  });

  it('aprobar el diseño libera la línea de tiempo y la vista previa pasa a color', async () => {
    await openPortal();
    await userEvent.click(within(panel()).getByRole('button', { name: 'Aprobar' }));
    expect(within(panel()).getAllByText('Aprobado por ti')).toHaveLength(2);
    expect(kpi(/Esperan tu respuesta/)).toHaveTextContent('0');
    expect(within(portal()).getByText('Diseño aprobado')).toBeVisible();
    await userEvent.click(within(portal()).getByRole('button', { name: 'Paso siguiente' }));
    expect(timeline()).toHaveValue('8');
    expect(within(portal()).getByText(/^Paso 8 de 18/)).toBeVisible();
  });

  it('pedir un cambio agrega el ajuste a «Lo que falta» y a la actividad', async () => {
    await openPortal();
    await userEvent.click(within(panel()).getByRole('button', { name: 'Pedir un cambio' }));
    await userEvent.click(
      within(within(panel()).getByRole('group', { name: '¿Qué quieres cambiar?' })).getByRole('button', {
        name: 'Textos',
      }),
    );
    expect(within(panel()).getByText(/Estamos haciendo tu ajuste/)).toBeVisible();
    await userEvent.click(kpi(/Faltan/));
    expect(tab('Lo que falta')).toHaveAttribute('aria-selected', 'true');
    expect(within(panel()).getByText('Ajuste pedido: Textos')).toBeVisible();
    await userEvent.click(tab('Actividad'));
    expect(within(panel()).getByText('Pediste un cambio en Diseño: Textos')).toBeVisible();
    expect(within(portal()).getByText(/^Paso 7 de 20/)).toBeVisible();
  });

  it('pestañas con teclado y fases desplegables', async () => {
    await openPortal();
    tab('Tu parte').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('Lo que falta')).toHaveFocus();
    expect(tab('Lo que falta')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{End}');
    expect(tab('Actividad')).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(tab('Fases'));
    const design = within(panel()).getByRole('button', { name: /^Diseño/ });
    expect(design).toHaveAttribute('aria-expanded', 'true');
    expect(within(panel()).getByText('Bocetos de las pantallas')).toBeVisible();
    await userEvent.click(design);
    expect(design).toHaveAttribute('aria-expanded', 'false');
  });

  it('cambiar el tipo de proyecto y probar la versión funcional', async () => {
    await openPortal();
    await userEvent.click(within(portal()).getByRole('button', { name: 'App móvil' }));
    expect(within(portal()).getByRole('button', { name: 'App móvil' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(portal()).getByRole('heading', { level: 3 })).toHaveTextContent('App Lumen');
    await userEvent.click(within(panel()).getByRole('button', { name: 'Aprobar' }));
    fireEvent.change(timeline(), { target: { value: '14' } });
    expect(within(portal()).getByText('Versión funcional')).toBeVisible();
    const preview = within(portal()).getByRole('group', { name: 'Vista previa del producto: Lumen' });
    const book = within(preview).getByRole('button', { name: 'Reservar · Pilates' });
    await userEvent.click(book);
    expect(book).toHaveAttribute('aria-pressed', 'true');
    expect(within(preview).getByText('Reservada')).toBeVisible();
    expect(within(preview).getByText(/^Mis reservas/)).toHaveTextContent('Mis reservas 1');
  });

  it('simular el avance se detiene en la revisión final y luego termina publicado', async () => {
    await openPortal();
    await userEvent.click(within(panel()).getByRole('button', { name: 'Aprobar' }));
    await userEvent.click(tab('Hecho'));
    vi.useFakeTimers();
    fireEvent.click(within(portal()).getByRole('button', { name: 'Simular avance' }));
    for (let i = 0; i < 12; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1100);
      });
    }
    expect(timeline()).toHaveValue('16');
    expect(tab('Tu parte')).toHaveAttribute('aria-selected', 'true');
    expect(within(portal()).getByRole('button', { name: 'Simular avance' })).toBeVisible();
    fireEvent.click(within(panel()).getByRole('button', { name: 'Aprobar' }));
    for (let i = 0; i < 3; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1100);
      });
    }
    expect(timeline()).toHaveValue('18');
    expect(within(portal()).getByText('Proyecto publicado')).toBeVisible();
    expect(within(portal()).getAllByText('En línea').length).toBeGreaterThan(0);
  });

  it('en inglés', async () => {
    await openPortal('/en/servicios');
    expect(within(portal()).getByText('Sample project · simulated data')).toBeVisible();
    expect(tab('Your part')).toHaveAttribute('aria-selected', 'true');
    expect(within(portal()).getByRole('button', { name: 'Simulate progress' })).toBeVisible();
  });

  it('sin infracciones de accesibilidad (axe)', async () => {
    await openPortal();
    const first = await axe.run(portal(), { rules: { 'color-contrast': { enabled: false } } });
    expect(first.violations.map((v) => v.id)).toEqual([]);
    await userEvent.click(within(panel()).getByRole('button', { name: 'Aprobar' }));
    fireEvent.change(timeline(), { target: { value: '14' } });
    await userEvent.click(tab('Fases'));
    const second = await axe.run(portal(), { rules: { 'color-contrast': { enabled: false } } });
    expect(second.violations.map((v) => v.id)).toEqual([]);
  });
});
