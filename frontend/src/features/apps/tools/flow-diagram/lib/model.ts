/*
 * Modelo de un diagrama de flujo: formas (nodos) y conexiones dirigidas (aristas).
 * Todo es inmutable y puro: el editor, las exportaciones y las pruebas usan estas funciones.
 */

export const NODE_KINDS = ['start', 'process', 'decision', 'io', 'data', 'document', 'end'] as const;
export type NodeKind = (typeof NODE_KINDS)[number];

export const EDGE_COLORS = [
  'auto',
  'blue',
  'green',
  'amber',
  'red',
  'violet',
  'cyan',
  'pink',
  'slate',
] as const;
export type EdgeColor = (typeof EDGE_COLORS)[number];

export interface FlowNode {
  readonly id: string;
  readonly kind: NodeKind;
  readonly label: string;
  /** Centro de la forma, en unidades del diagrama. */
  readonly x: number;
  readonly y: number;
}

export interface FlowEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly label: string;
  readonly color: EdgeColor;
}

export interface Diagram {
  readonly id: string;
  readonly name: string;
  readonly nodes: readonly FlowNode[];
  readonly edges: readonly FlowEdge[];
  readonly createdAt: number;
  readonly updatedAt: number;
}

export const MAX_NODES = 150;
export const MAX_EDGES = 300;
export const MAX_LABEL = 80;
export const MAX_NAME = 80;
export const GRID = 8;
const MAX_COORD = 20000;

/** Tamaño fijo por tipo: la misma geometría en pantalla, PDF, SVG y .drawio. */
export const NODE_SIZE: Readonly<Record<NodeKind, { readonly w: number; readonly h: number }>> = {
  start: { w: 152, h: 56 },
  end: { w: 152, h: 56 },
  process: { w: 176, h: 68 },
  decision: { w: 184, h: 104 },
  io: { w: 184, h: 68 },
  data: { w: 160, h: 84 },
  document: { w: 176, h: 76 },
};

/** Paleta: tonos medios que contrastan (≥3:1) sobre fondo claro; en oscuro el CSS los aclara. */
export const COLOR_HEX: Readonly<Record<Exclude<EdgeColor, 'auto'>, string>> = {
  blue: '#2563eb',
  green: '#059669',
  amber: '#d97706',
  red: '#dc2626',
  violet: '#7c3aed',
  cyan: '#0891b2',
  pink: '#db2777',
  slate: '#64748b',
};

export const KIND_COLOR: Readonly<Record<NodeKind, Exclude<EdgeColor, 'auto'>>> = {
  start: 'green',
  end: 'red',
  process: 'blue',
  decision: 'amber',
  io: 'violet',
  data: 'cyan',
  document: 'pink',
};

export const kindHex = (kind: NodeKind) => COLOR_HEX[KIND_COLOR[kind]];

/** Color de una conexión: el elegido o, en «auto», el del tipo de forma de la que sale. */
export function edgeHex(edge: FlowEdge, nodes: ReadonlyMap<string, FlowNode>): string {
  if (edge.color !== 'auto') return COLOR_HEX[edge.color];
  const from = nodes.get(edge.from);
  return from ? kindHex(from.kind) : COLOR_HEX.slate;
}

export const nodeMap = (diagram: Pick<Diagram, 'nodes'>) =>
  new Map(diagram.nodes.map((node) => [node.id, node] as const));

/* ── Identificadores ─────────────────────────────────────────────────────────────────────── */

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  const random = Array.from(bytes, (b) => b.toString(36).padStart(2, '0')).join('');
  return `${prefix}-${random}${counter.toString(36)}`;
}

/* ── Saneamiento ─────────────────────────────────────────────────────────────────────────── */

const ID = /^[A-Za-z0-9_-]{1,64}$/;
// eslint-disable-next-line no-control-regex -- quita caracteres de control de textos importados.
const CONTROL = /[\u0000-\u0009\u000B-\u001F\u007F]/g;

export const cleanText = (value: unknown, max: number): string =>
  typeof value === 'string' ? value.replace(CONTROL, '').slice(0, max) : '';

const clampCoord = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.round(Math.max(-MAX_COORD, Math.min(MAX_COORD, value)))
    : null;

const isOneOf = <T extends string>(value: unknown, allowed: readonly T[]): value is T =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value);

const time = (value: unknown, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : fallback;

/**
 * Valida un diagrama que viene de fuera (localStorage o archivo importado): descarta lo inválido
 * campo por campo y nunca lanza. Devuelve null si no es reconocible como diagrama.
 */
export function sanitizeDiagram(raw: unknown, now = Date.now()): Diagram | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.nodes) || !Array.isArray(data.edges)) return null;
  const nodes: FlowNode[] = [];
  const seen = new Set<string>();
  for (const item of data.nodes.slice(0, MAX_NODES) as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const n = item as Record<string, unknown>;
    const x = clampCoord(n.x);
    const y = clampCoord(n.y);
    if (typeof n.id !== 'string' || !ID.test(n.id) || seen.has(n.id)) continue;
    if (!isOneOf(n.kind, NODE_KINDS) || x === null || y === null) continue;
    seen.add(n.id);
    nodes.push({ id: n.id, kind: n.kind, label: cleanText(n.label, MAX_LABEL), x, y });
  }
  const edges: FlowEdge[] = [];
  const pairs = new Set<string>();
  for (const item of data.edges.slice(0, MAX_EDGES) as unknown[]) {
    if (typeof item !== 'object' || item === null) continue;
    const e = item as Record<string, unknown>;
    if (typeof e.id !== 'string' || !ID.test(e.id) || seen.has(e.id)) continue;
    if (typeof e.from !== 'string' || typeof e.to !== 'string') continue;
    const pair = `${e.from}>${e.to}`;
    if (e.from === e.to || !seen.has(e.from) || !seen.has(e.to) || pairs.has(pair)) continue;
    seen.add(e.id);
    pairs.add(pair);
    edges.push({
      id: e.id,
      from: e.from,
      to: e.to,
      label: cleanText(e.label, MAX_LABEL),
      color: isOneOf(e.color, EDGE_COLORS) ? e.color : 'auto',
    });
  }
  const createdAt = time(data.createdAt, now);
  return {
    id: typeof data.id === 'string' && ID.test(data.id) ? data.id : uid('d'),
    name: cleanText(data.name, MAX_NAME).trim() || 'Diagrama',
    nodes,
    edges,
    createdAt,
    updatedAt: Math.max(createdAt, time(data.updatedAt, createdAt)),
  };
}

/* ── Operaciones de edición (puras) ──────────────────────────────────────────────────────── */

export const snap = (value: number) => Math.round(value / GRID) * GRID;

const touch = (diagram: Diagram, patch: Partial<Diagram>, now: number): Diagram => ({
  ...diagram,
  ...patch,
  updatedAt: Math.max(now, diagram.updatedAt),
});

export function emptyDiagram(name: string, now = Date.now()): Diagram {
  return {
    id: uid('d'),
    name: cleanText(name, MAX_NAME),
    nodes: [],
    edges: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function addNode(
  diagram: Diagram,
  kind: NodeKind,
  at: { readonly x: number; readonly y: number },
  label: string,
  now = Date.now(),
): { readonly diagram: Diagram; readonly id: string } | null {
  if (diagram.nodes.length >= MAX_NODES) return null;
  // Si el lugar está ocupado se desplaza en diagonal: los clics seguidos no apilan formas.
  let { x, y } = { x: snap(at.x), y: snap(at.y) };
  for (
    let i = 0;
    i < 40 && diagram.nodes.some((n) => Math.abs(n.x - x) < 24 && Math.abs(n.y - y) < 24);
    i++
  ) {
    x += 32;
    y += 32;
  }
  const node: FlowNode = { id: uid('n'), kind, label: cleanText(label, MAX_LABEL), x, y };
  return { diagram: touch(diagram, { nodes: [...diagram.nodes, node] }, now), id: node.id };
}

export function updateNode(
  diagram: Diagram,
  id: string,
  patch: Partial<Pick<FlowNode, 'kind' | 'label' | 'x' | 'y'>>,
  now = Date.now(),
): Diagram {
  const clean = {
    ...patch,
    ...(patch.label === undefined ? {} : { label: cleanText(patch.label, MAX_LABEL) }),
    ...(patch.x === undefined ? {} : { x: clampCoord(patch.x) ?? 0 }),
    ...(patch.y === undefined ? {} : { y: clampCoord(patch.y) ?? 0 }),
  };
  return touch(diagram, { nodes: diagram.nodes.map((n) => (n.id === id ? { ...n, ...clean } : n)) }, now);
}

export function removeNode(diagram: Diagram, id: string, now = Date.now()): Diagram {
  return touch(
    diagram,
    {
      nodes: diagram.nodes.filter((n) => n.id !== id),
      edges: diagram.edges.filter((e) => e.from !== id && e.to !== id),
    },
    now,
  );
}

export function duplicateNode(diagram: Diagram, id: string, now = Date.now()) {
  const node = diagram.nodes.find((n) => n.id === id);
  return node ? addNode(diagram, node.kind, { x: node.x + 40, y: node.y + 40 }, node.label, now) : null;
}

export type ConnectError = 'self' | 'duplicate' | 'missing' | 'limit';

export function canConnect(diagram: Diagram, from: string, to: string): ConnectError | null {
  if (from === to) return 'self';
  const ids = new Set(diagram.nodes.map((n) => n.id));
  if (!ids.has(from) || !ids.has(to)) return 'missing';
  if (diagram.edges.some((e) => e.from === from && e.to === to)) return 'duplicate';
  if (diagram.edges.length >= MAX_EDGES) return 'limit';
  return null;
}

export function addEdge(
  diagram: Diagram,
  from: string,
  to: string,
  label = '',
  now = Date.now(),
): { readonly diagram: Diagram; readonly id: string } | { readonly error: ConnectError } {
  const error = canConnect(diagram, from, to);
  if (error) return { error };
  const edge: FlowEdge = { id: uid('e'), from, to, label: cleanText(label, MAX_LABEL), color: 'auto' };
  return { diagram: touch(diagram, { edges: [...diagram.edges, edge] }, now), id: edge.id };
}

export function updateEdge(
  diagram: Diagram,
  id: string,
  patch: Partial<Pick<FlowEdge, 'label' | 'color'>>,
  now = Date.now(),
): Diagram {
  const clean = {
    ...patch,
    ...(patch.label === undefined ? {} : { label: cleanText(patch.label, MAX_LABEL) }),
  };
  return touch(diagram, { edges: diagram.edges.map((e) => (e.id === id ? { ...e, ...clean } : e)) }, now);
}

/** Invierte el sentido; si ya existe la conexión contraria no hace nada. */
export function reverseEdge(diagram: Diagram, id: string, now = Date.now()): Diagram {
  const edge = diagram.edges.find((e) => e.id === id);
  if (!edge || diagram.edges.some((e) => e.from === edge.to && e.to === edge.from)) return diagram;
  return touch(
    diagram,
    { edges: diagram.edges.map((e) => (e.id === id ? { ...e, from: e.to, to: e.from } : e)) },
    now,
  );
}

export function removeEdge(diagram: Diagram, id: string, now = Date.now()): Diagram {
  return touch(diagram, { edges: diagram.edges.filter((e) => e.id !== id) }, now);
}

export function renameDiagram(diagram: Diagram, name: string, now = Date.now()): Diagram {
  return touch(diagram, { name: cleanText(name, MAX_NAME) }, now);
}

/** Copia con ids nuevos (duplicar del historial o importar un archivo). */
export function cloneDiagram(diagram: Diagram, name: string, now = Date.now()): Diagram {
  const ids = new Map(diagram.nodes.map((n) => [n.id, uid('n')] as const));
  return {
    id: uid('d'),
    name: cleanText(name, MAX_NAME),
    nodes: diagram.nodes.map((n) => ({ ...n, id: ids.get(n.id) ?? uid('n') })),
    edges: diagram.edges.map((e) => ({
      ...e,
      id: uid('e'),
      from: ids.get(e.from) ?? e.from,
      to: ids.get(e.to) ?? e.to,
    })),
    createdAt: now,
    updatedAt: now,
  };
}
