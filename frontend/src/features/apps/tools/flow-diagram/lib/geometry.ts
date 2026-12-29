import { NODE_SIZE, type Diagram, type FlowNode, type NodeKind } from './model';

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

/** Ancho útil para el texto dentro de cada forma (el rombo deja menos espacio). */
export const labelWidth = (kind: NodeKind) => NODE_SIZE[kind].w * (kind === 'decision' ? 0.62 : 1) - 28;
export const labelLines = (node: Pick<FlowNode, 'kind' | 'label'>) =>
  wrapText(node.label, labelWidth(node.kind), LABEL_SIZE, node.kind === 'decision' ? 3 : 2);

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

export interface Shape {
  /** Contorno relleno de la forma (centrada en 0,0). */
  readonly outline: readonly Cmd[];
  /** Trazo de detalle sin relleno (borde superior del cilindro). */
  readonly detail?: readonly Cmd[];
}

export function shapeOf(kind: NodeKind): Shape {
  const { w, h } = NODE_SIZE[kind];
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
  }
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
    const { w, h } = NODE_SIZE[node.kind];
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

export function anchor(node: Pick<FlowNode, 'kind' | 'x' | 'y'>, side: Side): Point {
  const { w, h } = NODE_SIZE[node.kind];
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
  const fromSize = NODE_SIZE[from.kind];
  const toSize = NODE_SIZE[to.kind];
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

export function diagramBounds(diagram: Pick<Diagram, 'nodes' | 'edges'>): Bounds | null {
  if (!diagram.nodes.length) return null;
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
  const byId = new Map(diagram.nodes.map((n) => [n.id, n] as const));
  for (const node of diagram.nodes) {
    const { w, h } = NODE_SIZE[node.kind];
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
