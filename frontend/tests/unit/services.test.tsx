import { screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { NAV_ITEMS } from '../../src/app/navigation';
import { SERVICE_LEVELS, SERVICES, SERVICES_PATH } from '../../src/features/services/data/servicesCatalog';
import { SERVICES_TEXTS } from '../../src/features/services/texts';
import { renderApp } from '../renderApp';

const main = () => screen.getByRole('main');

/** Forma de un objeto de textos: claves y largo de las listas, sin los valores. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.length;
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

describe('Servicios · catálogo', () => {
  it('tres servicios con anclas únicas y tres niveles con textos en ambos idiomas', () => {
    expect(SERVICES.map((s) => s.id)).toEqual(['mobile', 'systems', 'web']);
    const anchors = SERVICES.map((s) => s.anchor);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const locale of ['es', 'en'] as const) {
      for (const { id } of SERVICES) {
        for (const level of SERVICE_LEVELS) {
          const texts = SERVICES_TEXTS[locale].services[id].levels[level];
          expect(texts.name.length).toBeGreaterThan(0);
          expect(texts.includes.length).toBeGreaterThanOrEqual(4);
        }
      }
    }
  });

  it('español e inglés tienen la misma forma', () => {
    expect(shape(SERVICES_TEXTS.en)).toEqual(shape(SERVICES_TEXTS.es));
  });

  it('no publica precios ni cifras de plazos', () => {
    const all = JSON.stringify(SERVICES_TEXTS);
    expect(all).not.toMatch(/\$|USD|CLP|UF\b|€/);
    expect(all).not.toMatch(/\d+\s*(días|semanas|meses|days|weeks|months)/i);
  });

  it('está en la navegación principal, después de Aplicaciones', () => {
    const ids = NAV_ITEMS.map((i) => i.id);
    expect(ids.indexOf('services')).toBe(ids.indexOf('apps') + 1);
    expect(NAV_ITEMS.find((i) => i.id === 'services')?.path).toBe(SERVICES_PATH);
  });
});

describe('Servicios · página', () => {
  it('muestra los tres servicios con sus niveles y lleva a Contacto', async () => {
    renderApp('/servicios');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Creamos la solución que tu proyecto necesita' }),
    ).toBeVisible();
    expect(document.title).toBe('Servicios | RONP Dev Studio');

    const overview = within(main()).getByRole('list', { name: 'Tipos de servicio' });
    expect(within(overview).getByRole('link', { name: /Aplicaciones móviles/ })).toHaveAttribute(
      'href',
      '#aplicaciones-moviles',
    );

    for (const name of ['Aplicaciones móviles', 'Sistemas a medida', 'Páginas web']) {
      expect(within(main()).getByRole('heading', { level: 2, name })).toBeVisible();
      const levels = within(main()).getByRole('list', { name: `Niveles de ${name}` });
      const cards = within(levels)
        .getAllByRole('listitem')
        .filter((li) => li.parentElement === levels);
      expect(cards).toHaveLength(3);
      expect(cards.map((c) => within(c).getByRole('heading', { level: 3 }).textContent)).toEqual([
        'Esencial',
        'Profesional',
        'Avanzado',
      ]);
      expect(within(cards[2]!).getByRole('img', { name: 'Nivel 3 de 3' })).toBeInTheDocument();
      expect(
        within(cards[0]!).getByRole('link', { name: `Cotizar este nivel: ${name} · Esencial` }),
      ).toHaveAttribute('href', '/contacto');
    }

    expect(
      within(main()).getByRole('heading', { level: 2, name: 'Tu proyecto, en vivo y paso a paso' }),
    ).toBeVisible();
    const nav = screen.getAllByRole('navigation', { name: 'Navegación principal' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Servicios' })).toHaveAttribute('aria-current', 'page');
  });

  it('en inglés', async () => {
    renderApp('/en/servicios');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'We build the solution your project needs' }),
    ).toBeVisible();
    expect(within(main()).getByRole('heading', { level: 2, name: 'Custom systems' })).toBeVisible();
    expect(within(main()).getAllByRole('link', { name: 'Request a quote' })[0]).toHaveAttribute(
      'href',
      '/en/contacto',
    );
  });

  it('sin infracciones de accesibilidad (axe)', async () => {
    renderApp('/servicios');
    await screen.findByRole('heading', { level: 1 });
    const result = await axe.run(main(), { rules: { 'color-contrast': { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});
