import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  blankDocument,
  historyReducer,
  initHistory,
  parseDocument,
} from '../../src/features/apps/tools/cad-3d/lib/document';
import {
  drawingPdf,
  layoutDrawing,
  type DrawingInput,
} from '../../src/features/apps/tools/cad-3d/lib/drawing';
import {
  placementMatrix,
  to3mf,
  toCsv,
  toObj,
  toStl,
  transformPoint,
} from '../../src/features/apps/tools/cad-3d/lib/exporters';
import { newFeature } from '../../src/features/apps/tools/cad-3d/lib/model';
import { evaluateExpression, formatNumber } from '../../src/features/apps/tools/cad-3d/lib/numbers';
import { TEMPLATE_IDS, templateDocument } from '../../src/features/apps/tools/cad-3d/lib/templates';
import { CAD_TEXTS } from '../../src/features/apps/tools/cad-3d/texts';
import { MANUAL_EN } from '../../src/features/apps/tools/cad-3d/manual/content.en';
import { MANUAL_ES } from '../../src/features/apps/tools/cad-3d/manual/content.es';
import { memoryProjectsApi } from '../fakeServices';
import { renderApp } from '../renderApp';

const PATH = '/aplicaciones/modelado-3d';
const es = CAD_TEXTS.es;
const names = {
  part: es.partName,
  kinds: es.kinds,
  templates: es.templates.items,
  parts: es.names,
  rib: es.names.rib,
  hub: es.names.hub,
  bore: es.names.bore,
};

/* Cubo unitario indexado (12 triángulos). */
const CUBE = {
  vertices: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1]),
  triangles: new Uint32Array([
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4,
    7,
  ]),
};

describe('Modelado 3D · documento e historial', () => {
  it('las textos en inglés tienen las mismas claves', () => {
    const keys = (o: object): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        v && typeof v === 'object' ? keys(v as object).map((s) => `${k}.${s}`) : [k],
      );
    expect(keys(CAD_TEXTS.en).sort()).toEqual(keys(es).sort());
  });

  it('todas las plantillas producen documentos válidos que sobreviven a guardar y abrir', () => {
    for (const id of TEMPLATE_IDS) {
      const doc = templateDocument(id, names);
      const back = parseDocument(JSON.parse(JSON.stringify(doc)), 'x');
      expect(back, id).not.toBeNull();
      expect(back!.parts.length).toBe(doc.parts.length);
      expect(back!.instances.length).toBe(doc.instances.length);
    }
    const gearbox = templateDocument('gearbox', names);
    expect(gearbox.instances.filter((i) => i.motion.type === 'rotate')).toHaveLength(4);
  });

  it('rechaza archivos que no son modelos y sanea valores fuera de rango', () => {
    expect(parseDocument(null, 'x')).toBeNull();
    expect(parseDocument({ format: 'otro' }, 'x')).toBeNull();
    expect(parseDocument({ format: 'ronp-cad', version: 1, parts: [] }, 'x')).toBeNull();
    const doc = blankDocument('Modelo', 'Pieza 1');
    const raw = JSON.parse(JSON.stringify(doc)) as { parts: { features: unknown[] }[] };
    raw.parts[0]!.features = [
      { kind: 'no-existe' },
      { ...newFeature('box', 'Caja 1'), params: { width: 'abc' } },
    ];
    const parsed = parseDocument(raw, 'x');
    expect(parsed?.parts[0]?.features.map((f) => f.kind)).toEqual(['box']);
  });

  it('deshacer y rehacer, agrupando ediciones seguidas del mismo campo', () => {
    const base = blankDocument('Modelo', 'Pieza 1');
    const a = { ...base, name: 'A' };
    const b = { ...base, name: 'AB' };
    const c = { ...base, name: 'ABC' };
    let h = initHistory(base);
    h = historyReducer(h, { type: 'change', doc: a, key: 'name', now: 1000 });
    h = historyReducer(h, { type: 'change', doc: b, key: 'name', now: 1300 });
    expect(h.past).toHaveLength(1);
    h = historyReducer(h, { type: 'change', doc: c, key: 'otro', now: 5000 });
    expect(h.past).toHaveLength(2);
    h = historyReducer(h, { type: 'undo' });
    expect(h.doc.name).toBe('AB');
    h = historyReducer(h, { type: 'undo' });
    expect(h.doc.name).toBe(base.name);
    h = historyReducer(h, { type: 'redo' });
    expect(h.doc.name).toBe('AB');
  });

  it('los campos evalúan expresiones sin eval()', () => {
    expect(evaluateExpression('40/2')).toBe(20);
    expect(evaluateExpression('3*12+5')).toBe(41);
    expect(evaluateExpression('(2+3)×2')).toBe(10);
    expect(evaluateExpression('2,5*2')).toBe(5);
    expect(evaluateExpression('-4+1')).toBe(-3);
    expect(evaluateExpression('alert(1)')).toBeNull();
    expect(evaluateExpression('1/0')).toBeNull();
    expect(formatNumber(1 / 3)).toBe('0.333');
    expect(formatNumber(-0.0001)).toBe('0');
  });
});

describe('Modelado 3D · exportación y planos', () => {
  it('STL binario: cabecera de 80 bytes, número de triángulos y tamaño exacto', () => {
    const bytes = toStl([{ name: 'cubo', mesh: CUBE, color: '#cccccc' }]);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    expect(view.getUint32(80, true)).toBe(12);
    expect(bytes.byteLength).toBe(84 + 12 * 50);
  });

  it('3MF es un ZIP y OBJ lista vértices y caras; las copias del ensamblaje se transforman', () => {
    const m = placementMatrix([10, 0, 0], [0, 0, 90]);
    const p = transformPoint(m, 1, 0, 0);
    expect(p[0]).toBeCloseTo(10);
    expect(p[1]).toBeCloseTo(1);
    const zip = to3mf([{ name: 'cubo', mesh: CUBE, color: '#ff0000', transforms: [m, m] }], 'Modelo');
    expect([...zip.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const obj = toObj([{ name: 'cubo', mesh: CUBE, color: '#ff0000' }], 'Modelo');
    expect(obj.match(/^v /gm)).toHaveLength(8);
    expect(obj.match(/^f /gm)).toHaveLength(12);
    expect(toCsv([['a', 'b;c']])).toContain('"b;c"');
  });

  it('el plano elige una escala normalizada que cabe en la hoja y el PDF es válido', () => {
    const input: DrawingInput = {
      sheet: 'A4',
      projection: 'first',
      scale: 0,
      dimensions: true,
      size: [400, 120, 60],
      views: {},
      title: 'Soporte',
      partName: 'Soporte',
      material: 'Aluminio',
      mass: '120 g',
      author: '',
      number: '001',
      date: '29-12-2026',
      texts: es.drawing,
    };
    const layout = layoutDrawing(input);
    expect([1, 0.5, 0.2, 0.1]).toContain(layout.scale);
    expect(layout.scale).toBeLessThan(1);
    expect(layout.width).toBe(297);
    const pdf = new TextDecoder().decode(drawingPdf(layout, {}, 'Soporte').slice(0, 8));
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(layoutDrawing({ ...input, scale: 2 }).scale).toBe(2);
  });
});

describe('Modelado 3D · página', () => {
  it('abre con las plantillas, crea una caja, la edita y deshace (sin WebGL en jsdom)', async () => {
    const user = userEvent.setup();
    renderApp(PATH, undefined, { user: true, projectsApi: memoryProjectsApi() });
    const dialog = await screen.findByRole('dialog', { name: es.templates.title }, { timeout: 20_000 });
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: new RegExp(es.templates.items.blank.name) }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: es.templates.title })).toBeNull();
    });
    expect(screen.getByText(es.view.noWebgl)).toBeVisible();
    expect(screen.getByText(es.tree.empty)).toBeVisible();

    await user.click(screen.getByRole('button', { name: new RegExp(`^${es.kinds.box}`) }));
    const tree = screen.getByRole('navigation', { name: es.tree.label });
    expect(await within(tree).findByText(`${es.kinds.box} 1`)).toBeVisible();

    const width = screen.getByRole('textbox', { name: 'Ancho (X)' });
    await user.clear(width);
    await user.type(width, '20*3{enter}');
    expect(width).toHaveValue('60');

    await user.click(screen.getByRole('button', { name: es.undo }));
    await user.click(screen.getByRole('button', { name: es.undo }));
    await waitFor(() => {
      expect(within(tree).queryByText(`${es.kinds.box} 1`)).toBeNull();
    });
  }, 60_000);

  it('en inglés', async () => {
    renderApp(`/en${PATH}`, undefined, { user: true, projectsApi: memoryProjectsApi() });
    expect(
      await screen.findByRole('dialog', { name: CAD_TEXTS.en.templates.title }, { timeout: 20_000 }),
    ).toBeVisible();
  }, 30_000);
});

/* Capturas del manual presentes en el código fuente (Vite resuelve el patrón al compilar). */
const MANUAL_IMAGES = Object.keys(
  import.meta.glob('../../src/features/apps/tools/cad-3d/manual/img/*/*.webp'),
);

describe('Modelado 3D · manual de uso', () => {
  it('el contenido es/en tiene los mismos capítulos y cada captura existe en ambos idiomas', () => {
    expect(MANUAL_EN.chapters.map((c) => c.id)).toEqual(MANUAL_ES.chapters.map((c) => c.id));
    for (const [locale, content] of [
      ['es', MANUAL_ES],
      ['en', MANUAL_EN],
    ] as const) {
      for (const chapter of content.chapters) {
        for (const b of chapter.blocks) {
          if (b.type !== 'figure') continue;
          expect(MANUAL_IMAGES).toContain(
            `../../src/features/apps/tools/cad-3d/manual/img/${locale}/${b.img}.webp`,
          );
          expect(b.alt.length).toBeGreaterThan(10);
          for (const c of b.callouts ?? []) {
            expect(
              b.legend?.some((l) => l.n === c.n),
              `leyenda ${String(c.n)}`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('se abre desde las plantillas, navega por capítulos, busca y se cierra', async () => {
    const user = userEvent.setup();
    renderApp(PATH, undefined, { user: true, projectsApi: memoryProjectsApi() });
    const templates = await screen.findByRole('dialog', { name: es.templates.title }, { timeout: 20_000 });
    await user.click(within(templates).getByRole('button', { name: es.manual.firstTime }));

    const manual = await screen.findByRole('dialog', { name: MANUAL_ES.ui.title }, { timeout: 20_000 });
    const first = MANUAL_ES.chapters[0]?.title ?? '';
    const second = MANUAL_ES.chapters[1]?.title ?? '';
    expect(within(manual).getByRole('heading', { level: 3, name: first })).toBeVisible();
    const toc = within(manual).getByRole('navigation', { name: MANUAL_ES.ui.contents });
    expect(within(toc).getAllByRole('button')).toHaveLength(MANUAL_ES.chapters.length);

    await user.click(within(manual).getByRole('button', { name: new RegExp(MANUAL_ES.ui.next) }));
    expect(within(manual).getByRole('heading', { level: 3, name: second })).toBeVisible();
    expect(within(toc).getByRole('button', { current: 'page' })).toHaveTextContent(second);

    const search = within(manual).getByRole('searchbox', { name: MANUAL_ES.ui.search });
    await user.type(search, 'engranaje');
    expect(within(toc).getAllByRole('button').length).toBeLessThan(MANUAL_ES.chapters.length);
    await user.clear(search);
    await user.type(search, 'zzqqxx');
    expect(within(manual).getByRole('status')).toHaveTextContent('zzqqxx');

    await user.click(within(manual).getByRole('button', { name: MANUAL_ES.ui.close }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: MANUAL_ES.ui.title })).toBeNull();
    });
  }, 60_000);

  it('F1 abre el manual en inglés', async () => {
    const user = userEvent.setup();
    renderApp(`/en${PATH}`, undefined, { user: true, projectsApi: memoryProjectsApi() });
    const templates = await screen.findByRole(
      'dialog',
      { name: CAD_TEXTS.en.templates.title },
      { timeout: 20_000 },
    );
    await user.click(within(templates).getByRole('button', { name: CAD_TEXTS.en.templates.close }));
    await user.keyboard('{F1}');
    expect(
      await screen.findByRole('dialog', { name: MANUAL_EN.ui.title }, { timeout: 20_000 }),
    ).toBeVisible();
  }, 60_000);
});
