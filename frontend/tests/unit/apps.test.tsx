import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NAV_ITEMS } from '../../src/app/navigation';
import { matchesSearch, normalizeSearch } from '../../src/features/apps/data/appSearch';
import { APPS_PATH, USEFUL_APPS } from '../../src/features/apps/data/appsRegistry';
import { parseDraft } from '../../src/features/apps/tools/markdown-pdf/lib/draft';
import {
  countText,
  documentTitle,
  expandPageBreaks,
  fileName,
  renderMarkdown,
} from '../../src/features/apps/tools/markdown-pdf/lib/markdown';
import { MARKDOWN_PDF_TEXTS } from '../../src/features/apps/tools/markdown-pdf/texts';
import { messages } from '../../src/i18n/config';
import { renderApp } from '../renderApp';

const main = () => screen.getByRole('main');

async function openTool(path = '/aplicaciones/markdown-a-pdf') {
  const view = renderApp(path, undefined, { user: true });
  await screen.findByRole('textbox', { name: /Texto en Markdown|Markdown text/ });
  return view;
}

const preview = () => screen.getByRole('region', { name: 'Vista previa del documento' });

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/* ── Catálogo ───────────────────────────────────────────────────────────────────────────── */

describe('Aplicaciones · catálogo', () => {
  it('slugs únicos y válidos, con nombre y resumen en ambos idiomas', () => {
    const slugs = USEFUL_APPS.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const app of USEFUL_APPS) {
      expect(app.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      for (const locale of ['es', 'en'] as const) {
        expect(messages[locale].apps.items[app.id].name.length).toBeGreaterThan(0);
        expect(messages[locale].apps.items[app.id].summary.length).toBeGreaterThan(0);
      }
    }
  });

  it('la zona está en la navegación principal, después de Proyectos', () => {
    const ids = NAV_ITEMS.map((i) => i.id);
    expect(ids.indexOf('apps')).toBe(ids.indexOf('projects') + 1);
    expect(NAV_ITEMS.find((i) => i.id === 'apps')?.path).toBe(APPS_PATH);
  });

  it('la página lista las aplicaciones con su enlace, en español e inglés', async () => {
    renderApp('/aplicaciones', undefined, { user: true });
    expect(await screen.findByRole('heading', { level: 1, name: 'Aplicaciones útiles' })).toBeVisible();
    expect(document.title).toBe('Aplicaciones útiles | RONP Dev Studio');
    const list = within(main()).getByRole('list', { name: 'Aplicaciones disponibles' });
    expect(within(list).getByRole('heading', { level: 2, name: 'Markdown a PDF' })).toBeVisible();
    expect(within(list).getByRole('heading', { level: 2, name: 'Diagramas de flujo' })).toBeVisible();
    expect(
      within(list).getByRole('heading', { level: 2, name: 'Conversor de unidades y monedas' }),
    ).toBeVisible();
    expect(within(list).getByRole('heading', { level: 2, name: 'Modelado 3D paramétrico' })).toBeVisible();
    expect(
      within(list)
        .getAllByRole('link', { name: 'Abrir aplicación' })
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/aplicaciones/markdown-a-pdf',
      '/aplicaciones/diagramas-de-flujo',
      '/aplicaciones/conversor-de-unidades',
      '/aplicaciones/modelado-3d',
    ]);
    const nav = screen.getAllByRole('navigation', { name: 'Navegación principal' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Aplicaciones' })).toHaveAttribute('aria-current', 'page');
  });

  it('sin sesión, las aplicaciones aparecen bloqueadas y llevan a ingresar', async () => {
    renderApp('/aplicaciones');
    expect(await screen.findByText(messages.es.apps.locked.banner)).toBeVisible();
    const list = within(main()).getByRole('list', { name: 'Aplicaciones disponibles' });
    expect(within(list).getAllByText('Requiere cuenta')).toHaveLength(USEFUL_APPS.length);
    expect(
      within(list)
        .getAllByRole('link', { name: 'Ingresar para abrir' })
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      `/cuenta/ingresar?volver=${encodeURIComponent('/aplicaciones/markdown-a-pdf')}`,
      `/cuenta/ingresar?volver=${encodeURIComponent('/aplicaciones/diagramas-de-flujo')}`,
      `/cuenta/ingresar?volver=${encodeURIComponent('/aplicaciones/conversor-de-unidades')}`,
      `/cuenta/ingresar?volver=${encodeURIComponent('/aplicaciones/modelado-3d')}`,
    ]);
  });

  it('en inglés', async () => {
    renderApp('/en/aplicaciones', undefined, { user: true });
    expect(await screen.findByRole('heading', { level: 1, name: 'Useful apps' })).toBeVisible();
    expect(
      within(main())
        .getAllByRole('link', { name: 'Open app' })
        .map((link) => link.getAttribute('href')),
    ).toEqual([
      '/en/aplicaciones/markdown-a-pdf',
      '/en/aplicaciones/diagramas-de-flujo',
      '/en/aplicaciones/conversor-de-unidades',
      '/en/aplicaciones/modelado-3d',
    ]);
  });

  it('un slug desconocido muestra la página 404', async () => {
    renderApp('/aplicaciones/no-existe');
    expect(await screen.findByRole('heading', { level: 1, name: /no encontrada|no existe/i })).toBeVisible();
  });
});

/* ── Buscador del catálogo ──────────────────────────────────────────────────────────────── */

describe('Aplicaciones · buscador', () => {
  const cards = () =>
    within(within(main()).getByRole('list', { name: 'Aplicaciones disponibles' }))
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
  const count = () => within(screen.getByRole('search')).getByRole('status');

  it('normaliza tildes y mayúsculas, y exige todas las palabras', () => {
    expect(normalizeSearch('  Diagráma ÑANDÚ ')).toBe('diagrama nandu');
    expect(matchesSearch('Diagramas de flujo · PDF', 'diagrama pdf')).toBe(true);
    expect(matchesSearch('Diagramas de flujo · PDF', 'pdf flujo')).toBe(true);
    expect(matchesSearch('Diagramas de flujo', 'diagrama markdown')).toBe(false);
    expect(matchesSearch('Cualquier cosa', '   ')).toBe(true);
  });

  it('filtra mientras se escribe (sin tildes) y se limpia con Escape', async () => {
    const user = userEvent.setup();
    renderApp('/aplicaciones');
    const input = await screen.findByRole('searchbox', { name: 'Buscar aplicaciones' });
    expect(count()).toHaveTextContent('4 aplicaciones disponibles');
    await user.type(input, 'diagráma');
    expect(cards()).toEqual(['Diagramas de flujo']);
    expect(count()).toHaveTextContent('1 de 4 aplicaciones');
    await user.clear(input);
    await user.type(input, 'pdf');
    expect(cards()).toEqual(['Markdown a PDF', 'Diagramas de flujo', 'Modelado 3D paramétrico']);
    expect(count()).toHaveTextContent('3 de 4 aplicaciones');
    await user.clear(input);
    await user.type(input, 'impresion 3d stl');
    expect(cards()).toEqual(['Modelado 3D paramétrico']);
    await user.clear(input);
    await user.type(input, 'dólar uf');
    expect(cards()).toEqual(['Conversor de unidades y monedas']);
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
  });

  it('sin resultados muestra un aviso y vuelve a todas', async () => {
    const user = userEvent.setup();
    renderApp('/aplicaciones?q=zzz');
    expect(await screen.findByText('Ninguna aplicación coincide con «zzz».')).toBeVisible();
    expect(within(main()).queryByRole('list', { name: 'Aplicaciones disponibles' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Ver todas las aplicaciones' }));
    expect(cards()).toHaveLength(4);
    expect(screen.getByRole('searchbox', { name: 'Buscar aplicaciones' })).toHaveFocus();
    await user.type(screen.getByRole('searchbox', { name: 'Buscar aplicaciones' }), 'md');
    await user.click(screen.getByRole('button', { name: 'Borrar búsqueda' }));
    expect(cards()).toHaveLength(4);
  });

  it('en inglés, con palabras clave propias', async () => {
    renderApp('/en/aplicaciones?q=flowchart');
    await screen.findByRole('searchbox', { name: 'Search apps' });
    expect(
      within(main())
        .getAllByRole('heading', { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(['Flowcharts']);
    expect(within(screen.getByRole('search')).getByRole('status')).toHaveTextContent('1 of 4 apps');
  });
});

/* ── Markdown a PDF: lógica ─────────────────────────────────────────────────────────────── */

describe('Markdown a PDF · conversión', () => {
  it('convierte GFM: encabezados, tablas, listas de tareas, código', () => {
    const html = renderMarkdown(
      '# Hola\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] hecho\n\n```js\nx()\n```',
    );
    expect(html).toContain('<h1>Hola</h1>');
    expect(html).toContain('<table>');
    expect(html).toContain('<span data-task="done">☑</span>');
    expect(html).toContain('<pre><code class="language-js">');
  });

  it('sanea el HTML: sin scripts, manejadores, javascript:, estilos ni iframes', () => {
    const html = renderMarkdown(
      [
        '<script>alert(1)</script>',
        '<img src="x" onerror="alert(2)">',
        '[clic](javascript:alert(3))',
        '<a href="javascript:alert(4)">a</a>',
        '<p style="position:fixed">s</p>',
        '<iframe src="https://example.com"></iframe>',
        '<form action="/x"><input name="clave"></form>',
      ].join('\n\n'),
    );
    expect(html).not.toMatch(/<script|onerror|javascript:|style=|<iframe|<form/i);
  });

  it('los enlaces se abren en otra pestaña con rel seguro', () => {
    const html = renderMarkdown('[sitio](https://example.com)');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('\\newpage es salto de página, salvo dentro de un bloque de código', () => {
    expect(expandPageBreaks('a\n\\newpage\nb')).toContain('data-page-break');
    expect(expandPageBreaks('```\n\\newpage\n```')).not.toContain('data-page-break');
    expect(expandPageBreaks('````\n```\n\\newpage\n````\n\\newpage')).toMatch(
      /^````\n```\n\\newpage\n````\n\n<div data-page-break/,
    );
    expect(renderMarkdown('a\n\n\\newpage\n\nb')).toContain('data-page-break=""');
  });

  it('título del documento y nombre de archivo seguros', () => {
    expect(documentTitle('texto\n\n# **Informe** (borrador) de [ventas](https://x.y)\n', 'Doc')).toBe(
      'Informe (borrador) de ventas',
    );
    expect(documentTitle('## sin h1', 'Documento')).toBe('Documento');
    expect(fileName('Informe Año 2026: ¿listo?', 'md')).toBe('informe-ano-2026-listo.md');
    expect(fileName('***', 'md')).toBe('documento.md');
    expect(countText('  hola   mundo \n')).toEqual({ words: 2, characters: 16 });
    expect(countText('   ').words).toBe(0);
  });

  it('el documento guardado se valida: valores manipulados se descartan', () => {
    expect(parseDraft('no')).toBeNull();
    expect(parseDraft({ source: 42 })).toBeNull();
    const draft = parseDraft({ source: '# Hola', options: { size: 'a0', margins: 'narrow', font: '<x>' } });
    expect(draft).toEqual({ source: '# Hola', options: { size: 'a4', margins: 'narrow', font: 'sans' } });
  });

  it('textos de la aplicación completos en ambos idiomas', () => {
    const keys = (o: object) => Object.keys(o).sort();
    expect(keys(MARKDOWN_PDF_TEXTS.en)).toEqual(keys(MARKDOWN_PDF_TEXTS.es));
    expect(MARKDOWN_PDF_TEXTS.en.guide).toHaveLength(MARKDOWN_PDF_TEXTS.es.guide.length);
  });
});

/* ── Markdown a PDF: página ─────────────────────────────────────────────────────────────── */

// Pruebas de interfaz completas: más margen en equipos cargados (el Folio comparte CPU).
describe('Markdown a PDF · página', { timeout: 60_000 }, () => {
  it('abre con el ejemplo, un h1 y la vista previa del documento', async () => {
    await openTool();
    // Un h1 de la página fuera de la vista previa (el documento tiene su propio título).
    const outside = screen
      .getAllByRole('heading', { level: 1 })
      .filter((h) => !preview().contains(h))
      .map((h) => h.textContent);
    expect(outside).toEqual(['Markdown a PDF']);
    expect(document.title).toBe('Markdown a PDF · Aplicaciones · RONP Dev Studio');
    expect(within(preview()).getByRole('heading', { name: 'Informe de ejemplo' })).toBeVisible();
    expect(within(preview()).getByRole('table')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Todas las aplicaciones' })).toHaveAttribute(
      'href',
      '/aplicaciones',
    );
  });

  it('escribir actualiza la vista previa; solo «Guardar» lo deja en el historial personal', async () => {
    const user = userEvent.setup();
    const { projectsApi } = await openTool();
    const editor = screen.getByRole('textbox', { name: 'Texto en Markdown' });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(editor).toHaveValue('');
    expect(within(preview()).getByText('La vista previa aparece aquí mientras escribes.')).toBeVisible();
    await user.type(editor, '# Mi nota{enter}{enter}Hola **mundo**');
    expect(await within(preview()).findByRole('heading', { name: 'Mi nota' })).toBeVisible();
    expect(within(preview()).getByText('mundo').tagName).toBe('STRONG');
    expect(screen.getByText('4 palabras · 25 caracteres')).toBeInTheDocument();
    expect(await projectsApi.list('markdownPdf')).toHaveLength(0);
    expect(localStorage.length).toBe(0);
    await user.click(screen.getByRole('button', { name: 'Guardar en mi historial' }));
    await screen.findByText(/^Guardado /);
    const [saved] = await projectsApi.list('markdownPdf');
    expect(saved).toMatchObject({ name: 'Mi nota', version: 1 });
    expect((await projectsApi.get('markdownPdf', saved!.id)).content).toMatchObject({
      source: '# Mi nota\n\nHola **mundo**',
      options: { size: 'a4' },
    });

    // «Mis documentos» lista solo lo guardado; un documento nuevo empieza vacío y sin guardar.
    await user.click(screen.getByRole('button', { name: 'Nuevo' }));
    expect(editor).toHaveValue('');
    expect(screen.getByText('Nuevo · sin guardar')).toBeVisible();
    await user.click(screen.getByRole('button', { name: /Mis documentos/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Mis documentos' });
    await user.click(within(dialog).getByRole('button', { name: 'Abrir «Mi nota»' }));
    await waitFor(() => {
      expect(editor).toHaveValue('# Mi nota\n\nHola **mundo**');
    });
  });

  it('no reemplaza el texto si el usuario cancela', async () => {
    const user = userEvent.setup();
    await openTool();
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    expect(screen.getByRole('textbox', { name: 'Texto en Markdown' })).not.toHaveValue('');
  });

  it('abre un archivo .md y rechaza otros tipos o archivos demasiado grandes', async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { container } = await openTool();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const input = container.ownerDocument.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(input, new File(['# Desde archivo'], 'nota.md', { type: 'text/markdown' }));
    expect(await screen.findByText('Archivo «nota.md» abierto.')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Texto en Markdown' })).toHaveValue('# Desde archivo');
    await user.upload(input, new File(['x'], 'foto.png', { type: 'image/png' }));
    expect(await screen.findByText(/Solo se pueden abrir archivos de texto Markdown/)).toBeInTheDocument();
    const big = new File(['x'], 'grande.md');
    Object.defineProperty(big, 'size', { value: 3 * 1024 * 1024 });
    await user.upload(input, big);
    expect(await screen.findByText('El archivo supera el máximo de 900 KB.')).toBeInTheDocument();
  });

  it('exportar abre el diálogo de impresión con el documento y el título como nombre', async () => {
    const user = userEvent.setup();
    await openTool();
    const pageTitle = document.title;
    let printed: { title: string; root: Element | null } | null = null;
    const print = vi.spyOn(window, 'print').mockImplementation(() => {
      act(() => {
        window.dispatchEvent(new Event('beforeprint'));
      });
      printed = { title: document.title, root: document.querySelector('[data-print-root]') };
      act(() => {
        window.dispatchEvent(new Event('afterprint'));
      });
    });
    await user.selectOptions(screen.getByRole('combobox', { name: 'Tamaño' }), 'letter');
    await user.click(screen.getByRole('button', { name: 'Exportar a PDF' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(printed!.title).toBe('Informe de ejemplo');
    expect(printed!.root).toHaveAttribute('data-page', 'letter-normal');
    expect(printed!.root?.textContent).toContain('Segunda página');
    // Al terminar se restaura el título y se retira el documento de impresión.
    expect(document.title).toBe(pageTitle);
    expect(document.querySelector('[data-print-root]')).toBeNull();
  });

  it('en inglés usa sus textos y su ejemplo', async () => {
    await openTool('/en/aplicaciones/markdown-a-pdf');
    expect(screen.getByRole('heading', { level: 1, name: 'Markdown to PDF' })).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'Document preview' })).getByRole('heading', {
        name: 'Sample report',
      }),
    ).toBeVisible();
  });

  it('axe-core sin infracciones en el catálogo y en la aplicación', { timeout: 30_000 }, async () => {
    const rules = { 'color-contrast': { enabled: false }, 'label-content-name-mismatch': { enabled: true } };
    const hub = renderApp('/aplicaciones');
    await screen.findByRole('heading', { level: 1 });
    expect((await axe.run(document.body, { rules })).violations.map((v) => v.id)).toEqual([]);
    hub.unmount();
    await openTool();
    fireEvent.click(screen.getByText('Guía rápida de Markdown'));
    expect((await axe.run(document.body, { rules })).violations.map((v) => v.id)).toEqual([]);
  });
});
