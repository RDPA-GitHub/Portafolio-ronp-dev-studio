import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatMoney, parseAmount } from '../../src/features/apps/tools/unit-converter/lib/number';
import {
  convertCurrency,
  currencyCodes,
  sanitizeRates,
} from '../../src/features/apps/tools/unit-converter/lib/rates';
import { MAX_ROWS, parseDraft, toCsv } from '../../src/features/apps/tools/unit-converter/lib/sheet';
import {
  belowAbsoluteZero,
  CATEGORY_IDS,
  convertPhysical,
  DEFAULT_PAIR,
  UNITS,
} from '../../src/features/apps/tools/unit-converter/lib/units';
import { UNIT_CONVERTER_TEXTS } from '../../src/features/apps/tools/unit-converter/texts';
import { memoryProjectsApi } from '../fakeServices';
import { renderApp } from '../renderApp';

const PATH = '/aplicaciones/conversor-de-unidades';

const RATES = {
  base: 'USD',
  fetchedAt: '2026-12-29T15:00:00Z',
  stale: false,
  rates: { USD: 1, CLP: 950, EUR: 0.92, CLF: 0.025, UTM: 0.0142, ARS: 1000, JPY: 150 },
  sources: [
    {
      id: 'mindicador',
      name: 'mindicador.cl (Banco Central de Chile)',
      url: 'https://mindicador.cl',
      publishedAt: null,
      codes: [],
    },
    {
      id: 'exchangerate-api',
      name: 'ExchangeRate-API',
      url: 'https://www.exchangerate-api.com',
      publishedAt: null,
      codes: [],
    },
  ],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function mockRates(...responses: (() => Response | Promise<Response>)[]) {
  const queue = [...responses];
  return vi.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.endsWith('/api/v1/rates')) return Promise.reject(new Error(`inesperado: ${url}`));
    const next = queue.length > 1 ? queue.shift() : queue[0];
    return Promise.resolve(next ? next() : json(RATES));
  });
}

async function openApp() {
  const projectsApi = memoryProjectsApi();
  const view = renderApp(PATH, undefined, { user: true, projectsApi });
  await screen.findByRole('textbox', { name: 'Cantidad' }, { timeout: 20_000 });
  return { ...view, projectsApi };
}

const output = () => document.querySelector('output')!;

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ── Lógica ──────────────────────────────────────────────────────────────────────────────── */

describe('Conversor · unidades', () => {
  it('factores exactos y conversiones conocidas', () => {
    expect(convertPhysical('length', 1, 'mi', 'km')).toBe(1.609344);
    expect(convertPhysical('length', 1, 'ft', 'm')).toBe(0.3048);
    expect(convertPhysical('length', 12, 'in', 'ft')).toBe(1);
    expect(convertPhysical('mass', 1, 'lb', 'kg')).toBe(0.45359237);
    expect(convertPhysical('volume', 1, 'gal', 'l')).toBe(3.785411784);
    expect(convertPhysical('area', 1, 'ha', 'm2')).toBe(10_000);
    expect(convertPhysical('speed', 36, 'kmh', 'ms')).toBe(10);
    expect(convertPhysical('time', 2, 'h', 'min')).toBe(120);
    expect(convertPhysical('data', 1, 'GiB', 'MiB')).toBe(1024);
    expect(convertPhysical('data', 1, 'GB', 'MB')).toBe(1000);
    expect(convertPhysical('pressure', 1, 'atm', 'pa')).toBe(101_325);
    expect(convertPhysical('energy', 1, 'kwh', 'kj')).toBe(3600);
  });

  it('temperatura no lineal y cero absoluto', () => {
    expect(convertPhysical('temperature', 100, 'c', 'f')).toBe(212);
    expect(convertPhysical('temperature', -40, 'c', 'f')).toBe(-40);
    expect(convertPhysical('temperature', 0, 'c', 'k')).toBe(273.15);
    expect(convertPhysical('temperature', 32, 'f', 'c')).toBe(0);
    expect(belowAbsoluteZero(-274, 'c')).toBe(true);
    expect(belowAbsoluteZero(-273.15, 'c')).toBe(false);
    expect(belowAbsoluteZero(-1, 'k')).toBe(true);
  });

  it('ida y vuelta sin ruido binario; unidades desconocidas dan null', () => {
    for (const category of CATEGORY_IDS) {
      if (category === 'currency') continue;
      for (const a of UNITS[category]) {
        for (const b of UNITS[category]) {
          const there = convertPhysical(category, 123.456, a.id, b.id)!;
          expect(convertPhysical(category, there, b.id, a.id)).toBeCloseTo(123.456, 6);
        }
      }
    }
    expect(convertPhysical('length', 1, 'm', 'kg')).toBeNull();
    expect(convertPhysical('length', Number.NaN, 'm', 'km')).toBeNull();
  });

  it('cada categoría tiene su par inicial y nombres en ambos idiomas', () => {
    for (const category of CATEGORY_IDS) {
      for (const locale of ['es', 'en'] as const) {
        const tx = UNIT_CONVERTER_TEXTS[locale];
        expect(tx.categories[category]).toBeTruthy();
        if (category === 'currency') continue;
        for (const unit of UNITS[category]) expect(tx.units[category][unit.id]).toBeTruthy();
        for (const id of DEFAULT_PAIR[category]) expect(UNITS[category].some((u) => u.id === id)).toBe(true);
      }
    }
  });
});

describe('Conversor · números', () => {
  it('coma o punto decimal, miles y signos', () => {
    expect(parseAmount('12,5', 'es')).toBe(12.5);
    expect(parseAmount('12.5', 'es')).toBe(12.5);
    expect(parseAmount('1.500', 'es')).toBe(1500);
    expect(parseAmount('1.500', 'en')).toBe(1.5);
    expect(parseAmount('1,500', 'en')).toBe(1500);
    expect(parseAmount('1,5', 'en')).toBe(1.5);
    expect(parseAmount('1.250,75', 'es')).toBe(1250.75);
    expect(parseAmount('1,250.75', 'es')).toBe(1250.75);
    expect(parseAmount('1.000.000', 'es')).toBe(1_000_000);
    expect(parseAmount(' 2 500 ', 'es')).toBe(2500);
    expect(parseAmount('-40', 'es')).toBe(-40);
    expect(parseAmount(',5', 'es')).toBe(0.5);
    expect(parseAmount('0.500', 'es')).toBe(0.5);
  });

  it('rechaza texto, notación científica, separadores mal puestos y extremos', () => {
    for (const bad of [
      '',
      'abc',
      '1e5',
      '12a',
      '1.2.3,4,5',
      '1.00.0',
      '--1',
      '1-2',
      '9'.repeat(20),
      'Infinity',
    ]) {
      expect(parseAmount(bad, 'es')).toBeNull();
    }
  });

  it('montos con el formato de cada moneda; UTM con su código', () => {
    expect(formatMoney(950, 'CLP', 'es').replace(/\s/g, ' ')).toBe('CLP 950');
    expect(formatMoney(1.5, 'USD', 'en')).toMatch(/USD\s1\.50/);
    expect(formatMoney(2, 'UTM', 'es')).toBe('2 UTM');
    expect(formatMoney(0.01400057691, 'UTM', 'es')).toBe('0,0140006 UTM');
    // 1 CLP en USD no queda en 0,00.
    expect(formatMoney(0.00105, 'USD', 'es')).toMatch(/0,00105/);
  });
});

describe('Conversor · tasas', () => {
  it('valida la respuesta: códigos de 3 letras, tasas positivas, solo enlaces https', () => {
    const rates = sanitizeRates({
      ...RATES,
      rates: { CLP: 950, eur: 1, XXXX: 2, BAD: -1, NAN: 'x', ZZZ: Number.POSITIVE_INFINITY },
      sources: [...RATES.sources, { id: 'x', name: 'Mala', url: 'javascript:alert(1)' }],
    })!;
    expect(rates.perUsd).toEqual({ CLP: 950, USD: 1 });
    expect(rates.sources.map((s) => s.id)).toEqual(['mindicador', 'exchangerate-api']);
    expect(sanitizeRates({ ...RATES, base: 'EUR' })).toBeNull();
    expect(sanitizeRates({ ...RATES, fetchedAt: 'ayer' })).toBeNull();
    expect(sanitizeRates(null)).toBeNull();
  });

  it('convierte pasando por el dólar y ordena las monedas', () => {
    const rates = sanitizeRates(RATES)!;
    expect(convertCurrency(rates, 1, 'USD', 'CLP')).toBe(950);
    expect(convertCurrency(rates, 950, 'CLP', 'EUR')).toBe(0.92);
    expect(convertCurrency(rates, 1, 'CLF', 'CLP')).toBe(38_000);
    expect(convertCurrency(rates, 1, 'USD', 'XYZ')).toBeNull();
    const own = UNIT_CONVERTER_TEXTS.es.currencyNames;
    expect(currencyCodes(rates, 'es', own).popular).toEqual([
      'CLP',
      'USD',
      'EUR',
      'CLF',
      'UTM',
      'ARS',
      'JPY',
    ]);
  });
});

describe('Conversor · hoja guardada', () => {
  const row = {
    id: 'a1',
    category: 'length',
    amount: 1,
    from: 'm',
    to: 'ft',
    result: 3.28084,
    ratesAt: null,
  };

  it('descarta filas manipuladas y valores fuera de rango', () => {
    const draft = parseDraft(
      {
        name: '  Mi hoja  ',
        category: 'length',
        amountText: '5',
        from: 'km',
        to: 'mi',
        rows: [
          row,
          { ...row, id: 'b', from: 'kg' },
          { ...row, id: 'c', category: 'magia' },
          { ...row, id: 'd', amount: 1e20 },
          { ...row, id: 'e', result: 'x' },
          {
            ...row,
            id: '<script>',
            category: 'currency',
            from: 'USD',
            to: 'CLP',
            ratesAt: '2026-12-29T15:00:00Z',
          },
          row,
        ],
      },
      'Hoja',
    )!;
    expect(draft.name).toBe('Mi hoja');
    expect(draft.rows.map((r) => r.id)).toEqual(['a1', 'fila-5', 'fila-2-a1']);
    expect(draft.rows[1]?.ratesAt).toBe('2026-12-29T15:00:00Z');
  });

  it('unidades inválidas vuelven al par inicial; un tope de filas', () => {
    const draft = parseDraft(
      { category: 'mass', from: 'zz', to: 'kg', rows: Array.from({ length: MAX_ROWS + 20 }, () => row) },
      'Hoja',
    )!;
    expect([draft.from, draft.to]).toEqual(['kg', 'kg']);
    expect(draft.rows).toHaveLength(MAX_ROWS);
    expect(draft.name).toBe('Hoja');
    expect(parseDraft({ nada: 1 }, 'Hoja')).toBeNull();
    expect(parseDraft('texto', 'Hoja')).toBeNull();
  });

  it('el CSV usa punto y coma, BOM y neutraliza fórmulas', () => {
    const csv = toCsv(
      ['A', 'B'],
      [
        ['=SUMA(1)', '1;2'],
        ['-3', '@x'],
      ],
    );
    expect(csv.startsWith('\ufeffA;B\r\n')).toBe(true);
    expect(csv).toContain('\'=SUMA(1);"1;2"');
    expect(csv).toContain("-3;'@x");
  });
});

/* ── Interfaz ────────────────────────────────────────────────────────────────────────────── */

describe('Conversor · interfaz', { timeout: 60_000 }, () => {
  it('sin sesión está bloqueado y no pide tasas', async () => {
    const fetchSpy = mockRates();
    renderApp(PATH);
    expect(await screen.findByRole('heading', { name: 'Ingresa para usar esta aplicación' })).toBeVisible();
    expect(screen.queryByRole('textbox', { name: 'Cantidad' })).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('monedas: dólar a peso con fuentes, intercambio y equivalencias', async () => {
    const user = userEvent.setup();
    mockRates();
    await openApp();
    expect(screen.getByRole('heading', { level: 1, name: 'Conversor de unidades y monedas' })).toBeVisible();
    await waitFor(() => {
      expect(output()).toHaveTextContent(/CLP\s950/);
    });
    expect(screen.getByText(/1 USD = CLP\s950/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'mindicador.cl (Banco Central de Chile)' })).toHaveAttribute(
      'rel',
      'noopener noreferrer',
    );
    expect(screen.getByText(/no son una cotización/)).toBeVisible();

    const amount = screen.getByRole('textbox', { name: 'Cantidad' });
    await user.clear(amount);
    await user.type(amount, '1.500');
    expect(output()).toHaveTextContent(/CLP\s1\.425\.000/);

    await user.click(screen.getByRole('button', { name: 'Intercambiar unidades' }));
    expect(screen.getByRole('combobox', { name: 'De' })).toHaveValue('CLP');
    expect(screen.getByRole('combobox', { name: 'A' })).toHaveValue('USD');
    expect(output()).toHaveTextContent(/USD\s1,58$/);

    // Elegir una equivalencia la deja como destino.
    const eq = screen.getByRole('region', { name: /Equivalencias de CLP/ });
    await user.click(within(eq).getByRole('button', { name: /Unidad de Fomento/ }));
    expect(screen.getByRole('combobox', { name: 'A' })).toHaveValue('CLF');
  });

  it('unidades: temperatura, número inválido y cero absoluto', async () => {
    const user = userEvent.setup();
    mockRates();
    await openApp();
    await user.click(screen.getByRole('button', { name: 'Temperatura' }));
    expect(screen.getByRole('button', { name: 'Temperatura' })).toHaveAttribute('aria-pressed', 'true');
    const amount = screen.getByRole('textbox', { name: 'Cantidad' });
    await user.clear(amount);
    await user.type(amount, '100');
    expect(output()).toHaveTextContent('212 °F');
    await user.clear(amount);
    await user.type(amount, 'doce');
    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/Escribe un número válido/)).toBeVisible();
    expect(output()).toHaveTextContent('—');
    await user.clear(amount);
    await user.type(amount, '-300');
    expect(screen.getByText(/bajo el cero absoluto/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Anotar en la hoja' })).toBeDisabled();
  });

  it('la hoja se arma, se guarda en el historial personal y se reabre', async () => {
    const user = userEvent.setup();
    mockRates();
    const { projectsApi } = await openApp();
    await waitFor(() => {
      expect(output()).toHaveTextContent(/CLP\s950/);
    });
    await user.click(screen.getByRole('button', { name: 'Anotar en la hoja' }));
    await user.click(screen.getByRole('button', { name: 'Longitud' }));
    await user.click(screen.getByRole('button', { name: 'Anotar en la hoja' }));
    const table = screen.getByRole('table', { name: /Conversiones anotadas · 2 conversiones/ });
    expect(within(table).getByText(/USD\s1(,00)?$/)).toBeVisible();
    expect(within(table).getByText('3,280839895 ft')).toBeVisible();
    expect(within(table).getByText(/Tasas del/)).toBeVisible();
    // Anotar no guarda nada por sí solo.
    expect(await projectsApi.list('unitConverter')).toHaveLength(0);

    const name = screen.getByRole('textbox', { name: 'Nombre de la hoja' });
    await user.clear(name);
    await user.type(name, 'Viaje a Europa');
    await user.click(screen.getByRole('button', { name: 'Guardar en mi historial' }));
    await screen.findByText(/^Guardado /);
    const [saved] = projectsApi.saved();
    expect(saved).toMatchObject({ name: 'Viaje a Europa', content: { category: 'length' } });
    expect((saved?.content.rows as unknown[]).length).toBe(2);

    await user.click(within(table).getByRole('button', { name: /Quitar 1 m = 3,280839895 ft/ }));
    expect(screen.getByRole('table', { name: /1 conversión$/ })).toBeVisible();
  });

  it('si las tasas fallan, las unidades siguen funcionando y se puede reintentar', async () => {
    const user = userEvent.setup();
    const unavailable = () => json({ title: 'Tasas no disponibles', code: 'rates-unavailable' }, 503);
    // Primer intento + reintento automático fallan; el reintento manual trae las tasas.
    const fetchSpy = mockRates(unavailable, unavailable, () => json(RATES));
    await openApp();
    const alert = await screen.findByRole('alert', undefined, { timeout: 5000 });
    expect(alert).toHaveTextContent('No se pudieron cargar las tasas');
    expect(screen.getByRole('button', { name: 'Anotar en la hoja' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Peso' }));
    expect(output()).toHaveTextContent('2,204622622 lb');
    await user.click(screen.getByRole('button', { name: 'Monedas' }));
    await user.click(within(screen.getByRole('alert')).getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => {
      expect(output()).toHaveTextContent(/CLP\s950/);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(3);
  });

  it('un primer fallo de las tasas se reintenta solo, sin mostrar error', async () => {
    const fetchSpy = mockRates(
      () => json({ code: 'rates-unavailable' }, 503),
      () => json(RATES),
    );
    await openApp();
    await waitFor(
      () => {
        expect(output()).toHaveTextContent(/CLP\s950/);
      },
      { timeout: 5000 },
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('en inglés usa sus textos', async () => {
    mockRates();
    renderApp('/en/aplicaciones/conversor-de-unidades', undefined, { user: true });
    expect(await screen.findByRole('textbox', { name: 'Amount' }, { timeout: 20_000 })).toHaveValue('1');
    expect(screen.getByRole('button', { name: 'Temperature' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Conversion sheet' })).toBeVisible();
  });

  it('axe-core sin infracciones', async () => {
    const user = userEvent.setup();
    mockRates();
    await openApp();
    await waitFor(() => {
      expect(output()).toHaveTextContent(/CLP\s950/);
    });
    await user.click(screen.getByRole('button', { name: 'Anotar en la hoja' }));
    await act(async () => {
      const rules = {
        'color-contrast': { enabled: false },
        'label-content-name-mismatch': { enabled: true },
      };
      expect((await axe.run(document.body, { rules })).violations.map((v) => v.id)).toEqual([]);
    });
  });
});
