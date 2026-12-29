import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  fileBase,
  parseFlowJson,
  pdfString,
  toDrawio,
  toFlowJson,
  toPdf,
  toSvg,
} from '../../src/features/apps/tools/flow-diagram/lib/exporters';
import {
  diagramBounds,
  edgeSides,
  textWidth,
  wrapText,
} from '../../src/features/apps/tools/flow-diagram/lib/geometry';
import { reach, readingOrder, route } from '../../src/features/apps/tools/flow-diagram/lib/graph';
import {
  MAX_LABEL,
  TABLE_HEADER,
  TABLE_ROW,
  addEdge,
  addNode,
  emptyDiagram,
  nodeSize,
  removeNode,
  reverseEdge,
  sanitizeDiagram,
  updateNode,
  type Diagram,
  type FlowNode,
} from '../../src/features/apps/tools/flow-diagram/lib/model';
import {
  addPage,
  cloneProject,
  nextScreenSlot,
  createSubprocess,
  pagePath,
  projectOf,
  removePage,
  sanitizeProject,
  type FlowProject,
} from '../../src/features/apps/tools/flow-diagram/lib/project';
import { buildDownload } from '../../src/features/apps/tools/flow-diagram/lib/package';
import { buildTemplate } from '../../src/features/apps/tools/flow-diagram/lib/templates';
import { createZip, crc32 } from '../../src/features/apps/tools/flow-diagram/lib/zip';
import { FLOW_TEXTS, exportTexts } from '../../src/features/apps/tools/flow-diagram/texts';
import { renderApp } from '../renderApp';

const tx = FLOW_TEXTS.es;
const NOW = Date.UTC(2026, 11, 29, 15, 0);
const purchaseProject = () => buildTemplate('purchase', 'es', 'Compra en línea', NOW);
const purchase = () => purchaseProject().pages[0]!;
const byLabel = (d: Diagram, label: string) => d.nodes.find((n) => n.label === label)!;
const latin1 = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

/* ── Modelo ──────────────────────────────────────────────────────────────────────────────── */

describe('Diagramas · modelo', () => {
  it('agrega formas sin apilarlas y conecta con validaciones', () => {
    let d = emptyDiagram('Prueba', NOW);
    const a = addNode(d, 'start', { x: 0, y: 0 }, 'Inicio', NOW)!;
    d = a.diagram;
    const b = addNode(d, 'process', { x: 3, y: 2 }, 'Paso', NOW)!;
    d = b.diagram;
    const [first, second] = d.nodes as [FlowNode, FlowNode];
    expect(second.x - first.x).toBeGreaterThanOrEqual(24);
    const link = addEdge(d, a.id, b.id, 'Sí', NOW);
    expect('diagram' in link).toBe(true);
    if (!('diagram' in link)) return;
    d = link.diagram;
    expect(addEdge(d, a.id, a.id)).toEqual({ error: 'self' });
    expect(addEdge(d, a.id, b.id)).toEqual({ error: 'duplicate' });
    expect(addEdge(d, a.id, 'n-no-existe')).toEqual({ error: 'missing' });
    const reversed = reverseEdge(d, link.id, NOW);
    expect(reversed.edges[0]).toMatchObject({ from: b.id, to: a.id });
    expect(removeNode(d, a.id, NOW).edges).toHaveLength(0);
  });

  it('sanea datos externos: descarta lo inválido sin lanzar', () => {
    const raw = {
      id: 'd-1',
      name: 'Importado\u0007',
      nodes: [
        { id: 'a', kind: 'start', label: 'A'.repeat(200), x: 1e9, y: 0 },
        { id: 'b', kind: 'process', label: 'B', x: 10, y: 20 },
        { id: 'a', kind: 'end', label: 'duplicado', x: 0, y: 0 },
        { id: 'c', kind: 'virus', label: 'tipo inválido', x: 0, y: 0 },
        { id: 'bad id!', kind: 'process', label: 'id inválido', x: 0, y: 0 },
        null,
      ],
      edges: [
        { id: 'e1', from: 'a', to: 'b', label: 'ok', color: 'green' },
        { id: 'e2', from: 'a', to: 'b', label: 'repetida', color: 'auto' },
        { id: 'e3', from: 'b', to: 'b', label: 'a sí misma' },
        { id: 'e4', from: 'b', to: 'zzz', label: 'colgante' },
        { id: 'e5', from: 'b', to: 'a', label: 'color raro', color: 'javascript:alert(1)' },
      ],
    };
    const d = sanitizeDiagram(raw, NOW)!;
    expect(d.name).toBe('Importado');
    expect(d.nodes.map((n) => n.id)).toEqual(['a', 'b']);
    expect(d.nodes[0]!.label).toHaveLength(MAX_LABEL);
    expect(d.nodes[0]!.x).toBe(20000);
    expect(d.edges.map((e) => e.id)).toEqual(['e1', 'e5']);
    expect(d.edges[1]!.color).toBe('auto');
    expect(sanitizeDiagram('texto')).toBeNull();
    expect(sanitizeDiagram({ nodes: 'x', edges: [] })).toBeNull();
  });
});

/* ── Geometría y grafo ───────────────────────────────────────────────────────────────────── */

describe('Diagramas · geometría y recorridos', () => {
  it('corta el texto en líneas que caben, con «…» si sobra', () => {
    const lines = wrapText('Enviar el comprobante de pago por correo electrónico al cliente', 120, 13, 2);
    expect(lines).toHaveLength(2);
    for (const line of lines) expect(textWidth(line, 13)).toBeLessThanOrEqual(120);
    expect(lines[1]!.endsWith('…')).toBe(true);
    expect(wrapText('Corto', 120, 13, 2)).toEqual(['Corto']);
  });

  it('elige los lados según la posición, con vueltas por la derecha y ramas laterales', () => {
    const d = purchase();
    const pay = byLabel(d, 'Pagar el pedido');
    const approved = byLabel(d, '¿Pago aprobado?');
    const account = byLabel(d, '¿Tiene cuenta?');
    const signIn = byLabel(d, 'Iniciar sesión');
    expect(edgeSides(pay, approved)).toEqual(['bottom', 'top']);
    expect(edgeSides(approved, pay)).toEqual(['right', 'right']);
    expect(edgeSides(account, signIn)).toEqual(['left', 'top']);
    const bounds = diagramBounds(d)!;
    expect(bounds.w).toBeGreaterThan(600);
    expect(bounds.h).toBeGreaterThan(800);
  });

  it('alcance aguas arriba/abajo y ruta más corta siguiendo las flechas', () => {
    const d = purchase();
    const pay = byLabel(d, 'Pagar el pedido');
    const down = reach(d, pay.id, 'down');
    expect(down.nodes.has(byLabel(d, 'Fin').id)).toBe(true);
    expect(down.nodes.has(byLabel(d, 'Inicio').id)).toBe(false);
    const up = reach(d, pay.id, 'up');
    expect(up.nodes.has(byLabel(d, 'Inicio').id)).toBe(true);
    const path = route(d, byLabel(d, 'Inicio').id, byLabel(d, 'Fin').id)!;
    expect(path.nodes.map((id) => d.nodes.find((n) => n.id === id)!.label)).toEqual([
      'Inicio',
      'Revisar el catálogo',
      'Agregar productos al carro',
      '¿Tiene cuenta?',
      'Iniciar sesión',
      'Pagar el pedido',
      '¿Pago aprobado?',
      'Guardar el pedido',
      'Enviar comprobante por correo',
      'Fin',
    ]);
    expect(path.edges).toHaveLength(9);
    expect(route(d, byLabel(d, 'Fin').id, byLabel(d, 'Inicio').id)).toBeNull();
    expect(readingOrder(d)[0]).toBe(byLabel(d, 'Inicio').id);
  });
});

/* ── Historial ───────────────────────────────────────────────────────────────────────────── */

describe('Diagramas · exportaciones', () => {
  const texts = exportTexts(tx, 'es');

  it('PDF válido: cabecera, tabla xref exacta, texto con tildes y fin de archivo', () => {
    const pdf = latin1(toPdf(purchase(), texts, NOW));
    expect(pdf.startsWith('%PDF-1.4')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    const xrefAt = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    expect(pdf.slice(xrefAt, xrefAt + 4)).toBe('xref');
    const offsets = [...pdf.slice(xrefAt).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    // Catálogo, páginas, 2 fuentes, info, marcadores, página, contenido y un marcador.
    expect(offsets).toHaveLength(9);
    offsets.forEach((offset, i) => {
      expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true);
    });
    const length = Number(/\/Length (\d+) >>\nstream\n/.exec(pdf)![1]);
    const start = pdf.indexOf('stream\n') + 7;
    expect(pdf.slice(start + length, start + length + 10)).toBe('\nendstream');
    expect(pdf).toContain(pdfString('Revisar el catálogo'));
    expect(pdf).toContain('/BaseFont /Helvetica');
    expect(pdfString('Año (1) \\ ✓')).toBe('(A\\361o \\(1\\) \\\\ ?)');
  });

  it('.drawio editable: celdas, enlaces y texto escapado', () => {
    let d = purchase();
    d = { ...d, nodes: d.nodes.map((n, i) => (i === 0 ? { ...n, label: 'A < B & "C"' } : n)) };
    const doc = new DOMParser().parseFromString(toDrawio(d, NOW), 'application/xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    const cells = [...doc.querySelectorAll('mxCell')];
    expect(cells).toHaveLength(d.nodes.length + d.edges.length + 2);
    const vertexIds = new Set(cells.filter((c) => c.getAttribute('vertex')).map((c) => c.id));
    for (const edge of cells.filter((c) => c.getAttribute('edge'))) {
      expect(vertexIds.has(edge.getAttribute('source')!)).toBe(true);
      expect(vertexIds.has(edge.getAttribute('target')!)).toBe(true);
    }
    expect(cells.find((c) => c.id === d.nodes[0]!.id)!.getAttribute('value')).toBe('A &lt; B &amp; "C"');
    expect(doc.querySelector('diagram')!.getAttribute('name')).toBe('Compra en línea');
  });

  it('SVG y JSON: el JSON exportado se vuelve a importar igual', () => {
    const d = purchase();
    const svg = new DOMParser().parseFromString(toSvg(d), 'image/svg+xml');
    expect(svg.querySelector('parsererror')).toBeNull();
    expect(svg.querySelectorAll('text').length).toBeGreaterThan(11);
    const approval = buildTemplate('approval', 'es', 'Aprobación', NOW).pages[0]!;
    expect(sanitizeProject(parseFlowJson(toFlowJson(approval)), NOW)!.pages).toEqual([approval]);
    // Los .flujo.json de la versión anterior (un solo diagrama) se siguen abriendo.
    const v1 = JSON.stringify({ format: 'ronp-flow', version: 1, diagram: approval });
    expect(sanitizeProject(parseFlowJson(v1), NOW)!.pages).toEqual([approval]);
    // Un proyecto de varias páginas (v2) vuelve igual, con sus enlaces.
    const project = purchaseProject();
    expect(sanitizeProject(parseFlowJson(toFlowJson(project)), NOW)).toEqual(project);
    expect(fileBase('Compra en línea · 2026!')).toBe('compra-en-linea-2026');
    expect(fileBase('···')).toBe('diagrama');
  });

  it('ZIP: estructura y CRC correctos; el paquete trae PDF, editable, JSON, SVG y LEEME', () => {
    expect(crc32(new TextEncoder().encode('hello'))).toBe(0x3610a686);
    const zip = createZip([{ name: 'ñandú.txt', data: 'hola' }], new Date(NOW));
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);

    const pack = buildDownload('package', purchaseProject(), texts, NOW);
    expect(pack.name).toBe('compra-en-linea.zip');
    expect(pack.type).toBe('application/zip');
    const bytes = pack.data as Uint8Array;
    const pv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const end = bytes.length - 22;
    const count = pv.getUint16(end + 10, true);
    let cursor = pv.getUint32(end + 16, true);
    const names: string[] = [];
    for (let i = 0; i < count; i++) {
      const nameLength = pv.getUint16(cursor + 28, true);
      const size = pv.getUint32(cursor + 20, true);
      const crc = pv.getUint32(cursor + 16, true);
      const local = pv.getUint32(cursor + 42, true);
      const localName = pv.getUint16(local + 26, true);
      const data = bytes.slice(local + 30 + localName, local + 30 + localName + size);
      expect(crc32(data)).toBe(crc);
      names.push(new TextDecoder().decode(bytes.slice(cursor + 46, cursor + 46 + nameLength)));
      cursor += 46 + nameLength;
    }
    expect(names).toEqual([
      'compra-en-linea/compra-en-linea.pdf',
      'compra-en-linea/compra-en-linea.drawio',
      'compra-en-linea/compra-en-linea.flujo.json',
      'compra-en-linea/compra-en-linea.svg',
      'compra-en-linea/LEEME.txt',
    ]);
    expect(buildDownload('pdf', purchase(), texts, NOW).name).toBe('compra-en-linea.pdf');
    expect(buildDownload('drawio', purchase(), texts, NOW).name).toBe('compra-en-linea.drawio');
  });

  it('los textos tienen la misma forma en ambos idiomas', () => {
    const shape = (value: unknown): unknown =>
      Array.isArray(value)
        ? value.map(shape)
        : value && typeof value === 'object'
          ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
          : typeof value;
    expect(shape(FLOW_TEXTS.en)).toEqual(shape(FLOW_TEXTS.es));
  });
});

/* ── Proyectos de varias páginas ─────────────────────────────────────────────────────────── */

const pdfObjects = (pdf: string) => {
  const map = new Map<number, string>();
  for (const m of pdf.matchAll(/(\d+) 0 obj\n([\s\S]*?)\nendobj/g)) map.set(Number(m[1]), m[2]!);
  return map;
};

describe('Diagramas · páginas, modelos de datos y pantallas', () => {
  const texts = exportTexts(tx, 'es');

  it('tablas: columnas saneadas, alto según columnas y solo formas de su tipo de página', () => {
    const page = sanitizeDiagram(
      {
        id: 'db',
        name: 'Modelo',
        type: 'database',
        nodes: [
          {
            id: 't',
            kind: 'table',
            label: 'clientes',
            x: 0,
            y: 0,
            link: 'otra',
            fields: [
              { name: 'id', type: 'int', key: 'pk' },
              { name: 'correo', type: 'varchar', key: 'llave-rara' },
              'no es un campo',
            ],
          },
          { id: 'p', kind: 'process', label: 'no va en un modelo', x: 0, y: 200 },
        ],
        edges: [{ id: 'e', from: 't', to: 'p', label: '1:N' }],
      },
      NOW,
    )!;
    expect(page.type).toBe('database');
    expect(page.nodes.map((n) => n.id)).toEqual(['t']);
    expect(page.edges).toHaveLength(0);
    const table = page.nodes[0]!;
    expect(table.link).toBeUndefined();
    expect(table.fields).toEqual([
      { name: 'id', type: 'int', key: 'pk' },
      { name: 'correo', type: 'varchar', key: '' },
    ]);
    expect(nodeSize(table).h).toBe(TABLE_HEADER + 2 * TABLE_ROW + 8);
  });

  it('subproceso: crea la página hija enlazada; eliminarla quita el enlace', () => {
    const main = purchase();
    let project: FlowProject = projectOf(main);
    const step = byLabel(main, 'Revisar el catálogo');
    const result = createSubprocess(project, main.id, step.id, tx.subprocess, NOW)!;
    project = result.project;
    const child = project.pages.find((p) => p.id === result.id)!;
    expect(child).toMatchObject({ name: 'Revisar el catálogo', parentId: main.id });
    expect(child.nodes.map((n) => n.kind)).toEqual(['start', 'process', 'end']);
    expect(child.edges).toHaveLength(2);
    const linked = project.pages[0]!.nodes.find((n) => n.id === step.id)!;
    expect(linked).toMatchObject({ kind: 'subprocess', link: child.id });
    expect(pagePath(project, child.id).map((p) => p.id)).toEqual([main.id, child.id]);
    // Abrir de nuevo el mismo subproceso no crea otra página.
    expect(createSubprocess(project, main.id, step.id, tx.subprocess, NOW)!.id).toBe(child.id);

    const removed = removePage(project, child.id, NOW);
    expect(removed.pages).toHaveLength(1);
    expect(removed.pages[0]!.nodes.find((n) => n.id === step.id)!.link).toBeUndefined();
    // La principal no se elimina.
    expect(removePage(removed, main.id, NOW)).toBe(removed);
  });

  it('valida proyectos de fuera: enlaces colgantes, padres inválidos y la versión 1', () => {
    const project = sanitizeProject({
      id: 'p1',
      pages: [
        {
          id: 'a',
          name: 'Pantalla A',
          type: 'mockup',
          device: 'tablet',
          nodes: [
            { id: 'b1', kind: 'ui-button', label: 'Ir', x: 100, y: 100, link: 'b' },
            { id: 'b2', kind: 'ui-button', label: 'Roto', x: 100, y: 200, link: 'no-existe' },
            { id: 'b3', kind: 'ui-button', label: 'A sí misma', x: 100, y: 300, link: 'a' },
          ],
          edges: [],
        },
        { id: 'b', name: 'Pantalla B', type: 'mockup', device: 'web', parentId: 'b', nodes: [], edges: [] },
        { id: 'b', name: 'duplicada', nodes: [], edges: [] },
      ],
    })!;
    expect(project.pages.map((p) => p.id)).toEqual(['a', 'b']);
    expect(project.pages[0]!.device).toBe('mobile');
    expect(project.pages[1]!.parentId).toBeUndefined();
    expect(project.pages[0]!.nodes.map((n) => n.link)).toEqual(['b', undefined, undefined]);
    // Un diagrama suelto (formato anterior) se abre como proyecto de una página.
    const legacy = sanitizeProject(JSON.parse(JSON.stringify(purchase())) as unknown, NOW)!;
    expect(legacy.pages).toHaveLength(1);
    expect(sanitizeProject({ pages: [] })).toBeNull();
    expect(sanitizeProject('texto')).toBeNull();
  });

  it('copiar un proyecto renueva los ids y conserva los enlaces entre páginas', () => {
    const original = buildTemplate('mobile', 'es', 'App', NOW);
    const copy = cloneProject(original, 'App (copia)', NOW);
    const ids = new Set(copy.pages.map((p) => p.id));
    expect(copy.pages.some((p) => original.pages.some((o) => o.id === p.id))).toBe(false);
    const links = copy.pages.flatMap((p) => p.nodes.flatMap((n) => (n.link ? [n.link] : [])));
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const link of links) expect(ids.has(link)).toBe(true);
    expect(copy.pages[0]!.name).toBe('App (copia)');
  });

  it('ejemplos: modelo de base de datos y app móvil con pantallas enlazadas', () => {
    const db = buildTemplate('database', 'es', 'Modelo', NOW);
    expect(db.pages[0]!.type).toBe('database');
    expect(db.pages[0]!.nodes.filter((n) => n.kind === 'table')).toHaveLength(4);
    expect(db.pages[0]!.edges.map((e) => e.label)).toEqual(['1:N', '1:N', '1:N']);
    const app = buildTemplate('mobile', 'en', 'Store app', NOW);
    expect(app.pages.map((p) => p.name)).toEqual([
      'Store app',
      'Catalogue',
      'Product detail',
      'Cart',
      'Payment confirmed',
    ]);
    expect(app.pages.every((p) => p.type === 'mockup' && p.device === 'mobile')).toBe(true);
  });

  it('PDF de varias páginas: índice, marcadores y enlaces internos a la página correcta', () => {
    const project = buildTemplate('mobile', 'es', 'App de la tienda', NOW);
    const pdf = latin1(toPdf(project, texts, NOW));
    const objects = pdfObjects(pdf);
    const xrefAt = Number(/startxref\n(\d+)/.exec(pdf)![1]);
    const offsets = [...pdf.slice(xrefAt).matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    expect(offsets).toHaveLength(objects.size);
    offsets.forEach((offset, i) => {
      expect(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)).toBe(true);
    });
    // Índice + una página por pantalla.
    expect(objects.get(2)).toContain('/Count 6');
    const kids = [...objects.get(2)!.matchAll(/(\d+) 0 R/g)].map((m) => Number(m[1]));
    expect(kids).toHaveLength(6);
    expect(objects.get(1)).toContain('/PageMode /UseOutlines');
    expect(objects.get(6)).toContain('/Count 5');

    const links = [...objects.values()].filter((o) => o.includes('/Subtype /Link'));
    const dest = (o: string) => Number(/\/Dest \[(\d+) 0 R/.exec(o)![1]);
    // Índice: 5 enlaces; botones y listas enlazados: 5; «Volver a…» en las 4 pantallas hijas.
    expect(links).toHaveLength(14);
    for (const link of links) expect(kids).toContain(dest(link));
    // El botón «Ver catálogo» (pantalla 1) lleva a la página del catálogo (2.ª pantalla del PDF).
    const homePage = objects.get(kids[1]!)!;
    const homeLinks = [...homePage.matchAll(/(\d+) 0 R/g)]
      .map((m) => Number(m[1]))
      .filter((id) => objects.get(id)?.includes('/Subtype /Link'));
    expect(homeLinks.map((id) => dest(objects.get(id)!))).toEqual([kids[2]]);
    expect(pdf).toContain(pdfString('Contenido'));
    expect(pdf).toContain(pdfString('Volver a «App de la tienda»'));
  });

  it('.drawio de varias páginas: una pestaña por página y enlaces entre ellas', () => {
    const project = buildTemplate('purchase', 'es', 'Compra', NOW);
    const doc = new DOMParser().parseFromString(toDrawio(project, NOW), 'application/xml');
    expect(doc.querySelector('parsererror')).toBeNull();
    const diagrams = [...doc.querySelectorAll('diagram')];
    expect(diagrams.map((d) => d.getAttribute('name'))).toEqual(['Compra', 'Pago del pedido']);
    const linked = [...doc.querySelectorAll('mxCell[link]')];
    expect(linked).toHaveLength(1);
    expect(linked[0]!.getAttribute('link')).toBe(`data:page/id,${diagrams[1]!.id}`);
    // Los ids de celda no se repiten entre pestañas.
    const ids = [...doc.querySelectorAll('mxCell')].map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('agregar páginas respeta el máximo; los enlaces solo van a pantallas desde una pantalla', () => {
    let project: FlowProject = projectOf(emptyDiagram('Uno', NOW));
    for (let i = 0; i < 39; i++) project = addPage(project, { type: 'flow', name: `P${i}` }, NOW)!.project;
    expect(project.pages).toHaveLength(40);
    expect(addPage(project, { type: 'flow', name: 'sobra' }, NOW)).toBeNull();
    const screenPage = emptyDiagram('Pantalla', NOW, 'mockup', 'web');
    expect(screenPage).toMatchObject({ type: 'mockup', device: 'web' });
    const withButton = addNode(screenPage, 'ui-button', { x: 200, y: 200 }, 'Ir', NOW)!;
    expect(withButton.diagram.nodes[0]).toMatchObject({ w: 200, h: 48 });
    const process = addNode(emptyDiagram('F', NOW), 'process', { x: 0, y: 0 }, 'P', NOW)!;
    expect(updateNode(process.diagram, process.id, { link: 'x' }, NOW).nodes[0]!.link).toBeUndefined();
    // En una pantalla, cada elemento nuevo va debajo del anterior; el menú móvil, abajo del todo.
    const phone = emptyDiagram('Móvil', NOW, 'mockup', 'mobile');
    const first = nextScreenSlot(phone, 'ui-header')!;
    const header = addNode(phone, 'ui-header', first, 'Título', NOW)!.diagram;
    const second = nextScreenSlot(header, 'ui-button')!;
    expect(second.y - 24).toBeGreaterThan(first.y + 28);
    expect(nextScreenSlot(header, 'ui-nav')!.y).toBe(844 - 32 - 1);
  });
});

/* ── Interfaz ────────────────────────────────────────────────────────────────────────────── */

const PATH = '/aplicaciones/diagramas-de-flujo';
const canvas = () => screen.getByRole('group', { name: tx.canvasLabel });
// Avisos del diagramador: el párrafo de estado justo después de la barra de herramientas.
const notice = () =>
  screen.getByRole('toolbar', { name: /Acciones del diagrama|Diagram actions/ })
    .nextElementSibling as HTMLElement;
const shapes = () => within(canvas()).getAllByRole('button');
const shapeNamed = (label: RegExp) => within(canvas()).getByRole('button', { name: label });

async function openApp(path = PATH) {
  const view = renderApp(path, undefined, { user: true });
  await screen.findByRole('group', { name: /Lienzo del diagrama|Diagram canvas/ }, { timeout: 25_000 });
  return view;
}

// Pruebas de interfaz completas: más margen en equipos cargados (el Folio comparte CPU).
describe('Diagramas · interfaz', { timeout: 60_000 }, () => {
  it('abre un ejemplo NUEVO que no se guarda hasta pulsar «Guardar»', async () => {
    const user = userEvent.setup();
    const { projectsApi } = await openApp();
    expect(screen.getByRole('heading', { level: 1, name: 'Diagramas de flujo' })).toBeVisible();
    expect(shapes()).toHaveLength(11);
    expect(shapeNamed(/^Decisión: ¿Tiene cuenta\?\. 1 entradas, 2 salidas\.$/)).toBeVisible();
    expect(screen.getByText('Nuevo · sin guardar')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Descargar paquete' })).toBeEnabled();
    // Editar no guarda nada por sí solo.
    await user.click(screen.getByRole('button', { name: 'Agregar Proceso' }));
    expect(await projectsApi.list('flowDiagram')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Guardar en mi historial' }));
    await screen.findByText(/^Guardado /);
    expect(await projectsApi.list('flowDiagram')).toMatchObject([{ name: 'Compra en línea', version: 1 }]);

    // Un cambio deja el proyecto «sin guardar»; Ctrl+S lo actualiza (versión 2), sin duplicarlo.
    await user.click(screen.getByRole('button', { name: 'Agregar Decisión' }));
    expect(screen.getByText('Cambios sin guardar')).toBeVisible();
    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    await screen.findByText(/^Guardado /);
    expect(await projectsApi.list('flowDiagram')).toMatchObject([{ name: 'Compra en línea', version: 2 }]);
  });

  it('sin sesión, la aplicación está bloqueada', async () => {
    renderApp(PATH);
    const heading = await screen.findByRole('heading', { name: 'Ingresa para usar esta aplicación' });
    expect(heading).toBeVisible();
    expect(screen.queryByRole('group', { name: tx.canvasLabel })).not.toBeInTheDocument();
    const locked = heading.closest('section')!;
    expect(within(locked).getByRole('link', { name: 'Crear cuenta' })).toBeVisible();
    expect(within(locked).getByRole('link', { name: 'Ingresar' })).toHaveAttribute(
      'href',
      `/cuenta/ingresar?volver=${encodeURIComponent(PATH)}`,
    );
  });

  it('agrega, edita, conecta, elimina y deshace', async () => {
    const user = userEvent.setup();
    await openApp();
    await user.click(screen.getByRole('button', { name: 'Agregar Proceso' }));
    expect(shapes()).toHaveLength(12);
    const panel = screen.getByRole('region', { name: 'Propiedades' });
    const text = within(panel).getByRole('textbox', { name: 'Texto' });
    expect(text).toHaveValue('Nuevo paso');
    await user.clear(text);
    await user.type(text, 'Validar stock');
    await user.tab();
    expect(shapeNamed(/^Proceso: Validar stock\./)).toBeVisible();

    await user.selectOptions(within(panel).getByRole('combobox', { name: 'Conectar con…' }), 'Fin');
    await user.click(within(panel).getByRole('button', { name: 'Conectar' }));
    expect(notice()).toHaveTextContent('Conectado: Validar stock → Fin.');
    // La conexión nueva queda seleccionada: se le pone etiqueta y color.
    const edgePanel = screen.getByRole('region', { name: 'Propiedades' });
    await user.click(within(edgePanel).getByRole('button', { name: 'Sí' }));
    await user.click(within(edgePanel).getByRole('button', { name: 'Violeta' }));
    expect(within(edgePanel).getByRole('button', { name: 'Violeta' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(shapeNamed(/^Fin: Fin\. 2 entradas/)).toBeVisible();

    // Eliminar con el teclado y deshacer con el botón.
    const node = shapeNamed(/^Proceso: Validar stock\./);
    node.focus();
    await user.keyboard('{Delete}');
    expect(shapes()).toHaveLength(11);
    expect(notice()).toHaveTextContent(tx.removed);
    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(shapes()).toHaveLength(12);
    await user.click(screen.getByRole('button', { name: 'Rehacer' }));
    expect(shapes()).toHaveLength(11);
  });

  it('mueve formas con las flechas y edita el texto en el lugar', async () => {
    const user = userEvent.setup();
    await openApp();
    const node = shapeNamed(/^Inicio: Inicio\./);
    node.focus();
    const before = node.getAttribute('transform');
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(shapeNamed(/^Inicio: Inicio\./).getAttribute('transform')).not.toBe(before);
    await user.keyboard('{Enter}');
    const editor = screen.getByRole('textbox', { name: tx.inlineEdit });
    expect(editor).toHaveFocus();
    await user.clear(editor);
    await user.type(editor, 'Cliente entra{Enter}');
    expect(shapeNamed(/^Inicio: Cliente entra\./)).toBeVisible();
  });

  it('Explorar: alcance de una forma y ruta con recorrido paso a paso', async () => {
    const user = userEvent.setup();
    await openApp();
    await user.click(screen.getByRole('button', { name: 'Explorar' }));
    const panel = screen.getByRole('region', { name: tx.explore });
    expect(within(panel).getByText(tx.exploreEmpty)).toBeVisible();

    shapeNamed(/^Subproceso: Pagar el pedido\./).focus();
    await user.keyboard('{Enter}');
    expect(shapeNamed(/^Subproceso: Pagar el pedido\./)).toHaveAttribute('aria-pressed', 'true');
    expect(within(panel).getByText('7 pasos antes · 4 pasos después')).toBeVisible();
    expect(shapeNamed(/^Inicio: Inicio\./).closest('g')).toHaveAttribute('data-state', 'up');
    expect(shapeNamed(/^Fin: Fin\./).closest('g')).toHaveAttribute('data-state', 'down');
    await user.click(within(panel).getByRole('button', { name: 'Lo que sigue' }));
    expect(shapeNamed(/^Inicio: Inicio\./).closest('g')).toHaveAttribute('data-state', 'dim');

    // Ruta trazada en el lienzo: origen y destino con el teclado.
    await user.click(within(panel).getByRole('button', { name: tx.routePick }));
    expect(within(panel).getByText(tx.routePickFrom)).toBeVisible();
    shapeNamed(/^Entrada \/ salida: Ingresar datos de registro\./).focus();
    await user.keyboard('{Enter}');
    shapeNamed(/^Fin: Fin\./).focus();
    await user.keyboard('{Enter}');
    expect(within(panel).getByText('Ruta de 6 pasos')).toBeVisible();
    expect(within(panel).getAllByRole('listitem')).toHaveLength(6);

    vi.useFakeTimers({ shouldAdvanceTime: true });
    fireEvent.click(within(panel).getByRole('button', { name: tx.routePlay }));
    expect(within(panel).getByRole('button', { name: tx.routeStop })).toBeVisible();
    for (let i = 0; i < 8; i++)
      act(() => {
        vi.advanceTimersByTime(900);
      });
    expect(within(panel).getByRole('button', { name: tx.routePlay })).toBeVisible();
    expect(within(panel).getAllByRole('listitem').at(-1)).toHaveAttribute('data-active');
    vi.useRealTimers();

    await user.selectOptions(within(panel).getByRole('combobox', { name: 'Origen' }), 'Fin');
    expect(within(panel).getByText(tx.routeNone)).toBeVisible();
  });

  it('historial: solo lo guardado; nuevo, abrir, duplicar, eliminar e importar', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { projectsApi } = await openApp();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    expect(screen.getByText(tx.historyEmpty)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Guardar en mi historial' }));
    const list = () => screen.getByRole('list', { name: tx.historyTitle });
    await waitFor(() => {
      expect(within(list()).getAllByRole('listitem')).toHaveLength(1);
    });

    // «En blanco» crea un proyecto nuevo que NO aparece en el historial hasta guardarlo.
    await user.click(screen.getByRole('button', { name: 'En blanco' }));
    expect(screen.getByText(tx.emptyCanvas)).toBeVisible();
    expect(screen.getByRole('textbox', { name: tx.nameLabel })).toHaveValue(tx.untitled);
    expect(within(list()).getAllByRole('listitem')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Abrir «Compra en línea»' }));
    await waitFor(() => {
      expect(shapes()).toHaveLength(11);
    });
    await user.click(screen.getByRole('button', { name: 'Duplicar «Compra en línea»' }));
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: tx.nameLabel })).toHaveValue('Compra en línea (copia)');
    });
    expect(within(list()).getAllByRole('listitem')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Eliminar «Compra en línea»' }));
    await waitFor(() => {
      expect(screen.getByText(tx.historyEmpty)).toBeVisible();
    });
    expect(await projectsApi.list('flowDiagram')).toHaveLength(0);

    const file = new File([toFlowJson(buildTemplate('approval', 'es', 'Aprobación', NOW))], 'a.flujo.json', {
      type: 'application/json',
    });
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    await user.upload(input, file);
    await waitFor(() => {
      expect(notice()).toHaveTextContent('Diagrama «Aprobación» importado.');
    });
    expect(shapes()).toHaveLength(9);
    await user.upload(input, new File(['{"x":1}'], 'malo.json', { type: 'application/json' }));
    await waitFor(() => {
      expect(notice()).toHaveTextContent(tx.importInvalid);
    });
  });

  it('descarga el paquete ZIP, el PDF y el editable', async () => {
    const user = userEvent.setup();
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:prueba';
    });
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await openApp();
    await user.click(screen.getByRole('button', { name: 'Descargar paquete' }));
    await user.click(screen.getByRole('button', { name: 'Solo PDF' }));
    await user.click(screen.getByRole('button', { name: 'Solo editable' }));
    expect(click).toHaveBeenCalledTimes(3);
    expect(blobs.map((b) => b.type)).toEqual(['application/zip', 'application/pdf', 'application/xml']);
    expect(notice()).toHaveTextContent('Descargado «compra-en-linea.drawio».');
  });

  it('en inglés', async () => {
    await openApp('/en/aplicaciones/diagramas-de-flujo');
    expect(screen.getByRole('heading', { level: 1, name: 'Flowcharts' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Download package' })).toBeVisible();
    expect(
      within(screen.getByRole('group', { name: 'Diagram canvas' })).getByRole('button', {
        name: /^Decision: Has an account\?\./,
      }),
    ).toBeVisible();
  });

  it('páginas: agrega una pantalla, la enlaza desde un botón y la simula', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await openApp();
    await user.click(screen.getByRole('tab', { name: /Páginas/ }));
    const pages = () => screen.getByRole('list', { name: tx.pages.title });
    expect(within(pages()).getAllByRole('listitem')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Pantalla móvil' }));
    expect(screen.getByRole('textbox', { name: tx.pageNameLabel })).toHaveValue('Nueva pantalla');
    expect(screen.getByRole('navigation', { name: tx.pages.path })).toHaveTextContent(
      'Compra en líneaNueva pantalla',
    );

    // En una pantalla, la paleta ofrece elementos de interfaz; un botón crea otra pantalla enlazada.
    await user.click(screen.getByRole('tab', { name: /Formas/ }));
    expect(screen.queryByRole('button', { name: 'Agregar Decisión' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Agregar Botón' }));
    const panel = screen.getByRole('region', { name: 'Propiedades' });
    await user.click(within(panel).getByRole('button', { name: tx.link.newScreen }));
    expect(screen.getByRole('textbox', { name: tx.pageNameLabel })).toHaveValue('Continuar');
    await user.click(screen.getByRole('button', { name: 'Agregar Encabezado' }));

    // Volver con las migas de pan y simular: el botón lleva a la pantalla nueva.
    await user.click(
      within(screen.getByRole('navigation', { name: tx.pages.path })).getByRole('button', {
        name: 'Nueva pantalla',
      }),
    );
    expect(shapeNamed(/^Botón: Continuar\. .*Lleva a Continuar\.$/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Simular' }));
    const dialog = await screen.findByRole('dialog', { name: /Nueva pantalla/ });
    await user.click(within(dialog).getByRole('link', { name: 'Continuar: ir a Continuar' }));
    expect(within(dialog).getByRole('heading', { level: 2 })).toHaveTextContent('Continuar');
    await user.click(within(dialog).getByRole('button', { name: tx.simulate.back }));
    expect(within(dialog).getByRole('heading', { level: 2 })).toHaveTextContent('Nueva pantalla');
    await user.click(within(dialog).getByRole('button', { name: tx.simulate.close }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Eliminar la página quita el enlace del botón.
    await user.click(screen.getByRole('tab', { name: /Páginas/ }));
    await user.click(screen.getByRole('button', { name: 'Eliminar la página «Continuar»' }));
    expect(within(pages()).getAllByRole('listitem')).toHaveLength(3);
    expect(shapeNamed(/^Botón: Continuar\. 0 entradas, 0 salidas\.$/)).toBeVisible();
  });

  it('subproceso desde el inspector y vuelta con las migas de pan', async () => {
    const user = userEvent.setup();
    await openApp();
    await user.click(shapeNamed(/^Proceso: Revisar el catálogo\./));
    const panel = screen.getByRole('region', { name: 'Propiedades' });
    await user.click(within(panel).getByRole('button', { name: tx.subprocess.create }));
    expect(notice()).toHaveTextContent('Subproceso «Revisar el catálogo» creado.');
    expect(shapes()).toHaveLength(3);
    await user.click(
      within(screen.getByRole('navigation', { name: tx.pages.path })).getByRole('button', {
        name: 'Compra en línea',
      }),
    );
    expect(shapeNamed(/^Subproceso: Revisar el catálogo\..*Lleva a Revisar el catálogo\.$/)).toBeVisible();
    // Deshacer devuelve el proyecto sin la página nueva.
    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(shapeNamed(/^Proceso: Revisar el catálogo\./)).toBeVisible();
  });

  it('modelo de base de datos: columnas editables y relaciones con cardinalidad', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    await openApp();
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await user.click(screen.getByRole('button', { name: 'Modelo de una tienda' }));
    expect(shapes()).toHaveLength(5);
    await user.click(shapeNamed(/^Tabla: clientes\./));
    const panel = screen.getByRole('region', { name: 'Propiedades' });
    const columns = within(panel).getByRole('group', { name: tx.fields.title });
    expect(within(columns).getAllByRole('listitem')).toHaveLength(3);
    await user.click(within(columns).getByRole('button', { name: tx.fields.add }));
    const name = within(columns).getByRole('textbox', { name: 'Columna 4: Nombre' });
    await user.type(name, 'telefono');
    await user.selectOptions(within(columns).getByRole('combobox', { name: 'Columna 4: Llave' }), 'FK');
    await user.tab();
    expect(within(canvas()).getByText('telefono')).toBeInTheDocument();
    // Las conexiones de un modelo usan etiquetas de cardinalidad.
    await user.selectOptions(within(panel).getByRole('combobox', { name: 'Conectar con…' }), 'productos');
    await user.click(within(panel).getByRole('button', { name: 'Conectar' }));
    expect(
      within(screen.getByRole('region', { name: 'Propiedades' })).getByRole('button', { name: 'N:M' }),
    ).toBeVisible();
  });

  it('sin problemas de accesibilidad (axe) en ambos modos', async () => {
    const user = userEvent.setup();
    const { container } = await openApp();
    const run = async () => {
      const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
      expect(
        result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    };
    await run();
    await user.click(screen.getByRole('button', { name: 'Explorar' }));
    shapeNamed(/^Subproceso: Pagar el pedido\./).focus();
    await user.keyboard('{Enter}');
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await run();
    await user.click(screen.getByRole('button', { name: 'App móvil de una tienda' }));
    await user.click(screen.getByRole('tab', { name: /Páginas/ }));
    await run();
    await user.click(screen.getByRole('button', { name: 'Simular' }));
    await screen.findByRole('dialog');
    await run();
  });
});
