import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { niceScale } from '../../src/features/visits/visitCharts';
import { parseSummary, type VisitPayload } from '../../src/features/visits/visitsApi';
import {
  configureVisits,
  localDay,
  nextMark,
  readMark,
  recordVisit,
  sectionForPath,
  trackingAllowed,
  VISIT_STORAGE_KEY,
  visitFlags,
  visitStore,
} from '../../src/features/visits/visitTracking';
import { renderApp } from '../renderApp';

const DAY = '2026-12-29';
const NOW = new Date(2026, 11, 29, 10, 0, 0);

function summary(views = 12_345) {
  return {
    views,
    visitors: 310,
    today: { views: 42, visitors: 12 },
    since: '2026-12-01',
    sections: [
      { key: 'home', views: 600, visitors: 200 },
      { key: 'apps', views: 400, visitors: 90 },
      { key: 'skills', views: 234, visitors: 20 },
      { key: 'contact', views: 0, visitors: 0 },
    ],
    days: Array.from({ length: 14 }, (_, i) => ({
      date: `2026-12-${String(16 + i).padStart(2, '0')}`,
      views: i === 9 ? 90 : i * 3,
      visitors: i,
    })),
  };
}

describe('Visitas · lógica', () => {
  it('asigna cada ruta a su sección y no cuenta las rutas técnicas', () => {
    expect(sectionForPath('/')).toBe('home');
    expect(sectionForPath('/en')).toBe('home');
    expect(sectionForPath('/en/skills')).toBe('skills');
    expect(sectionForPath('/proyectos/ronp-dev-studio')).toBe('projects');
    expect(sectionForPath('/aplicaciones/diagramas-de-flujo')).toBe('apps');
    expect(sectionForPath('/tech-lab')).toBe('techLab');
    expect(sectionForPath('/estado')).toBeNull();
    expect(sectionForPath('/404')).toBeNull();
    expect(sectionForPath('/en/no-existe')).toBeNull();
  });

  it('decide visitante nuevo del día con una marca local que se reinicia cada día', () => {
    const empty = readMark(null, DAY);
    expect(visitFlags(empty, 'home')).toEqual({ newVisitorToday: true, newSectionVisitorToday: true });
    const afterHome = nextMark(empty, 'home');
    expect(visitFlags(afterHome, 'home')).toEqual({ newVisitorToday: false, newSectionVisitorToday: false });
    expect(visitFlags(afterHome, 'apps')).toEqual({ newVisitorToday: false, newSectionVisitorToday: true });

    const stored = JSON.stringify(nextMark(afterHome, 'apps'));
    expect(readMark(stored, DAY).sections).toEqual(['home', 'apps']);
    expect(readMark(stored, '2026-12-30').sections).toEqual([]); // nuevo día
    expect(readMark('{roto', DAY).sections).toEqual([]);
    expect(readMark('{"day":"2026-12-29","sections":[1,"home",null]}', DAY).sections).toEqual(['home']);
    expect(localDay(NOW)).toBe(DAY);
  });

  it('respeta No rastrear y Global Privacy Control', () => {
    expect(trackingAllowed({ doNotTrack: null })).toBe(true);
    expect(trackingAllowed({ doNotTrack: '1' })).toBe(false);
    expect(trackingAllowed({ globalPrivacyControl: true })).toBe(false);
    expect(trackingAllowed(undefined)).toBe(false);
  });

  it('envía solo la sección y dos booleanos, y guarda la marca antes de enviar', async () => {
    configureVisits({ enabled: true });
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    };
    const sent: VisitPayload[] = [];
    const send = (p: VisitPayload) => {
      sent.push(p);
      return Promise.resolve();
    };
    const deps = { now: NOW, storage, nav: { doNotTrack: null }, send };

    recordVisit('/skills', deps);
    recordVisit('/skills', deps);
    recordVisit('/en/contacto', deps);
    expect(recordVisit('/estado', deps)).toBeNull();
    expect(recordVisit('/', { ...deps, nav: { doNotTrack: '1' } })).toBeNull();
    await visitStore.settled();

    expect(sent).toEqual([
      { section: 'skills', newVisitorToday: true, newSectionVisitorToday: true },
      { section: 'skills', newVisitorToday: false, newSectionVisitorToday: false },
      { section: 'contact', newVisitorToday: false, newSectionVisitorToday: true },
    ]);
    expect(Object.keys(sent[0] ?? {}).sort()).toEqual([
      'newSectionVisitorToday',
      'newVisitorToday',
      'section',
    ]);
    expect(JSON.parse(store.get(VISIT_STORAGE_KEY) ?? '{}')).toEqual({
      day: DAY,
      sections: ['skills', 'contact'],
    });
    configureVisits({ enabled: false });
    expect(recordVisit('/skills', deps)).toBeNull();
  });

  it('valida la respuesta de la API y calcula una escala limpia', () => {
    expect(parseSummary(summary())?.sections).toHaveLength(4);
    expect(parseSummary({ ...summary(), views: -1 })).toBeNull();
    expect(parseSummary({ ...summary(), sections: [{ key: '<img>', views: 1, visitors: 1 }] })).toBeNull();
    expect(parseSummary({ ...summary(), days: [{ date: 'ayer', views: 1, visitors: 0 }] })).toBeNull();
    expect(parseSummary('hola')).toBeNull();
    expect(niceScale(90)).toEqual({ top: 100, ticks: [0, 50, 100] });
    expect(niceScale(3)).toEqual({ top: 4, ticks: [0, 2, 4] });
    expect(niceScale(0)).toEqual({ top: 1, ticks: [0, 1] });
  });
});

describe('Visitas · contador y detalle', { timeout: 30_000 }, () => {
  let posts: unknown[];

  beforeEach(() => {
    posts = [];
    localStorage.clear();
    configureVisits({ enabled: true });
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string, init?: RequestInit) => {
        if (init?.method === 'POST') {
          posts.push({ url, body: JSON.parse(init.body as string) as unknown });
          return Promise.resolve(new Response(null, { status: 204 }));
        }
        if (url.endsWith('/visits/summary')) {
          return Promise.resolve(
            new Response(JSON.stringify(summary()), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        return Promise.reject(new TypeError('sin red'));
      }),
    );
  });

  afterEach(() => {
    configureVisits({ enabled: false });
    vi.unstubAllGlobals();
  });

  it('registra la vista y muestra el total en el pie; el detalle abre en un modal accesible', async () => {
    renderApp('/skills');
    const footer = await screen.findByRole('contentinfo', undefined, { timeout: 10_000 });
    const counter = await within(footer).findByRole(
      'button',
      { name: /Visitas al sitio: 12\.345/ },
      { timeout: 10_000 },
    );
    expect(counter).toHaveTextContent('12.345 visitas');
    expect(counter).toHaveAttribute('aria-haspopup', 'dialog');
    expect(posts).toEqual([
      {
        url: '/api/v1/visits',
        body: { section: 'skills', newVisitorToday: true, newSectionVisitorToday: true },
      },
    ]);

    fireEvent.click(counter);
    const dialog = await screen.findByRole('dialog', { name: 'Visitas al sitio' });
    expect(dialog).toHaveAttribute('open');
    expect(within(dialog).getByText('Desde el 1 de diciembre de 2026')).toBeInTheDocument();
    expect(within(dialog).getByText('Visitas totales').nextElementSibling).toHaveTextContent('12.345');
    expect(within(dialog).getByText('Visitantes hoy').nextElementSibling).toHaveTextContent('12');

    const bars = within(dialog).getByRole('group', { name: 'Visitas por sección' });
    expect(
      within(bars)
        .getAllByRole('listitem')
        .map((li) => li.firstChild?.textContent),
    ).toEqual(['Inicio', 'Aplicaciones', 'Skills', 'Contacto']);
    // Teclado: la ayuda nombra la marca activa con sus dos cifras.
    act(() => {
      bars.focus();
    });
    fireEvent.keyDown(bars, { key: 'ArrowDown' });
    expect(within(bars).getByText('Aplicaciones: 400 visitas, 90 visitantes')).toBeInTheDocument();

    const days = within(dialog).getByRole('group', { name: 'Visitas por día, últimos 14 días' });
    act(() => {
      days.focus();
    });
    expect(within(days).getByText(/^Hoy · .*: 39 visitas, 13 visitantes$/)).toBeInTheDocument();
    fireEvent.keyDown(days, { key: 'Home' });
    expect(within(days).getByText(/: 0 visitas, 0 visitantes$/)).toBeInTheDocument();

    const tables = within(dialog).getAllByRole('table', { hidden: true });
    expect(tables).toHaveLength(2);
    expect(within(dialog).getByText(/no se guardan IP/)).toBeInTheDocument();

    const results = await axe.run(dialog, { rules: { 'color-contrast': { enabled: false } } });
    expect(results.violations.map((v) => v.id)).toEqual([]);

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(dialog).not.toHaveAttribute('open');
    expect(counter).toHaveAttribute('aria-expanded', 'false');
  });

  it('cuenta una visitante nueva por sección al navegar y en inglés usa sus textos', async () => {
    const { router } = renderApp('/en/aplicaciones');
    const footer = await screen.findByRole('contentinfo', undefined, { timeout: 10_000 });
    await within(footer).findByRole('button', { name: /Site visits: 12,345/ }, { timeout: 10_000 });
    await act(() => router.navigate('/en/aplicaciones?q=pdf'));
    await act(() => router.navigate('/en/servicios'));
    await waitFor(() => {
      expect(posts).toHaveLength(2);
    });
    expect(posts.map((p) => (p as { body: VisitPayload }).body)).toEqual([
      { section: 'apps', newVisitorToday: true, newSectionVisitorToday: true },
      { section: 'services', newVisitorToday: false, newSectionVisitorToday: true },
    ]);
    // El total del pie suma las vistas registradas después de leer el resumen.
    await within(footer).findByRole('button', { name: /Site visits: 12,346/ });
  });

  it('sin API el contador no aparece y la navegación sigue normal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new TypeError('sin red'))),
    );
    renderApp('/');
    await act(() => visitStore.settled());
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(
      within(screen.getByRole('contentinfo')).queryByRole('button', { name: /Visitas al sitio/ }),
    ).toBeNull();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
