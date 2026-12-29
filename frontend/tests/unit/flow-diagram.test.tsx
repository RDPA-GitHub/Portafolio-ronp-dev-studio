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
  addEdge,
  addNode,
  emptyDiagram,
  removeNode,
  reverseEdge,
  sanitizeDiagram,
  type Diagram,
  type FlowNode,
} from '../../src/features/apps/tools/flow-diagram/lib/model';
import { buildDownload } from '../../src/features/apps/tools/flow-diagram/lib/package';
import { buildTemplate } from '../../src/features/apps/tools/flow-diagram/lib/templates';
import { createZip, crc32 } from '../../src/features/apps/tools/flow-diagram/lib/zip';
import { FLOW_TEXTS, exportTexts } from '../../src/features/apps/tools/flow-diagram/texts';
import { renderApp } from '../renderApp';

const tx = FLOW_TEXTS.es;
const NOW = Date.UTC(2026, 11, 29, 15, 0);
const purchase = () => buildTemplate('purchase', 'es', 'Compra en línea', NOW);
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
    expect(offsets).toHaveLength(7);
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
    const again = sanitizeDiagram(parseFlowJson(toFlowJson(d)), NOW);
    expect(again).toEqual(d);
    expect(fileBase('Compra en línea · 2026!')).toBe('compra-en-linea-2026');
    expect(fileBase('···')).toBe('diagrama');
  });

  it('ZIP: estructura y CRC correctos; el paquete trae PDF, editable, JSON, SVG y LEEME', () => {
    expect(crc32(new TextEncoder().encode('hello'))).toBe(0x3610a686);
    const zip = createZip([{ name: 'ñandú.txt', data: 'hola' }], new Date(NOW));
    const view = new DataView(zip.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);

    const pack = buildDownload('package', purchase(), texts, NOW);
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
  await screen.findByRole('group', { name: /Lienzo del diagrama|Diagram canvas/ }, { timeout: 10_000 });
  return view;
}

// Pruebas de interfaz completas: más margen en equipos cargados (el Folio comparte CPU).
describe('Diagramas · interfaz', { timeout: 40_000 }, () => {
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

    shapeNamed(/^Proceso: Pagar el pedido\./).focus();
    await user.keyboard('{Enter}');
    expect(shapeNamed(/^Proceso: Pagar el pedido\./)).toHaveAttribute('aria-pressed', 'true');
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
    shapeNamed(/^Proceso: Pagar el pedido\./).focus();
    await user.keyboard('{Enter}');
    await user.click(screen.getByRole('tab', { name: /Historial/ }));
    await run();
  });
});
