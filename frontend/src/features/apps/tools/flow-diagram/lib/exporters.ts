import {
  EDGE_LABEL_SIZE,
  diagramBounds,
  edgeGeometry,
  linkBadge,
  nodeTexts,
  shapeOf,
  textWidth,
  toSvgPath,
  type Bounds,
  type Cmd,
  type Fill,
  type Point,
  type TextLine,
} from './geometry';
import {
  DEVICE_FRAME,
  NODE_KINDS,
  edgeHex,
  isUiKind,
  kindHex,
  nodeMap,
  nodeSize,
  pageType,
  type Diagram,
  type FlowNode,
  type NodeKind,
  type PageType,
} from './model';
import { asProject, pageById, projectName, type FlowProject } from './project';

/*
 * Exportaciones sin librerías: SVG (una página), PDF vectorial de varias páginas con índice,
 * marcadores y enlaces internos (texto real, Helvetica), .drawio de varias páginas con enlaces entre
 * ellas (editable en diagrams.net) y JSON propio (se vuelve a abrir aquí). Colores fijos de tema
 * claro: el archivo se ve igual en cualquier visor o impresora.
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
  /** Índice del PDF: «Contenido». */
  readonly contents: string;
  /** Nombre de cada tipo de página. */
  readonly pageTypes: Readonly<Record<PageType, string>>;
  /** «Pantalla móvil» / «Pantalla web». */
  readonly devices: { readonly mobile: string; readonly web: string };
  /** «Volver a {name}». */
  readonly backTo: string;
  /** «Página {n}». */
  readonly pageNumber: string;
  /** Nota al pie del índice sobre los enlaces. */
  readonly linksNote: string;
}

const INK = '#0f172a';
const MUTED = '#475569';
const PAPER = '#ffffff';
const LINK = '#2563eb';
const FRAME = '#94a3b8';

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

/** Tipo legible de una página: «Diagrama de flujo», «Pantalla móvil»… */
export function pageKindName(page: Diagram, texts: ExportTexts): string {
  const type = pageType(page);
  if (type === 'mockup') return texts.devices[page.device ?? 'mobile'];
  return texts.pageTypes[type];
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

/** Colores de relleno y trazo de una forma en los archivos (tema claro). */
function paint(node: FlowNode, fill: Fill | undefined): { fill: string; stroke: string; dash: boolean } {
  const color = kindHex(node.kind);
  switch (fill ?? 'tint') {
    case 'solid':
      return { fill: color, stroke: color, dash: false };
    case 'paper':
      return { fill: PAPER, stroke: color, dash: false };
    case 'ghost':
      return { fill: 'none', stroke: FRAME, dash: true };
    default:
      return { fill: tint(color, 0.12), stroke: color, dash: false };
  }
}

const textColor = (role: TextLine['role']) => (role === 'muted' ? MUTED : role === 'onAccent' ? PAPER : INK);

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
  if (pageType(diagram) === 'mockup') {
    const frame = DEVICE_FRAME[diagram.device ?? 'mobile'];
    parts.push(
      `<rect x="0" y="0" width="${frame.w}" height="${frame.h}" rx="${diagram.device === 'web' ? 10 : 36}" fill="#f8fafc" stroke="${FRAME}" stroke-width="2"/>`,
    );
  }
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
    const shape = shapeOf(node.kind, nodeSize(node), node.label);
    const p = paint(node, shape.fill);
    parts.push(
      `<path d="${toSvgPath(shape.outline, node.x, node.y)}" fill="${p.fill}" stroke="${p.stroke}" stroke-width="1.75"${p.dash ? ' stroke-dasharray="6 4"' : ''}/>`,
    );
    if (shape.detail)
      parts.push(
        `<path d="${toSvgPath(shape.detail, node.x, node.y)}" fill="none" stroke="${shape.fill === 'solid' ? PAPER : p.stroke}" stroke-width="1.25"/>`,
      );
    for (const t of nodeTexts(node)) {
      parts.push(
        `<text x="${(node.x + t.x).toFixed(2)}" y="${(node.y + t.y).toFixed(2)}" font-size="${t.size}"${t.bold ? ' font-weight="bold"' : ''} fill="${textColor(t.role)}" text-anchor="${t.anchor}" dominant-baseline="central">${xml(t.text)}</text>`,
      );
    }
    if (node.link) {
      const badge = linkBadge(node);
      parts.push(
        `<path d="${toSvgPath(badge.circle, node.x, node.y)}" fill="${LINK}"/>`,
        `<path d="${toSvgPath(badge.arrow, node.x, node.y)}" fill="none" stroke="${PAPER}" stroke-width="1.6" stroke-linecap="round"/>`,
      );
    }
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
const MARGIN = 36;

interface PdfPage {
  readonly size: { readonly w: number; readonly h: number };
  readonly ops: string;
  /** Zonas que llevan a otra página (coordenadas de la página, origen arriba a la izquierda). */
  readonly links: readonly { readonly rect: Bounds; readonly target: string }[];
}

/** Dibujo de una página del proyecto: título, migas, diagrama, enlaces y leyenda. */
function pdfDiagramPage(
  page: Diagram,
  project: FlowProject,
  texts: ExportTexts,
  now: number,
  number: number,
): PdfPage {
  const bounds: Bounds = diagramBounds(page) ?? { x: 0, y: 0, w: 320, h: 160 };
  const landscape = bounds.w >= bounds.h;
  const size = landscape ? { w: A4.h, h: A4.w } : A4;
  const header = 66;
  const footer = 54;
  const area = {
    x: MARGIN,
    y: MARGIN + header,
    w: size.w - MARGIN * 2,
    h: size.h - MARGIN * 2 - header - footer,
  };
  const content = { x: bounds.x - 12, y: bounds.y - 12, w: bounds.w + 24, h: bounds.h + 24 };
  const scale = Math.min(area.w / content.w, area.h / content.h, 1.4);
  const offsetX = area.x + (area.w - content.w * scale) / 2 - content.x * scale;
  const offsetY = area.y + (area.h - content.h * scale) / 2 - content.y * scale;
  const links: { rect: Bounds; target: string }[] = [];

  const ops: string[] = [];
  ops.push(leftText(pageKindName(page, texts).toUpperCase(), MARGIN, MARGIN + 6, 8, LINK, 'F2'));
  ops.push(leftText(page.name || 'Diagrama', MARGIN, MARGIN + 26, 18, INK, 'F2'));
  ops.push(leftText(summaryLine(page, texts, now), MARGIN, MARGIN + 44, 9.5, MUTED));
  const parent = page.parentId ? pageById(project, page.parentId) : undefined;
  if (parent) {
    const back = texts.backTo.replace('{name}', parent.name);
    const width = textWidth(back, 9.5, true);
    const x = size.w - MARGIN - width;
    ops.push(leftText(back, x, MARGIN + 26, 9.5, LINK, 'F2'));
    ops.push(`${rgb(LINK)} RG 0.6 w ${n(x)} ${n(MARGIN + 28.5)} m ${n(x + width)} ${n(MARGIN + 28.5)} l S`);
    links.push({ rect: { x: x - 2, y: MARGIN + 14, w: width + 4, h: 18 }, target: parent.id });
  }
  ops.push(
    `${rgb('#cbd5e1')} RG 0.75 w ${n(MARGIN)} ${n(MARGIN + 56)} m ${n(size.w - MARGIN)} ${n(MARGIN + 56)} l S`,
  );

  ops.push('q', `${n(scale)} 0 0 ${n(scale)} ${n(offsetX)} ${n(offsetY)} cm`);
  if (pageType(page) === 'mockup') {
    const frame = DEVICE_FRAME[page.device ?? 'mobile'];
    ops.push(
      `${rgb('#f8fafc')} rg ${rgb(FRAME)} RG 2 w ${roundedRect(0, 0, frame.w, frame.h, page.device === 'web' ? 10 : 36)} B`,
    );
  }
  const nodes = nodeMap(page);
  ops.push('1 J 1 j');
  for (const edge of page.edges) {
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
  for (const node of page.nodes) {
    const shape = shapeOf(node.kind, nodeSize(node), node.label);
    const p = paint(node, shape.fill);
    if (p.fill === 'none')
      ops.push(`[4 3] 0 d ${rgb(p.stroke)} RG 1.25 w ${pathOps(shape.outline, node.x, node.y)} S [] 0 d`);
    else ops.push(`${rgb(p.fill)} rg ${rgb(p.stroke)} RG 1.75 w ${pathOps(shape.outline, node.x, node.y)} B`);
    if (shape.detail)
      ops.push(
        `${rgb(shape.fill === 'solid' ? PAPER : p.stroke)} RG 1.25 w ${pathOps(shape.detail, node.x, node.y)} S`,
      );
    for (const t of nodeTexts(node)) {
      const font = t.bold ? 'F2' : 'F1';
      const x = node.x + t.x;
      const y = node.y + t.y;
      const color = textColor(t.role);
      if (t.anchor === 'middle') ops.push(centeredText(t.text, x, y, t.size, color, font));
      else {
        const width = textWidth(t.text, t.size, t.bold);
        ops.push(
          leftText(t.text, t.anchor === 'end' ? x - width : x, y + t.size * 0.35, t.size, color, font),
        );
      }
    }
    const target = node.link ? pageById(project, node.link) : undefined;
    if (target && target.id !== page.id) {
      const badge = linkBadge(node);
      ops.push(
        `${rgb(LINK)} rg ${pathOps(badge.circle, node.x, node.y)} f`,
        `${rgb(PAPER)} RG 1.6 w ${pathOps(badge.arrow, node.x, node.y)} S`,
      );
      const { w, h } = nodeSize(node);
      links.push({
        rect: {
          x: offsetX + (node.x - w / 2) * scale,
          y: offsetY + (node.y - h / 2) * scale,
          w: w * scale,
          h: h * scale,
        },
        target: target.id,
      });
    }
  }
  for (const edge of page.edges) {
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

  // Leyenda (no en pantallas: sus elementos se explican solos) y pie.
  if (pageType(page) !== 'mockup') {
    let legendY = size.h - MARGIN - 34;
    ops.push(leftText(texts.legend, MARGIN, legendY + 3.5, 9, MUTED, 'F2'));
    const indent = MARGIN + textWidth(texts.legend, 9, true) + 12;
    let lx = indent;
    for (const kind of usedKinds(page)) {
      const color = kindHex(kind);
      if (lx + 14 + textWidth(texts.kinds[kind], 9) > size.w - MARGIN) {
        lx = indent;
        legendY += 15;
      }
      ops.push(`${rgb(tint(color, 0.12))} rg ${rgb(color)} RG 1 w ${n(lx)} ${n(legendY - 4)} 10 10 re B`);
      ops.push(leftText(texts.kinds[kind], lx + 14, legendY + 3.5, 9, INK));
      lx += 14 + textWidth(texts.kinds[kind], 9) + 16;
    }
  }
  ops.push(leftText(texts.footer, MARGIN, size.h - MARGIN, 8, MUTED));
  const label = texts.pageNumber.replace('{n}', String(number));
  ops.push(leftText(label, size.w - MARGIN - textWidth(label, 8), size.h - MARGIN, 8, MUTED));
  return { size, ops: ops.join('\n'), links };
}

/** Índice: cada página con su tipo y un enlace a ella (las hijas, con sangría). */
function pdfIndexPage(
  project: FlowProject,
  order: readonly Diagram[],
  texts: ExportTexts,
  now: number,
): PdfPage {
  const size = A4;
  const ops: string[] = [];
  const links: { rect: Bounds; target: string }[] = [];
  ops.push(leftText(projectName(project) || 'Diagrama', MARGIN, MARGIN + 22, 22, INK, 'F2'));
  const date = new Intl.DateTimeFormat(texts.locale, { dateStyle: 'long', timeStyle: 'short' }).format(now);
  ops.push(leftText(date, MARGIN, MARGIN + 42, 9.5, MUTED));
  ops.push(leftText(texts.contents, MARGIN, MARGIN + 82, 13, INK, 'F2'));
  let y = MARGIN + 108;
  order.forEach((page, i) => {
    if (y > size.h - MARGIN - 60) return;
    const depth = Math.min(4, depthOf(project, page));
    const x = MARGIN + 8 + depth * 18;
    const name = `${i + 2}. ${page.name || 'Diagrama'}`;
    ops.push(leftText(name, x, y, 11.5, LINK, 'F2'));
    const kind = pageKindName(page, texts);
    ops.push(leftText(kind, size.w - MARGIN - textWidth(kind, 9.5), y, 9.5, MUTED));
    links.push({ rect: { x: x - 2, y: y - 12, w: size.w - MARGIN - x, h: 17 }, target: page.id });
    y += 22;
  });
  ops.push(leftText(texts.linksNote, MARGIN, size.h - MARGIN - 18, 8.5, MUTED));
  ops.push(leftText(texts.footer, MARGIN, size.h - MARGIN, 8, MUTED));
  return { size, ops: ops.join('\n'), links };
}

function depthOf(project: FlowProject, page: Diagram): number {
  let depth = 0;
  let current = page;
  const seen = new Set([page.id]);
  while (current.parentId) {
    const parent = pageById(project, current.parentId);
    if (!parent || seen.has(parent.id)) break;
    seen.add(parent.id);
    depth += 1;
    current = parent;
  }
  return depth;
}

/** Orden de las páginas en el PDF: árbol (cada página seguida de sus hijas). */
function pdfOrder(project: FlowProject): Diagram[] {
  const out: Diagram[] = [];
  const seen = new Set<string>();
  const visit = (page: Diagram) => {
    if (seen.has(page.id)) return;
    seen.add(page.id);
    out.push(page);
    for (const child of project.pages) if (child.parentId === page.id) visit(child);
  };
  for (const page of project.pages) if (!page.parentId || !pageById(project, page.parentId)) visit(page);
  for (const page of project.pages) visit(page);
  return out;
}

/**
 * PDF del proyecto: con una sola página, solo el diagrama; con varias, un índice enlazado y una
 * página por diagrama, con marcadores y zonas que llevan a la página enlazada (subprocesos,
 * botones de pantallas y «Volver a…»).
 */
export function toPdf(input: FlowProject | Diagram, texts: ExportTexts, now = Date.now()): Uint8Array {
  const project = asProject(input);
  const order = pdfOrder(project);
  const pages: PdfPage[] = [];
  const withIndex = order.length > 1;
  if (withIndex) pages.push(pdfIndexPage(project, order, texts, now));
  order.forEach((page, i) => {
    pages.push(pdfDiagramPage(page, project, texts, now, i + (withIndex ? 2 : 1)));
  });
  // Página del PDF de cada página del proyecto (el índice no es destino de enlaces).
  const pdfIndexOf = new Map(order.map((p, i) => [p.id, i + (withIndex ? 1 : 0)] as const));

  // Objetos: 1 catálogo, 2 páginas, 3-4 fuentes, 5 info, 6 marcadores; luego, por página:
  // página, contenido y sus enlaces; al final, un objeto por marcador.
  const objects: string[] = [];
  const pageObj: number[] = [];
  let next = 7;
  const plan = pages.map((page) => {
    const self = next;
    const content = next + 1;
    const annots = page.links.map((_, i) => content + 1 + i);
    next = content + 1 + page.links.length;
    pageObj.push(self);
    return { self, content, annots };
  });
  const outlineStart = next;
  const date = new Date(now);
  const pad = (v: number) => String(v).padStart(2, '0');
  const stamp = `D:${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;

  objects[1] = `<< /Type /Catalog /Pages 2 0 R /Outlines 6 0 R${order.length > 1 ? ' /PageMode /UseOutlines' : ''} >>`;
  objects[2] = `<< /Type /Pages /Kids [${pageObj.map((o) => `${o} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  objects[5] = `<< /Title ${pdfTextHex(projectName(project))} /Producer (RONP Dev Studio) /CreationDate (${stamp}) >>`;
  const outlineCount = order.length;
  objects[6] =
    outlineCount > 0
      ? `<< /Type /Outlines /First ${outlineStart} 0 R /Last ${outlineStart + outlineCount - 1} 0 R /Count ${outlineCount} >>`
      : '<< /Type /Outlines /Count 0 >>';

  pages.forEach((page, i) => {
    const p = plan[i];
    if (!p) return;
    // Sistema de la página con el origen arriba a la izquierda (y hacia abajo), como en pantalla.
    const stream = `1 0 0 -1 0 ${n(page.size.h)} cm\n${page.ops}`;
    objects[p.self] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(page.size.w)} ${n(page.size.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${p.content} 0 R` +
      (p.annots.length ? ` /Annots [${p.annots.map((a) => `${a} 0 R`).join(' ')}]` : '') +
      ' >>';
    objects[p.content] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    page.links.forEach((link, j) => {
      const targetIndex = pdfIndexOf.get(link.target);
      const targetObj = targetIndex === undefined ? undefined : pageObj[targetIndex];
      const annot = p.annots[j];
      if (annot === undefined) return;
      // Coordenadas PDF: origen abajo a la izquierda.
      const x1 = link.rect.x;
      const x2 = link.rect.x + link.rect.w;
      const y1 = page.size.h - (link.rect.y + link.rect.h);
      const y2 = page.size.h - link.rect.y;
      objects[annot] = targetObj
        ? `<< /Type /Annot /Subtype /Link /Rect [${n(x1)} ${n(y1)} ${n(x2)} ${n(y2)}] /Border [0 0 0] /Dest [${targetObj} 0 R /Fit] >>`
        : `<< /Type /Annot /Subtype /Link /Rect [0 0 0 0] /Border [0 0 0] >>`;
    });
  });
  order.forEach((page, i) => {
    const obj = outlineStart + i;
    const target = pageObj[pdfIndexOf.get(page.id) ?? 0] ?? pageObj[0];
    const depth = depthOf(project, page);
    const title = `${depth ? '  '.repeat(Math.min(depth, 4)) : ''}${page.name || 'Diagrama'}`;
    objects[obj] =
      `<< /Title ${pdfTextHex(title)} /Parent 6 0 R` +
      (i > 0 ? ` /Prev ${obj - 1} 0 R` : '') +
      (i < order.length - 1 ? ` /Next ${obj + 1} 0 R` : '') +
      ` /Dest [${target} 0 R /Fit] >>`;
  });

  // Todo el archivo es ASCII: la posición en caracteres es la posición en bytes.
  let body = '%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n';
  const total = objects.length - 1;
  const offsets: number[] = [];
  for (let i = 1; i <= total; i++) {
    offsets.push(body.length);
    body += `${i} 0 obj\n${objects[i] ?? '<< >>'}\nendobj\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${total + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  body += `trailer\n<< /Size ${total + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(body.length);
  for (let i = 0; i < body.length; i++) bytes[i] = body.charCodeAt(i) & 255;
  return bytes;
}

function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
  const k = r * 0.5523;
  return pathOps(
    [
      ['M', x + r, y],
      ['L', x + w - r, y],
      ['C', x + w - r + k, y, x + w, y + r - k, x + w, y + r],
      ['L', x + w, y + h - r],
      ['C', x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h],
      ['L', x + r, y + h],
      ['C', x + r - k, y + h, x, y + h - r + k, x, y + h - r],
      ['L', x, y + r],
      ['C', x, y + r - k, x + r - k, y, x + r, y],
      ['Z'],
    ],
    0,
    0,
  );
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
  subprocess: 'shape=process;backgroundOutline=1;size=0.07;',
  table: 'rounded=1;arcSize=4;align=left;verticalAlign=top;spacingLeft=8;spacingTop=4;',
  note: 'shape=note;size=18;whiteSpace=wrap;',
  'ui-header': 'rounded=1;arcSize=10;align=left;spacingLeft=14;fontStyle=1;',
  'ui-text': 'text;align=left;spacingLeft=8;',
  'ui-button': 'rounded=1;arcSize=24;fontStyle=1;',
  'ui-input': 'rounded=1;arcSize=14;align=left;spacingLeft=12;',
  'ui-image': 'shape=image;verticalLabelPosition=bottom;verticalAlign=top;rounded=1;',
  'ui-card': 'rounded=1;arcSize=8;align=left;verticalAlign=top;spacingLeft=14;spacingTop=8;fontStyle=1;',
  'ui-list': 'rounded=1;arcSize=6;align=left;verticalAlign=top;spacingLeft=14;spacingTop=8;',
  'ui-nav': 'rounded=1;arcSize=10;',
};

const html = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Texto de la celda: tablas con sus campos, listas y menús con sus elementos. */
function drawioValue(node: FlowNode): string {
  if (node.kind === 'table') {
    const rows = (node.fields ?? []).map(
      (f) =>
        `${f.key ? `<b>${f.key.toUpperCase()}</b> ` : ''}${html(f.name)}${f.type ? ` <i>${html(f.type)}</i>` : ''}`,
    );
    return `<b>${html(node.label)}</b><hr>${rows.join('<br>')}`;
  }
  if (node.kind === 'ui-list')
    return node.label
      .split('|')
      .map((s) => html(s.trim()))
      .join('<br>');
  if (node.kind === 'ui-nav')
    return node.label
      .split('|')
      .map((s) => html(s.trim()))
      .join(' &nbsp;·&nbsp; ');
  return html(node.label);
}

function drawioCells(page: Diagram, project: FlowProject): string[] {
  const nodes = nodeMap(page);
  const bounds = diagramBounds(page) ?? { x: 0, y: 0, w: 0, h: 0 };
  const dx = PAD - bounds.x;
  const dy = PAD - bounds.y;
  const cells: string[] = [
    `<mxCell id="${page.id}-0"/>`,
    `<mxCell id="${page.id}-1" parent="${page.id}-0"/>`,
  ];
  const parent = `${page.id}-1`;
  if (pageType(page) === 'mockup') {
    const frame = DEVICE_FRAME[page.device ?? 'mobile'];
    cells.push(
      `<mxCell id="${page.id}-frame" value="" style="rounded=1;arcSize=${page.device === 'web' ? 2 : 8};fillColor=#f8fafc;strokeColor=${FRAME};strokeWidth=2;" vertex="1" parent="${parent}"><mxGeometry x="${n(dx)}" y="${n(dy)}" width="${frame.w}" height="${frame.h}" as="geometry"/></mxCell>`,
    );
  }
  for (const node of page.nodes) {
    const { w, h } = nodeSize(node);
    const shape = shapeOf(node.kind, { w, h }, node.label);
    const p = paint(node, shape.fill);
    const fill = p.fill === 'none' ? 'none' : p.fill;
    const font = shape.fill === 'solid' ? PAPER : INK;
    const target = node.link ? pageById(project, node.link) : undefined;
    const link = target ? ` link="data:page/id,${target.id}"` : '';
    const style = `${DRAWIO_SHAPE[node.kind]}whiteSpace=wrap;html=1;fillColor=${fill};strokeColor=${p.stroke};strokeWidth=2;fontColor=${font};fontSize=${isUiKind(node.kind) ? 13 : 13};${p.dash ? 'dashed=1;' : ''}`;
    cells.push(
      `<mxCell id="${node.id}" value="${xml(drawioValue(node))}" style="${style}" vertex="1" parent="${parent}"${link}><mxGeometry x="${n(node.x - w / 2 + dx)}" y="${n(node.y - h / 2 + dy)}" width="${w}" height="${h}" as="geometry"/></mxCell>`,
    );
  }
  for (const edge of page.edges) {
    const color = edgeHex(edge, nodes);
    const style = `edgeStyle=orthogonalEdgeStyle;rounded=1;curved=1;html=1;endArrow=block;endFill=1;strokeWidth=2;strokeColor=${color};fontColor=${INK};fontSize=${EDGE_LABEL_SIZE};labelBackgroundColor=${PAPER};`;
    cells.push(
      `<mxCell id="${edge.id}" value="${xml(html(edge.label))}" style="${style}" edge="1" parent="${parent}" source="${edge.from}" target="${edge.to}"><mxGeometry relative="1" as="geometry"/></mxCell>`,
    );
  }
  return cells;
}

/**
 * Archivo editable en diagrams.net (draw.io): una pestaña por página, mismas posiciones, formas,
 * colores y textos; los subprocesos y botones enlazan a su página (clic en diagrams.net).
 */
export function toDrawio(input: FlowProject | Diagram, now = Date.now()): string {
  const project = asProject(input);
  return [
    `<mxfile host="RONP Dev Studio" modified="${new Date(now).toISOString()}" type="device" pages="${project.pages.length}">`,
    ...pdfOrder(project).flatMap((page) => [
      `<diagram id="${page.id}" name="${xml(page.name)}">`,
      '<mxGraphModel grid="1" gridSize="8" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0">',
      `<root>${drawioCells(page, project).join('')}</root>`,
      '</mxGraphModel>',
      '</diagram>',
    ]),
    '</mxfile>',
  ].join('\n');
}

/* ── JSON propio ─────────────────────────────────────────────────────────────────────────── */

export const FLOW_FORMAT = 'ronp-flow';

export function toFlowJson(input: FlowProject | Diagram): string {
  return JSON.stringify({ format: FLOW_FORMAT, version: 2, project: asProject(input) }, null, 2);
}

/** Acepta el JSON propio (v2 con proyecto, v1 con diagrama) o un diagrama suelto. */
export function parseFlowJson(text: string): unknown {
  const data = JSON.parse(text) as { format?: unknown; project?: unknown; diagram?: unknown } | null;
  if (data?.format !== FLOW_FORMAT) return data;
  return data.project ?? data.diagram;
}
