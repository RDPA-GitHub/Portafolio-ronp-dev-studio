import {
  EDGE_LABEL_SIZE,
  LABEL_SIZE,
  LINE_HEIGHT,
  diagramBounds,
  edgeGeometry,
  labelLines,
  shapeOf,
  textWidth,
  toSvgPath,
  type Bounds,
  type Cmd,
  type Point,
} from './geometry';
import { NODE_KINDS, NODE_SIZE, edgeHex, kindHex, nodeMap, type Diagram, type NodeKind } from './model';

/*
 * Exportaciones sin librerías: SVG, PDF vectorial (texto real, Helvetica), .drawio (editable en
 * diagrams.net) y JSON propio (se vuelve a abrir aquí). Colores fijos de tema claro: el archivo
 * se ve igual en cualquier visor o impresora.
 */

export interface ExportTexts {
  /** Nombres de los tipos de forma, para la leyenda. */
  readonly kinds: Readonly<Record<NodeKind, string>>;
  /** «{steps} formas · {links} conexiones · {date}». */
  readonly summary: string;
  readonly footer: string;
  readonly legend: string;
  readonly readme: string;
  readonly locale: string;
}

const INK = '#0f172a';
const MUTED = '#475569';
const PAPER = '#ffffff';

/** Mezcla un color con blanco (relleno suave de las formas). */
export function tint(hex: string, amount: number): string {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => {
    const c = (value >> shift) & 255;
    return Math.round(c * amount + 255 * (1 - amount))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${channel(16)}${channel(8)}${channel(0)}`;
}

export const usedKinds = (diagram: Pick<Diagram, 'nodes'>): NodeKind[] =>
  NODE_KINDS.filter((kind) => diagram.nodes.some((n) => n.kind === kind));

export function summaryLine(diagram: Diagram, texts: ExportTexts, now: number): string {
  const date = new Intl.DateTimeFormat(texts.locale, { dateStyle: 'long', timeStyle: 'short' }).format(now);
  return texts.summary
    .replace('{steps}', String(diagram.nodes.length))
    .replace('{links}', String(diagram.edges.length))
    .replace('{date}', date);
}

/** Nombre de archivo seguro: sin tildes, minúsculas y guiones. */
export function fileBase(name: string, fallback = 'diagrama'): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || fallback;
}

const xml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const PAD = 32;

/* ── SVG ─────────────────────────────────────────────────────────────────────────────────── */

export function toSvg(diagram: Diagram): string {
  const bounds = diagramBounds(diagram) ?? { x: 0, y: 0, w: 320, h: 160 };
  const x = Math.floor(bounds.x - PAD);
  const y = Math.floor(bounds.y - PAD);
  const w = Math.ceil(bounds.w + PAD * 2);
  const h = Math.ceil(bounds.h + PAD * 2);
  const nodes = nodeMap(diagram);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" font-family="Helvetica, Arial, sans-serif">`,
    `<title>${xml(diagram.name)}</title>`,
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PAPER}"/>`,
  ];
  for (const edge of diagram.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to) continue;
    const g = edgeGeometry(from, to);
    const color = edgeHex(edge, nodes);
    parts.push(
      `<path d="${g.path}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/>`,
      `<polygon points="${g.arrow.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')}" fill="${color}"/>`,
    );
  }
  for (const node of diagram.nodes) {
    const shape = shapeOf(node.kind);
    const color = kindHex(node.kind);
    parts.push(
      `<path d="${toSvgPath(shape.outline, node.x, node.y)}" fill="${tint(color, 0.12)}" stroke="${color}" stroke-width="1.75"/>`,
    );
    if (shape.detail)
      parts.push(
        `<path d="${toSvgPath(shape.detail, node.x, node.y)}" fill="none" stroke="${color}" stroke-width="1.75"/>`,
      );
    const lines = labelLines(node);
    const lead = LABEL_SIZE * LINE_HEIGHT;
    const top = node.y + (node.kind === 'data' ? 5 : 0) - ((lines.length - 1) * lead) / 2;
    lines.forEach((line, i) => {
      parts.push(
        `<text x="${node.x}" y="${(top + i * lead).toFixed(2)}" font-size="${LABEL_SIZE}" fill="${INK}" text-anchor="middle" dominant-baseline="central">${xml(line)}</text>`,
      );
    });
  }
  for (const edge of diagram.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to || !edge.label) continue;
    const g = edgeGeometry(from, to);
    const width = textWidth(edge.label, EDGE_LABEL_SIZE) + 14;
    parts.push(
      `<rect x="${(g.mid.x - width / 2).toFixed(2)}" y="${(g.mid.y - 10).toFixed(2)}" width="${width.toFixed(2)}" height="20" rx="10" fill="${PAPER}" stroke="${edgeHex(edge, nodes)}"/>`,
      `<text x="${g.mid.x.toFixed(2)}" y="${g.mid.y.toFixed(2)}" font-size="${EDGE_LABEL_SIZE}" fill="${INK}" text-anchor="middle" dominant-baseline="central">${xml(edge.label)}</text>`,
    );
  }
  parts.push('</svg>');
  return parts.join('\n');
}

/* ── PDF ─────────────────────────────────────────────────────────────────────────────────── */

const WIN_ANSI_EXTRA: Readonly<Record<string, number>> = {
  '€': 0x80,
  '…': 0x85,
  '‘': 0x91,
  '’': 0x92,
  '“': 0x93,
  '”': 0x94,
  '•': 0x95,
  '–': 0x96,
  '—': 0x97,
};

/** Cadena PDF literal en WinAnsi: ASCII directo y el resto en octal (\ddd). Lo no representable → «?». */
export function pdfString(text: string): string {
  let out = '(';
  for (const char of text) {
    const code = char.codePointAt(0) ?? 63;
    let byte: number;
    if (code >= 32 && code <= 126) byte = code;
    else if (code >= 160 && code <= 255) byte = code;
    else byte = WIN_ANSI_EXTRA[char] ?? 63;
    if (byte === 40 || byte === 41 || byte === 92) out += `\\${String.fromCharCode(byte)}`;
    else if (byte < 127) out += String.fromCharCode(byte);
    else out += `\\${byte.toString(8).padStart(3, '0')}`;
  }
  return `${out})`;
}

/** Texto para el diccionario Info: UTF-16BE en hexadecimal (cualquier carácter). */
function pdfTextHex(text: string): string {
  let hex = 'FEFF';
  for (let i = 0; i < text.length; i++) hex += text.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return `<${hex}>`;
}

const n = (value: number) => (Math.round(value * 100) / 100).toString();

function rgb(hex: string): string {
  const value = Number.parseInt(hex.slice(1), 16);
  return [16, 8, 0].map((shift) => n(((value >> shift) & 255) / 255)).join(' ');
}

function pathOps(cmds: readonly Cmd[], dx: number, dy: number): string {
  return cmds
    .map((c) => {
      switch (c[0]) {
        case 'M':
          return `${n(c[1] + dx)} ${n(c[2] + dy)} m`;
        case 'L':
          return `${n(c[1] + dx)} ${n(c[2] + dy)} l`;
        case 'C':
          return `${n(c[1] + dx)} ${n(c[2] + dy)} ${n(c[3] + dx)} ${n(c[4] + dy)} ${n(c[5] + dx)} ${n(c[6] + dy)} c`;
        case 'Z':
          return 'h';
      }
    })
    .join(' ');
}

/** Texto centrado en (x, y) dentro del sistema invertido del diagrama (la matriz lo endereza). */
function centeredText(text: string, x: number, y: number, size: number, color: string, font = 'F1'): string {
  const width = textWidth(text, size, font === 'F2');
  return `BT /${font} ${n(size)} Tf ${rgb(color)} rg 1 0 0 -1 ${n(x - width / 2)} ${n(y + size * 0.35)} Tm ${pdfString(text)} Tj ET`;
}

function leftText(text: string, x: number, y: number, size: number, color: string, font = 'F1'): string {
  return `BT /${font} ${n(size)} Tf ${rgb(color)} rg 1 0 0 -1 ${n(x)} ${n(y)} Tm ${pdfString(text)} Tj ET`;
}

function roundedBox(x: number, y: number, w: number, h: number): string {
  const r = h / 2;
  const k = r * 0.5523;
  return pathOps(
    [
      ['M', x + r, y],
      ['L', x + w - r, y],
      ['C', x + w - r + k, y, x + w, y + r - k, x + w, y + r],
      ['C', x + w, y + r + k, x + w - r + k, y + h, x + w - r, y + h],
      ['L', x + r, y + h],
      ['C', x + r - k, y + h, x, y + r + k, x, y + r],
      ['C', x, y + r - k, x + r - k, y, x + r, y],
      ['Z'],
    ],
    0,
    0,
  );
}

const A4 = { w: 595.28, h: 841.89 };

/** Página A4 (horizontal si el diagrama es más ancho que alto) con título, diagrama y leyenda. */
export function toPdf(diagram: Diagram, texts: ExportTexts, now = Date.now()): Uint8Array {
  const bounds: Bounds = diagramBounds(diagram) ?? { x: 0, y: 0, w: 320, h: 160 };
  const landscape = bounds.w >= bounds.h;
  const page = landscape ? { w: A4.h, h: A4.w } : A4;
  const margin = 36;
  const header = 58;
  const footer = 54;
  const area = {
    x: margin,
    y: margin + header,
    w: page.w - margin * 2,
    h: page.h - margin * 2 - header - footer,
  };
  const content = { x: bounds.x - 12, y: bounds.y - 12, w: bounds.w + 24, h: bounds.h + 24 };
  const scale = Math.min(area.w / content.w, area.h / content.h, 1.4);
  const offsetX = area.x + (area.w - content.w * scale) / 2 - content.x * scale;
  const offsetY = area.y + (area.h - content.h * scale) / 2 - content.y * scale;

  const ops: string[] = [];
  // Sistema de la página con el origen arriba a la izquierda (y hacia abajo), como en pantalla.
  ops.push(`1 0 0 -1 0 ${n(page.h)} cm`);
  ops.push(leftText(diagram.name || 'Diagrama', margin, margin + 18, 18, INK, 'F2'));
  ops.push(leftText(summaryLine(diagram, texts, now), margin, margin + 36, 9.5, MUTED));
  ops.push(
    `${rgb('#cbd5e1')} RG 0.75 w ${n(margin)} ${n(margin + 48)} m ${n(page.w - margin)} ${n(margin + 48)} l S`,
  );

  ops.push('q', `${n(scale)} 0 0 ${n(scale)} ${n(offsetX)} ${n(offsetY)} cm`);
  const nodes = nodeMap(diagram);
  ops.push('1 J 1 j');
  for (const edge of diagram.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to) continue;
    const g = edgeGeometry(from, to);
    const color = rgb(edgeHex(edge, nodes));
    ops.push(
      `${color} RG 2 w ${n(g.start.x)} ${n(g.start.y)} m ${n(g.c1.x)} ${n(g.c1.y)} ${n(g.c2.x)} ${n(g.c2.y)} ${n(g.end.x)} ${n(g.end.y)} c S`,
      `${color} rg ${g.arrow.map((p: Point, i) => `${n(p.x)} ${n(p.y)} ${i ? 'l' : 'm'}`).join(' ')} h f`,
    );
  }
  for (const node of diagram.nodes) {
    const shape = shapeOf(node.kind);
    const color = kindHex(node.kind);
    ops.push(
      `${rgb(tint(color, 0.12))} rg ${rgb(color)} RG 1.75 w ${pathOps(shape.outline, node.x, node.y)} B`,
    );
    if (shape.detail) ops.push(`${pathOps(shape.detail, node.x, node.y)} S`);
    const lines = labelLines(node);
    const lead = LABEL_SIZE * LINE_HEIGHT;
    const top = node.y + (node.kind === 'data' ? 5 : 0) - ((lines.length - 1) * lead) / 2;
    lines.forEach((line, i) => {
      ops.push(centeredText(line, node.x, top + i * lead, LABEL_SIZE, INK));
    });
  }
  for (const edge of diagram.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to || !edge.label) continue;
    const g = edgeGeometry(from, to);
    const width = textWidth(edge.label, EDGE_LABEL_SIZE) + 14;
    ops.push(
      `${rgb(PAPER)} rg ${rgb(edgeHex(edge, nodes))} RG 1 w ${roundedBox(g.mid.x - width / 2, g.mid.y - 10, width, 20)} B`,
      centeredText(edge.label, g.mid.x, g.mid.y, EDGE_LABEL_SIZE, INK),
    );
  }
  ops.push('Q');

  // Leyenda y pie.
  let legendY = page.h - margin - 34;
  let lx = margin;
  ops.push(leftText(texts.legend, lx, legendY + 3.5, 9, MUTED, 'F2'));
  const indent = margin + textWidth(texts.legend, 9, true) + 12;
  lx = indent;
  for (const kind of usedKinds(diagram)) {
    const color = kindHex(kind);
    if (lx + 14 + textWidth(texts.kinds[kind], 9) > page.w - margin) {
      lx = indent;
      legendY += 15;
    }
    ops.push(`${rgb(tint(color, 0.12))} rg ${rgb(color)} RG 1 w ${n(lx)} ${n(legendY - 4)} 10 10 re B`);
    ops.push(leftText(texts.kinds[kind], lx + 14, legendY + 3.5, 9, INK));
    lx += 14 + textWidth(texts.kinds[kind], 9) + 16;
  }
  ops.push(leftText(texts.footer, margin, page.h - margin, 8, MUTED));

  const stream = ops.join('\n');
  const date = new Date(now);
  const pad = (v: number) => String(v).padStart(2, '0');
  const stamp = `D:${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(page.w)} ${n(page.h)}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    `<< /Title ${pdfTextHex(diagram.name)} /Producer (RONP Dev Studio) /CreationDate (${stamp}) >>`,
  ];
  // Todo el archivo es ASCII: la posición en caracteres es la posición en bytes.
  let body = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
  const offsets: number[] = [];
  objects.forEach((object, i) => {
    offsets.push(body.length);
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(body.length);
  for (let i = 0; i < body.length; i++) bytes[i] = body.charCodeAt(i) & 255;
  return bytes;
}

/* ── .drawio (diagrams.net) ──────────────────────────────────────────────────────────────── */

const DRAWIO_SHAPE: Readonly<Record<NodeKind, string>> = {
  start: 'rounded=1;arcSize=50;',
  end: 'rounded=1;arcSize=50;',
  process: 'rounded=1;arcSize=14;',
  decision: 'rhombus;',
  io: 'shape=parallelogram;perimeter=parallelogramPerimeter;fixedSize=1;size=20;',
  data: 'shape=cylinder3;boundedLbl=1;backgroundOutline=1;size=10;',
  document: 'shape=document;boundedLbl=1;size=0.2;',
};

/** Archivo editable en diagrams.net (draw.io): mismas posiciones, formas, colores y textos. */
export function toDrawio(diagram: Diagram, now = Date.now()): string {
  const nodes = nodeMap(diagram);
  const html = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const bounds = diagramBounds(diagram) ?? { x: 0, y: 0, w: 0, h: 0 };
  const dx = PAD - bounds.x;
  const dy = PAD - bounds.y;
  const cells: string[] = ['<mxCell id="0"/>', '<mxCell id="1" parent="0"/>'];
  for (const node of diagram.nodes) {
    const { w, h } = NODE_SIZE[node.kind];
    const color = kindHex(node.kind);
    const style = `${DRAWIO_SHAPE[node.kind]}whiteSpace=wrap;html=1;fillColor=${tint(color, 0.12)};strokeColor=${color};strokeWidth=2;fontColor=${INK};fontSize=${LABEL_SIZE};`;
    cells.push(
      `<mxCell id="${node.id}" value="${xml(html(node.label))}" style="${style}" vertex="1" parent="1"><mxGeometry x="${n(node.x - w / 2 + dx)}" y="${n(node.y - h / 2 + dy)}" width="${w}" height="${h}" as="geometry"/></mxCell>`,
    );
  }
  for (const edge of diagram.edges) {
    const color = edgeHex(edge, nodes);
    const style = `edgeStyle=orthogonalEdgeStyle;rounded=1;curved=1;html=1;endArrow=block;endFill=1;strokeWidth=2;strokeColor=${color};fontColor=${INK};fontSize=${EDGE_LABEL_SIZE};labelBackgroundColor=${PAPER};`;
    cells.push(
      `<mxCell id="${edge.id}" value="${xml(html(edge.label))}" style="${style}" edge="1" parent="1" source="${edge.from}" target="${edge.to}"><mxGeometry relative="1" as="geometry"/></mxCell>`,
    );
  }
  return [
    `<mxfile host="RONP Dev Studio" modified="${new Date(now).toISOString()}" type="device">`,
    `<diagram id="${diagram.id}" name="${xml(diagram.name)}">`,
    '<mxGraphModel grid="1" gridSize="8" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0">',
    `<root>${cells.join('')}</root>`,
    '</mxGraphModel>',
    '</diagram>',
    '</mxfile>',
  ].join('\n');
}

/* ── JSON propio ─────────────────────────────────────────────────────────────────────────── */

export const FLOW_FORMAT = 'ronp-flow';

export function toFlowJson(diagram: Diagram): string {
  return JSON.stringify({ format: FLOW_FORMAT, version: 1, diagram }, null, 2);
}

/** Acepta el JSON propio (o un diagrama suelto); el saneamiento lo hace sanitizeDiagram. */
export function parseFlowJson(text: string): unknown {
  const data = JSON.parse(text) as { format?: unknown; diagram?: unknown } | null;
  return data?.format === FLOW_FORMAT ? data.diagram : data;
}
