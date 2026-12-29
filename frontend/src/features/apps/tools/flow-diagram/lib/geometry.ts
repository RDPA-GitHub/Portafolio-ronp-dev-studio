import {
  DEVICE_FRAME,
  NODE_SIZE,
  TABLE_HEADER,
  TABLE_ROW,
  nodeSize,
  pageType,
  type Diagram,
  type FlowNode,
  type NodeKind,
} from './model';

/*
 * Geometría compartida por la pantalla (SVG), el PDF y el SVG exportado: formas como listas de
 * comandos, curvas de las conexiones y corte de texto con métricas fijas (Helvetica), para que
 * el PDF quede igual a lo que se ve.
 */

export type Cmd =
  | readonly ['M', number, number]
  | readonly ['L', number, number]
  | readonly ['C', number, number, number, number, number, number]
  | readonly ['Z'];

export interface Point {
  readonly x: number;
  readonly y: number;
}

export const LABEL_SIZE = 13;
export const EDGE_LABEL_SIZE = 11;
export const LINE_HEIGHT = 1.25;

/* ── Métricas de Helvetica (AFM estándar, milésimas de em) ───────────────────────────────── */

const ASCII_WIDTHS = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556,
  556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278,
  500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469,
  556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500,
  278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];
const EXTRA_WIDTHS: Readonly<Record<string, number>> = {
  '¿': 611,
  '¡': 333,
  '«': 556,
  '»': 556,
  '°': 400,
  '·': 278,
  '–': 556,
  '—': 1000,
  '…': 1000,
  '•': 350,
  '€': 556,
  '‘': 222,
  '’': 222,
  '“': 333,
  '”': 333,
};

function charWidth(char: string): number {
  const code = char.charCodeAt(0);
  if (code >= 32 && code <= 126) return ASCII_WIDTHS[code - 32] ?? 556;
  const extra = EXTRA_WIDTHS[char];
  if (extra !== undefined) return extra;
  // Letras con tilde o diéresis miden lo mismo que la letra base.
  const base = char.normalize('NFD').charAt(0);
  const baseCode = base.charCodeAt(0);
  if (base !== char && baseCode >= 32 && baseCode <= 126) return ASCII_WIDTHS[baseCode - 32] ?? 556;
  return 556;
}

export function textWidth(text: string, size: number, bold = false): number {
  let total = 0;
  for (const char of text) total += charWidth(char);
  return (total * size * (bold ? 1.06 : 1)) / 1000;
}

/** Corta un texto en líneas que caben en maxWidth; la última lleva «…» si sobra texto. */
export function wrapText(text: string, maxWidth: number, size: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  const fit = (word: string) => {
    // Una palabra más larga que la línea se parte por caracteres.
    let rest = word;
    while (textWidth(rest, size) > maxWidth && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && textWidth(rest.slice(0, cut), size) > maxWidth) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    return rest;
  };
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (textWidth(candidate, size) <= maxWidth) line = candidate;
    else {
      if (line) lines.push(line);
      line = fit(word);
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = `${kept[maxLines - 1] ?? ''}…`;
  while (textWidth(last, size) > maxWidth && last.length > 1) last = `${last.slice(0, -2)}…`;
  kept[maxLines - 1] = last;
  return kept;
}

type Sized = Pick<FlowNode, 'kind' | 'label' | 'fields' | 'w' | 'h'>;

/** Ancho útil para el texto dentro de cada forma (el rombo y el subproceso dejan menos espacio). */
export const labelWidth = (node: Pick<FlowNode, 'kind' | 'fields' | 'w' | 'h'>) =>
  nodeSize(node).w * (node.kind === 'decision' ? 0.62 : 1) - (node.kind === 'subprocess' ? 52 : 28);
export const labelLines = (node: Sized) =>
  wrapText(
    node.label,
    labelWidth(node),
    LABEL_SIZE,
    node.kind === 'decision' ? 3 : node.kind === 'note' ? 4 : 2,
  );

/** Texto ya ubicado (relativo al centro de la forma), igual en pantalla, PDF y SVG. */
export interface TextLine {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly size: number;
  readonly bold?: boolean;
  readonly anchor: 'start' | 'middle' | 'end';
  /** ink: texto normal; muted: secundario; onAccent: sobre relleno de color. */
  readonly role: 'ink' | 'muted' | 'onAccent';
}

/** Elementos de una lista o de una barra de navegación: «Inicio | Buscar | Perfil». */
export const itemsOf = (label: string, max: number) =>
  label
    .split('|')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, max);

const fitLine = (text: string, width: number, size: number) => wrapText(text, width, size, 1)[0] ?? '';

export function nodeTexts(node: Sized): TextLine[] {
  const { w, h } = nodeSize(node);
  const x0 = -w / 2;
  const y0 = -h / 2;
  const x1 = w / 2;
  const lead = LABEL_SIZE * LINE_HEIGHT;
  const centered = (lines: readonly string[], dy = 0, role: TextLine['role'] = 'ink', size = LABEL_SIZE) => {
    const step = size * LINE_HEIGHT;
    const top = dy - ((lines.length - 1) * step) / 2;
    return lines.map((text, i) => ({ x: 0, y: top + i * step, text, size, anchor: 'middle' as const, role }));
  };
  switch (node.kind) {
    case 'table': {
      const out: TextLine[] = [
        {
          x: 0,
          y: y0 + TABLE_HEADER / 2,
          text: fitLine(node.label || '—', w - 24, LABEL_SIZE),
          size: LABEL_SIZE,
          bold: true,
          anchor: 'middle',
          role: 'ink',
        },
      ];
      (node.fields ?? []).forEach((field, i) => {
        const y = y0 + TABLE_HEADER + TABLE_ROW * i + TABLE_ROW / 2 + 4;
        if (field.key)
          out.push({
            x: x0 + 10,
            y,
            text: field.key.toUpperCase(),
            size: 9,
            bold: true,
            anchor: 'start',
            role: 'muted',
          });
        const typeWidth = field.type ? textWidth(field.type, 11) + 8 : 0;
        out.push({
          x: x0 + 36,
          y,
          text: fitLine(field.name || '—', w - 48 - typeWidth, 12),
          size: 12,
          anchor: 'start',
          role: 'ink',
        });
        if (field.type)
          out.push({
            x: x1 - 10,
            y,
            text: fitLine(field.type, w / 2, 11),
            size: 11,
            anchor: 'end',
            role: 'muted',
          });
      });
      return out;
    }
    case 'ui-header':
      return [
        {
          x: x0 + 16,
          y: 0,
          text: fitLine(node.label, w - 32, 15),
          size: 15,
          bold: true,
          anchor: 'start',
          role: 'ink',
        },
      ];
    case 'ui-text': {
      const max = Math.max(1, Math.floor((h - 8) / lead));
      const lines = wrapText(node.label, w - 16, LABEL_SIZE, max);
      const top = -((lines.length - 1) * lead) / 2;
      return lines.map((text, i) => ({
        x: x0 + 8,
        y: top + i * lead,
        text,
        size: LABEL_SIZE,
        anchor: 'start',
        role: 'ink',
      }));
    }
    case 'ui-button':
      return [
        {
          x: 0,
          y: 0,
          text: fitLine(node.label, w - 24, 14),
          size: 14,
          bold: true,
          anchor: 'middle',
          role: 'onAccent',
        },
      ];
    case 'ui-input':
      return [
        {
          x: x0 + 14,
          y: 0,
          text: fitLine(node.label, w - 28, LABEL_SIZE),
          size: LABEL_SIZE,
          anchor: 'start',
          role: 'muted',
        },
      ];
    case 'ui-image':
      return [
        {
          x: 0,
          y: h / 2 - 16,
          text: fitLine(node.label, w - 24, 12),
          size: 12,
          anchor: 'middle',
          role: 'muted',
        },
      ];
    case 'ui-card': {
      const lines = wrapText(node.label, w - 32, 14, Math.max(1, Math.floor((h - 24) / 20)));
      return lines.map((text, i) => ({
        x: x0 + 16,
        y: y0 + 26 + i * 20,
        text,
        size: 14,
        bold: i === 0,
        anchor: 'start',
        role: i === 0 ? 'ink' : 'muted',
      }));
    }
    case 'ui-list': {
      const items = itemsOf(node.label, 8);
      const rowH = h / Math.max(1, items.length);
      return items.flatMap((item, i) => {
        const y = y0 + rowH * (i + 0.5);
        return [
          {
            x: x0 + 16,
            y,
            text: fitLine(item, w - 48, LABEL_SIZE),
            size: LABEL_SIZE,
            anchor: 'start' as const,
            role: 'ink' as const,
          },
          { x: x1 - 16, y, text: '>', size: LABEL_SIZE, anchor: 'end' as const, role: 'muted' as const },
        ];
      });
    }
    case 'ui-nav': {
      const items = itemsOf(node.label, 6);
      const n = Math.max(1, items.length);
      if (w >= h)
        return items.map((item, i) => ({
          x: x0 + (w * (i + 0.5)) / n,
          y: 0,
          text: fitLine(item, w / n - 8, 12),
          size: 12,
          bold: i === 0,
          anchor: 'middle',
          role: i === 0 ? 'ink' : 'muted',
        }));
      return items.map((item, i) => ({
        x: x0 + 16,
        y: y0 + 28 + i * 36,
        text: fitLine(item, w - 32, 13),
        size: 13,
        bold: i === 0,
        anchor: 'start',
        role: i === 0 ? 'ink' : 'muted',
      }));
    }
    default:
      return centered(labelLines(node), node.kind === 'data' ? 5 : 0);
  }
}

/* ── Formas ──────────────────────────────────────────────────────────────────────────────── */

const K = 0.5523;

function roundedRect(w: number, h: number, r: number): Cmd[] {
  const x0 = -w / 2;
  const y0 = -h / 2;
  const x1 = w / 2;
  const y1 = h / 2;
  const k = r * K;
  return [
    ['M', x0 + r, y0],
    ['L', x1 - r, y0],
    ['C', x1 - r + k, y0, x1, y0 + r - k, x1, y0 + r],
    ['L', x1, y1 - r],
    ['C', x1, y1 - r + k, x1 - r + k, y1, x1 - r, y1],
    ['L', x0 + r, y1],
    ['C', x0 + r - k, y1, x0, y1 - r + k, x0, y1 - r],
    ['L', x0, y0 + r],
    ['C', x0, y0 + r - k, x0 + r - k, y0, x0 + r, y0],
    ['Z'],
  ];
}

/** Arco frontal de una elipse (de izquierda a derecha) con dos curvas de Bézier. */
function halfEllipse(cx: number, cy: number, rx: number, ry: number): Cmd[] {
  return [
    ['M', cx - rx, cy],
    ['C', cx - rx, cy + ry * K, cx - rx * K, cy + ry, cx, cy + ry],
    ['C', cx + rx * K, cy + ry, cx + rx, cy + ry * K, cx + rx, cy],
  ];
}

export const IO_SKEW = 20;
const CYL_RY = 10;

/** Relleno: tint (suave del color), solid (color pleno), paper (blanco), ghost (sin relleno, guía). */
export type Fill = 'tint' | 'solid' | 'paper' | 'ghost';

export interface Shape {
  /** Contorno relleno de la forma (centrada en 0,0). */
  readonly outline: readonly Cmd[];
  /** Trazo de detalle sin relleno (borde superior del cilindro, separadores). */
  readonly detail?: readonly Cmd[];
  readonly fill?: Fill;
}

const line = (x1: number, y1: number, x2: number, y2: number): Cmd[] => [
  ['M', x1, y1],
  ['L', x2, y2],
];

/** Forma de una figura: por su tipo, con el tamaño real (tablas y pantallas varían). */
export function shapeOf(
  kind: NodeKind,
  size: { readonly w: number; readonly h: number } = NODE_SIZE[kind],
  label = '',
): Shape {
  const { w, h } = size;
  const x0 = -w / 2;
  const x1 = w / 2;
  const y0 = -h / 2;
  const y1 = h / 2;
  switch (kind) {
    case 'start':
    case 'end':
      return { outline: roundedRect(w, h, h / 2) };
    case 'process':
      return { outline: roundedRect(w, h, 10) };
    case 'decision':
      return { outline: [['M', 0, y0], ['L', x1, 0], ['L', 0, y1], ['L', x0, 0], ['Z']] };
    case 'io':
      return {
        outline: [['M', x0 + IO_SKEW, y0], ['L', x1, y0], ['L', x1 - IO_SKEW, y1], ['L', x0, y1], ['Z']],
      };
    case 'data': {
      const top = y0 + CYL_RY;
      const bottom = y1 - CYL_RY;
      return {
        outline: cylinderOutline(w / 2, top, bottom),
        detail: halfEllipse(0, top, w / 2, CYL_RY),
      };
    }
    case 'document': {
      const wave = 9;
      return {
        outline: [
          ['M', x0 + 8, y0],
          ['L', x1 - 8, y0],
          ['C', x1 - 3.6, y0, x1, y0 + 3.6, x1, y0 + 8],
          ['L', x1, y1 - wave],
          ['C', x1 - w * 0.25, y1 - wave * 2.6, x1 - w * 0.5, y1 + wave * 0.6, 0, y1 - wave * 0.4],
          ['C', x0 + w * 0.3, y1 - wave * 1.4, x0 + w * 0.12, y1 + wave * 0.4, x0, y1 - wave * 0.2],
          ['L', x0, y0 + 8],
          ['C', x0, y0 + 3.6, x0 + 3.6, y0, x0 + 8, y0],
          ['Z'],
        ],
      };
    }
    case 'subprocess':
      return {
        outline: roundedRect(w, h, 8),
        detail: [...line(x0 + 13, y0, x0 + 13, y1), ...line(x1 - 13, y0, x1 - 13, y1)],
      };
    case 'table':
      return { outline: roundedRect(w, h, 8), detail: line(x0, y0 + TABLE_HEADER, x1, y0 + TABLE_HEADER) };
    case 'note': {
      const fold = 18;
      return {
        outline: [
          ['M', x0, y0],
          ['L', x1 - fold, y0],
          ['L', x1, y0 + fold],
          ['L', x1, y1],
          ['L', x0, y1],
          ['Z'],
        ],
        detail: [
          ['M', x1 - fold, y0],
          ['L', x1 - fold, y0 + fold],
          ['L', x1, y0 + fold],
        ],
      };
    }
    case 'ui-header':
      return { outline: roundedRect(w, h, 6) };
    case 'ui-text':
      return { outline: roundedRect(w, h, 4), fill: 'ghost' };
    case 'ui-button':
      return { outline: roundedRect(w, h, Math.min(12, h / 2)), fill: 'solid' };
    case 'ui-input':
      return { outline: roundedRect(w, h, 8), fill: 'paper' };
    case 'ui-image':
      return {
        outline: roundedRect(w, h, 8),
        detail: [...line(x0 + 8, y0 + 8, x1 - 8, y1 - 8), ...line(x1 - 8, y0 + 8, x0 + 8, y1 - 8)],
      };
    case 'ui-card':
      return { outline: roundedRect(w, h, 12), fill: 'paper' };
    case 'ui-list': {
      const rows = Math.max(1, itemsOf(label, 8).length);
      const detail: Cmd[] = [];
      for (let i = 1; i < rows; i++)
        detail.push(...line(x0 + 12, y0 + (h * i) / rows, x1 - 12, y0 + (h * i) / rows));
      return { outline: roundedRect(w, h, 8), fill: 'paper', ...(detail.length ? { detail } : {}) };
    }
    case 'ui-nav':
      return { outline: roundedRect(w, h, 6) };
  }
}

/** Distintivo de «tiene enlace» (círculo con flecha), en la esquina superior derecha. */
export function linkBadge(node: Pick<FlowNode, 'kind' | 'fields' | 'w' | 'h'>): {
  readonly cx: number;
  readonly cy: number;
  readonly circle: readonly Cmd[];
  readonly arrow: readonly Cmd[];
} {
  const { w, h } = nodeSize(node);
  const cx = w / 2 - 2;
  const cy = -h / 2 + 2;
  const r = 9;
  const k = r * K;
  return {
    cx,
    cy,
    circle: [
      ['M', cx - r, cy],
      ['C', cx - r, cy - k, cx - k, cy - r, cx, cy - r],
      ['C', cx + k, cy - r, cx + r, cy - k, cx + r, cy],
      ['C', cx + r, cy + k, cx + k, cy + r, cx, cy + r],
      ['C', cx - k, cy + r, cx - r, cy + k, cx - r, cy],
      ['Z'],
    ],
    arrow: [
      ['M', cx - 3.5, cy + 3.5],
      ['L', cx + 3.5, cy - 3.5],
      ['M', cx - 1, cy - 3.5],
      ['L', cx + 3.5, cy - 3.5],
      ['L', cx + 3.5, cy + 1],
    ],
  };
}

/** Contorno del cilindro: arco superior trasero, lado derecho, arco inferior frontal, lado izquierdo. */
function cylinderOutline(rx: number, top: number, bottom: number): Cmd[] {
  return [
    ['M', -rx, top],
    ['C', -rx, top - CYL_RY * K, -rx * K, top - CYL_RY, 0, top - CYL_RY],
    ['C', rx * K, top - CYL_RY, rx, top - CYL_RY * K, rx, top],
    ['L', rx, bottom],
    ['C', rx, bottom + CYL_RY * K, rx * K, bottom + CYL_RY, 0, bottom + CYL_RY],
    ['C', -rx * K, bottom + CYL_RY, -rx, bottom + CYL_RY * K, -rx, bottom],
    ['Z'],
  ];
}

const num = (value: number) => (Math.round(value * 100) / 100).toString();

export function toSvgPath(cmds: readonly Cmd[], dx = 0, dy = 0): string {
  return cmds
    .map((c) => {
      switch (c[0]) {
        case 'M':
        case 'L':
          return `${c[0]}${num(c[1] + dx)} ${num(c[2] + dy)}`;
        case 'C':
          return `C${num(c[1] + dx)} ${num(c[2] + dy)} ${num(c[3] + dx)} ${num(c[4] + dy)} ${num(c[5] + dx)} ${num(c[6] + dy)}`;
        case 'Z':
          return 'Z';
      }
    })
    .join('');
}

/** ¿El punto cae dentro del rectángulo de la forma? (con margen, para soltar conexiones). */
export function hitNode(nodes: readonly FlowNode[], point: Point, margin = 6): FlowNode | undefined {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i];
    if (!node) continue;
    const { w, h } = nodeSize(node);
    if (Math.abs(point.x - node.x) <= w / 2 + margin && Math.abs(point.y - node.y) <= h / 2 + margin)
      return node;
  }
  return undefined;
}

/* ── Conexiones ──────────────────────────────────────────────────────────────────────────── */

export type Side = 'top' | 'right' | 'bottom' | 'left';

const NORMAL: Readonly<Record<Side, Point>> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

export function anchor(node: Pick<FlowNode, 'kind' | 'x' | 'y' | 'fields' | 'w' | 'h'>, side: Side): Point {
  const { w, h } = nodeSize(node);
  // En el paralelogramo los lados izquierdo y derecho están inclinados: se usa su punto medio.
  const inset = node.kind === 'io' ? IO_SKEW / 2 : 0;
  switch (side) {
    case 'top':
      return { x: node.x, y: node.y - h / 2 };
    case 'bottom':
      return { x: node.x, y: node.y + h / 2 };
    case 'left':
      return { x: node.x - w / 2 + inset, y: node.y };
    case 'right':
      return { x: node.x + w / 2 - inset, y: node.y };
  }
}

export interface EdgeGeometry {
  readonly start: Point;
  readonly c1: Point;
  readonly c2: Point;
  /** Fin de la línea (base de la flecha). */
  readonly end: Point;
  /** Punta de la flecha (borde de la forma de destino). */
  readonly tip: Point;
  readonly arrow: readonly [Point, Point, Point];
  readonly mid: Point;
  readonly path: string;
}

export const ARROW = 10;

/** Elige los lados por la posición relativa; las vueltas hacia arriba rodean por la derecha. */
export function edgeSides(from: FlowNode, to: FlowNode): readonly [Side, Side] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const fromSize = nodeSize(from);
  const toSize = nodeSize(to);
  const verticalGap = Math.abs(dy) - (fromSize.h + toSize.h) / 2;
  const horizontalGap = Math.abs(dx) - (fromSize.w + toSize.w) / 2;
  if (dy < 0 && horizontalGap < 0) return ['right', 'right'];
  // Las ramas de una decisión salen por los vértices laterales y bajan a la forma siguiente.
  if (from.kind === 'decision' && Math.abs(dx) >= fromSize.w / 2 && dy >= fromSize.h / 2)
    return [dx >= 0 ? 'right' : 'left', 'top'];
  if (verticalGap >= 24 || verticalGap > horizontalGap)
    return dy >= 0 ? ['bottom', 'top'] : ['top', 'bottom'];
  return dx >= 0 ? ['right', 'left'] : ['left', 'right'];
}

const at = (p0: Point, c1: Point, c2: Point, p3: Point, t: number): Point => {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p3.y,
  };
};

export function edgeGeometry(from: FlowNode, to: FlowNode): EdgeGeometry {
  const [fromSide, toSide] = edgeSides(from, to);
  const start = anchor(from, fromSide);
  const tip = anchor(to, toSide);
  const n1 = NORMAL[fromSide];
  const n2 = NORMAL[toSide];
  const distance = Math.hypot(tip.x - start.x, tip.y - start.y);
  const loop = fromSide === toSide;
  const reach = loop ? Math.max(56, Math.abs(tip.y - start.y) * 0.35) : Math.max(28, distance * 0.42);
  const end = { x: tip.x + n2.x * ARROW, y: tip.y + n2.y * ARROW };
  const c1 = { x: start.x + n1.x * reach, y: start.y + n1.y * reach };
  const c2 = { x: end.x + n2.x * reach, y: end.y + n2.y * reach };
  // La flecha apunta hacia dentro de la forma (contra la normal del lado de llegada).
  const px = -n2.y;
  const py = n2.x;
  const half = ARROW * 0.55;
  const arrow: readonly [Point, Point, Point] = [
    tip,
    { x: end.x + px * half, y: end.y + py * half },
    { x: end.x - px * half, y: end.y - py * half },
  ];
  const mid = at(start, c1, c2, end, 0.5);
  const path = toSvgPath([
    ['M', start.x, start.y],
    ['C', c1.x, c1.y, c2.x, c2.y, end.x, end.y],
  ]);
  return { start, c1, c2, end, tip, arrow, mid, path };
}

/* ── Límites ─────────────────────────────────────────────────────────────────────────────── */

export interface Bounds {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export function diagramBounds(diagram: Pick<Diagram, 'nodes' | 'edges' | 'type' | 'device'>): Bounds | null {
  const frame = pageType(diagram) === 'mockup' ? DEVICE_FRAME[diagram.device ?? 'mobile'] : null;
  if (!diagram.nodes.length && !frame) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (x: number, y: number) => {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  if (frame) {
    add(0, 0);
    add(frame.w, frame.h);
  }
  const byId = new Map(diagram.nodes.map((n) => [n.id, n] as const));
  for (const node of diagram.nodes) {
    const { w, h } = nodeSize(node);
    add(node.x - w / 2, node.y - h / 2);
    add(node.x + w / 2, node.y + h / 2);
  }
  for (const edge of diagram.edges) {
    const from = byId.get(edge.from);
    const to = byId.get(edge.to);
    if (!from || !to) continue;
    const g = edgeGeometry(from, to);
    // El punto medio de la curva acota bien las vueltas laterales.
    add(g.mid.x - 8, g.mid.y);
    add(g.mid.x + 8, g.mid.y);
    if (edge.label) {
      const half = textWidth(edge.label, EDGE_LABEL_SIZE) / 2 + 10;
      add(g.mid.x - half, g.mid.y - 12);
      add(g.mid.x + half, g.mid.y + 12);
    }
  }
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}
