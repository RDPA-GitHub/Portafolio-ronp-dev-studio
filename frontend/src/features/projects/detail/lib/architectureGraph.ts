import {
  ARCHITECTURE_LEVELS,
  type ArchitectureEdge,
  type ArchitectureLevel,
  type ArchitectureModel,
  type ArchitectureNode,
  type ImplementationStatus,
} from '../types/caseStudy.types';

/**
 * Motor del RONP Architecture Explorer (lógica pura, sin React ni DOM):
 * - qué nodos se ven en cada nivel y con qué contenedores expandidos;
 * - qué conexiones se dibujan (las de componentes ocultos se agregan en su contenedor);
 * - una distribución por capas DETERMINISTA calculada a partir de las relaciones (los datos no
 *   guardan coordenadas).
 */

export const NODE_W = 212;
export const NODE_H = 68;
/** Separaciones por orientación: entre capas (rango) y dentro de una capa; dentro y fuera de grupos. */
const GAPS = {
  LR: { rank: 92, cross: 28, innerRank: 52, innerCross: 20 },
  TB: { rank: 64, cross: 32, innerRank: 44, innerCross: 24 },
} as const;
const GROUP_PAD = 16;
const GROUP_HEADER = 34;
const MARGIN = 24;

/** Aún no construido: se dibuja con trazo discontinuo y puede ocultarse. */
export const NOT_BUILT: ReadonlySet<ImplementationStatus> = new Set(['planned', 'inDesign', 'disabled']);

export interface GraphView {
  readonly level: ArchitectureLevel;
  /** Contenedores abiertos en el nivel de componentes. */
  readonly expanded: ReadonlySet<string>;
  readonly includePlanned: boolean;
  /** Orientación de las capas: de izquierda a derecha (predeterminada) o de arriba abajo. */
  readonly direction?: GraphDirection;
}

export type GraphDirection = 'LR' | 'TB';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface PlacedNode extends Box {
  readonly node: ArchitectureNode;
  /** Componentes que contiene y no se ven (contenedor contraído). */
  readonly hiddenChildren: number;
  readonly groupId?: string;
}

export interface PlacedGroup extends Box {
  readonly node: ArchitectureNode;
}

export interface PlacedEdge {
  /** Id de la conexión real o, si es agregada, `agg:origen→destino`. */
  readonly id: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly edges: readonly ArchitectureEdge[];
  readonly aggregated: boolean;
  readonly planned: boolean;
  readonly path: string;
  readonly labelX: number;
  readonly labelY: number;
}

export interface GraphLayout {
  readonly nodes: readonly PlacedNode[];
  readonly groups: readonly PlacedGroup[];
  readonly edges: readonly PlacedEdge[];
  readonly width: number;
  readonly height: number;
  readonly direction: GraphDirection;
}

/** Niveles con datos (los demás no se ofrecen: no se inventan diagramas). */
export function availableLevels(model: ArchitectureModel): readonly ArchitectureLevel[] {
  return ARCHITECTURE_LEVELS.filter((level) => model.nodes.some((n) => n.levels.includes(level)));
}

export const childrenOf = (model: ArchitectureModel, id: string): readonly ArchitectureNode[] =>
  model.nodes.filter((n) => n.parentId === id);

/** Contenedores que tienen componentes (se pueden expandir en el nivel de componentes). */
export function expandableContainers(model: ArchitectureModel): readonly string[] {
  const parents = new Set(model.nodes.flatMap((n) => (n.parentId ? [n.parentId] : [])));
  return model.nodes.filter((n) => parents.has(n.id) && n.levels.includes('components')).map((n) => n.id);
}

interface VisibleSet {
  readonly nodes: readonly ArchitectureNode[];
  readonly groups: readonly ArchitectureNode[];
  /** id de cualquier nodo del modelo → nodo visible que lo representa. */
  readonly representative: ReadonlyMap<string, string>;
}

function visibleSet(model: ArchitectureModel, view: GraphView): VisibleSet {
  const built = (n: ArchitectureNode) => view.includePlanned || !NOT_BUILT.has(n.implementationStatus);
  const atLevel = model.nodes.filter((n) => n.levels.includes(view.level) && built(n));
  const representative = new Map<string, string>();
  if (view.level !== 'components') {
    const nodes = atLevel.filter(
      (n) => n.parentId === undefined || !atLevel.some((p) => p.id === n.parentId),
    );
    for (const n of nodes) representative.set(n.id, n.id);
    // Un componente cuenta como su contenedor (sus conexiones se agregan en él).
    for (const n of model.nodes)
      if (n.parentId !== undefined && representative.has(n.parentId)) representative.set(n.id, n.parentId);
    return { nodes, groups: [], representative };
  }
  const nodes: ArchitectureNode[] = [];
  const groups: ArchitectureNode[] = [];
  for (const n of atLevel.filter((x) => x.parentId === undefined)) {
    const kids = atLevel.filter((c) => c.parentId === n.id);
    if (kids.length > 0 && view.expanded.has(n.id)) {
      groups.push(n);
      for (const k of kids) {
        nodes.push(k);
        representative.set(k.id, k.id);
      }
    } else {
      nodes.push(n);
      representative.set(n.id, n.id);
      for (const k of model.nodes.filter((c) => c.parentId === n.id)) representative.set(k.id, n.id);
    }
  }
  return { nodes, groups, representative };
}

/** Rango por camino más largo, ignorando las aristas que cierran ciclos. */
function ranks(ids: readonly string[], links: readonly (readonly [string, string])[]): Map<string, number> {
  const out = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const [a, b] of links) if (a !== b && out.has(a) && out.has(b)) out.get(a)?.push(b);
  // Aristas de retroceso (DFS) fuera, para obtener un grafo acíclico.
  const state = new Map<string, 0 | 1 | 2>();
  const dag = new Map<string, string[]>(ids.map((id) => [id, []]));
  const visit = (id: string) => {
    state.set(id, 1);
    for (const next of out.get(id) ?? []) {
      const s = state.get(next) ?? 0;
      if (s === 1) continue;
      dag.get(id)?.push(next);
      if (s === 0) visit(next);
    }
    state.set(id, 2);
  };
  for (const id of ids) if ((state.get(id) ?? 0) === 0) visit(id);
  const rank = new Map<string, number>(ids.map((id) => [id, 0]));
  // Relajación en orden topológico (n ≤ unos cientos: suficiente).
  for (let pass = ids.length; pass > 0; pass--) {
    let changed = false;
    for (const [a, targets] of dag)
      for (const b of targets) {
        const candidate = (rank.get(a) ?? 0) + 1;
        if (candidate > (rank.get(b) ?? 0)) {
          rank.set(b, candidate);
          changed = true;
        }
      }
    if (!changed) break;
  }
  return rank;
}

/** Columnas por rango y orden por baricentro de los predecesores (menos cruces). */
function columns(ids: readonly string[], links: readonly (readonly [string, string])[]): string[][] {
  const rank = ranks(ids, links);
  const cols: string[][] = [];
  for (const id of ids) {
    const r = rank.get(id) ?? 0;
    (cols[r] ??= []).push(id);
  }
  const position = new Map<string, number>();
  cols.forEach((col, c) => {
    if (c > 0) {
      const score = (id: string) => {
        const preds = links
          .filter(([a, b]) => b === id && position.has(a))
          .map(([a]) => position.get(a) ?? 0);
        return preds.length ? preds.reduce((s, v) => s + v, 0) / preds.length : Number.MAX_SAFE_INTEGER;
      };
      col.sort((a, b) => score(a) - score(b) || ids.indexOf(a) - ids.indexOf(b));
    }
    col.forEach((id, i) => position.set(id, i));
  });
  return cols.filter((c) => c.length > 0);
}

/** Para ordenar capas: «implementa» apunta al puerto, pero el adaptador va por fuera (a la derecha). */
const rankLink = (e: ArchitectureEdge): readonly [string, string] =>
  e.relationship === 'implements' ? [e.targetId, e.sourceId] : [e.sourceId, e.targetId];

function edgePath(a: Box, b: Box, vertical: boolean): { path: string; x: number; y: number } {
  const ax = a.x + a.w / 2;
  const ay = a.y + a.h / 2;
  const bx = b.x + b.w / 2;
  const by = b.y + b.h / 2;
  let sx: number, sy: number, tx: number, ty: number;
  const apart = { x: b.x >= a.x + a.w || a.x >= b.x + b.w, y: b.y >= a.y + a.h || a.y >= b.y + b.h };
  // De arriba abajo se prefieren curvas verticales; de izquierda a derecha, horizontales.
  const horizontal = vertical ? apart.x && !apart.y : apart.x;
  if (horizontal) {
    if (b.x >= a.x + a.w) [sx, sy, tx, ty] = [a.x + a.w, ay, b.x, by];
    else [sx, sy, tx, ty] = [a.x, ay, b.x + b.w, by];
  } else if (b.y >= a.y + a.h) [sx, sy, tx, ty] = [ax, a.y + a.h, bx, b.y];
  else [sx, sy, tx, ty] = [ax, a.y, bx, b.y + b.h];
  const round = (n: number) => Math.round(n * 10) / 10;
  const path = horizontal
    ? `M ${String(round(sx))} ${String(round(sy))} C ${String(round((sx + tx) / 2))} ${String(round(sy))}, ${String(round((sx + tx) / 2))} ${String(round(ty))}, ${String(round(tx))} ${String(round(ty))}`
    : `M ${String(round(sx))} ${String(round(sy))} C ${String(round(sx))} ${String(round((sy + ty) / 2))}, ${String(round(tx))} ${String(round((sy + ty) / 2))}, ${String(round(tx))} ${String(round(ty))}`;
  return { path, x: round((sx + tx) / 2), y: round((sy + ty) / 2) };
}

/** Vista calculada de la arquitectura para un nivel y un estado de expansión. */
export function computeGraph(model: ArchitectureModel, view: GraphView): GraphLayout {
  const visible = visibleSet(model, view);
  const rep = visible.representative;
  const visibleIds = new Set(visible.nodes.map((n) => n.id));
  const groupOf = new Map<string, string>();
  for (const n of visible.nodes)
    if (n.parentId !== undefined && visible.groups.some((g) => g.id === n.parentId))
      groupOf.set(n.id, n.parentId);

  // Conexiones visibles, agregadas por par de representantes.
  const usable = model.edges.filter((e) => view.includePlanned || !NOT_BUILT.has(e.implementationStatus));
  const pairs = new Map<string, ArchitectureEdge[]>();
  for (const e of usable) {
    const s = rep.get(e.sourceId);
    const t = rep.get(e.targetId);
    if (s === undefined || t === undefined || s === t || !visibleIds.has(s) || !visibleIds.has(t)) continue;
    const key = `${s}→${t}`;
    pairs.set(key, [...(pairs.get(key) ?? []), e]);
  }

  // Elementos de primer nivel: nodos sueltos + grupos.
  const topOf = (id: string) => groupOf.get(id) ?? id;
  const topIds = [
    ...visible.groups.map((g) => g.id),
    ...visible.nodes.filter((n) => !groupOf.has(n.id)).map((n) => n.id),
  ];
  const ordered = model.nodes.map((n) => n.id).filter((id) => topIds.includes(id));
  const topLinks: (readonly [string, string])[] = [];
  for (const list of pairs.values())
    for (const e of list) {
      const [a, b] = rankLink(e);
      const ra = rep.get(a);
      const rb = rep.get(b);
      if (ra === undefined || rb === undefined) continue;
      const ta = topOf(ra);
      const tb = topOf(rb);
      if (ta !== tb) topLinks.push([ta, tb]);
    }

  // Ejes: «a lo largo» = dirección de las capas; «a través» = dentro de una capa.
  const dir: GraphDirection = view.direction ?? 'LR';
  const lr = dir === 'LR';
  const gap = GAPS[dir];
  const nodeAlong = lr ? NODE_W : NODE_H;
  const nodeAcross = lr ? NODE_H : NODE_W;
  const toBox = (along: number, across: number, w: number, h: number): Box =>
    lr ? { x: along, y: across, w, h } : { x: across, y: along, w, h };

  // Distribución interna de cada grupo (el encabezado del grupo siempre va arriba).
  const inner = new Map<string, { cols: string[][]; along: number; across: number; w: number; h: number }>();
  for (const g of visible.groups) {
    const kids = model.nodes.filter((n) => groupOf.get(n.id) === g.id).map((n) => n.id);
    const links: (readonly [string, string])[] = [];
    for (const list of pairs.values())
      for (const e of list) {
        const [a, b] = rankLink(e);
        const ra = rep.get(a);
        const rb = rep.get(b);
        if (ra !== undefined && rb !== undefined && groupOf.get(ra) === g.id && groupOf.get(rb) === g.id)
          links.push([ra, rb]);
      }
    const cols = columns(kids, links);
    const most = Math.max(1, ...cols.map((c) => c.length));
    const along = cols.length * nodeAlong + (cols.length - 1) * gap.innerRank;
    const across = most * nodeAcross + (most - 1) * gap.innerCross;
    inner.set(g.id, {
      cols,
      along,
      across,
      w: (lr ? along : across) + 2 * GROUP_PAD,
      h: GROUP_HEADER + (lr ? across : along) + 2 * GROUP_PAD,
    });
  }
  const sizeOf = (id: string) => inner.get(id) ?? { w: NODE_W, h: NODE_H };
  const alongOf = (id: string) => (lr ? sizeOf(id).w : sizeOf(id).h);
  const acrossOf = (id: string) => (lr ? sizeOf(id).h : sizeOf(id).w);

  const topCols = columns(ordered, topLinks);
  const rankAlong = topCols.map((c) => Math.max(...c.map(alongOf)));
  const rankAcross = topCols.map(
    (c) => c.reduce((s, id) => s + acrossOf(id), 0) + (c.length - 1) * gap.cross,
  );
  const totalAcross = Math.max(...rankAcross, nodeAcross);
  const totalAlong = rankAlong.reduce((s, w) => s + w, 0) + (topCols.length - 1) * gap.rank;
  const width = (lr ? totalAlong : totalAcross) + 2 * MARGIN;
  const height = (lr ? totalAcross : totalAlong) + 2 * MARGIN;

  const boxes = new Map<string, Box>();
  const placedNodes: PlacedNode[] = [];
  const placedGroups: PlacedGroup[] = [];
  const byId = new Map(model.nodes.map((n) => [n.id, n]));
  let along = MARGIN;
  topCols.forEach((col, c) => {
    const span = rankAlong[c] ?? nodeAlong;
    let across = MARGIN + (totalAcross - (rankAcross[c] ?? 0)) / 2;
    for (const id of col) {
      const size = sizeOf(id);
      const node = byId.get(id);
      if (!node) continue;
      const outer = toBox(along + (span - alongOf(id)) / 2, across, size.w, size.h);
      const layout = inner.get(id);
      if (layout) {
        placedGroups.push({ node, ...outer });
        layout.cols.forEach((kidCol, k) => {
          const colAcross = kidCol.length * nodeAcross + (kidCol.length - 1) * gap.innerCross;
          kidCol.forEach((kid, r) => {
            const kidNode = byId.get(kid);
            if (!kidNode) return;
            const a = k * (nodeAlong + gap.innerRank);
            const b = (layout.across - colAcross) / 2 + r * (nodeAcross + gap.innerCross);
            const box = lr
              ? {
                  x: outer.x + GROUP_PAD + a,
                  y: outer.y + GROUP_HEADER + GROUP_PAD + b,
                  w: NODE_W,
                  h: NODE_H,
                }
              : {
                  x: outer.x + GROUP_PAD + b,
                  y: outer.y + GROUP_HEADER + GROUP_PAD + a,
                  w: NODE_W,
                  h: NODE_H,
                };
            boxes.set(kid, box);
            placedNodes.push({ node: kidNode, ...box, hiddenChildren: 0, groupId: id });
          });
        });
      } else {
        boxes.set(id, outer);
        placedNodes.push({
          node,
          ...outer,
          hiddenChildren:
            view.level !== 'context'
              ? model.nodes.filter(
                  (n) => n.parentId === id && (view.includePlanned || !NOT_BUILT.has(n.implementationStatus)),
                ).length
              : 0,
        });
      }
      across += acrossOf(id) + gap.cross;
    }
    along += span + gap.rank;
  });

  const edges: PlacedEdge[] = [];
  for (const [key, list] of pairs) {
    const [s = '', t = ''] = key.split('→');
    const a = boxes.get(s);
    const b = boxes.get(t);
    if (!a || !b) continue;
    const exact = list.find((e) => e.sourceId === s && e.targetId === t);
    const { path, x: lx, y: ly } = edgePath(a, b, !lr);
    edges.push({
      id: exact ? exact.id : `agg:${key}`,
      sourceId: s,
      targetId: t,
      edges: exact ? [exact] : list,
      aggregated: !exact,
      planned: (exact ? [exact] : list).every((e) => NOT_BUILT.has(e.implementationStatus)),
      path,
      labelX: lx,
      labelY: ly,
    });
  }
  // Orden de lectura estable: por capas (izquierda → derecha, o arriba → abajo).
  placedNodes.sort((a, b) => (lr ? a.x - b.x || a.y - b.y : a.y - b.y || a.x - b.x));
  return { nodes: placedNodes, groups: placedGroups, edges, width, height, direction: dir };
}

/** Conexiones que tocan a un nodo visible, para resaltarlas. */
export const edgesOf = (layout: GraphLayout, id: string): readonly PlacedEdge[] =>
  layout.edges.filter((e) => e.sourceId === id || e.targetId === id);

export type Direction = 'left' | 'right' | 'up' | 'down';

/** Nodo más cercano en una dirección (navegación con flechas dentro del diagrama). */
export function nearestInDirection(
  layout: GraphLayout,
  fromId: string,
  direction: Direction,
): string | undefined {
  const from = layout.nodes.find((n) => n.node.id === fromId);
  if (!from) return layout.nodes[0]?.node.id;
  const cx = from.x + from.w / 2;
  const cy = from.y + from.h / 2;
  let best: { id: string; score: number } | undefined;
  for (const n of layout.nodes) {
    if (n.node.id === fromId) continue;
    const dx = n.x + n.w / 2 - cx;
    const dy = n.y + n.h / 2 - cy;
    const main = direction === 'right' ? dx : direction === 'left' ? -dx : direction === 'down' ? dy : -dy;
    const cross = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (main <= 1) continue;
    const score = main + cross * 2;
    if (!best || score < best.score) best = { id: n.node.id, score };
  }
  return best?.id;
}

export interface Transform {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

export const MIN_SCALE = 0.4;
export const MAX_SCALE = 2;
export const clampScale = (s: number) => Math.min(MAX_SCALE, Math.max(MIN_SCALE, s));

/**
 * Ajuste al contenido: escala para que quepa, con un mínimo legible (en móvil el diagrama no se
 * reduce hasta volverse ilegible: se desplaza dentro de su área).
 */
export function fitTransform(
  viewW: number,
  viewH: number,
  width: number,
  height: number,
  minReadable = 0.8,
): Transform {
  if (viewW <= 0 || viewH <= 0) return { scale: 1, x: 0, y: 0 };
  const scale = Math.min(1.1, Math.max(minReadable, Math.min(viewW / width, viewH / height)));
  return { scale, x: Math.max(0, (viewW - width * scale) / 2), y: Math.max(0, (viewH - height * scale) / 2) };
}

/** Transformación que centra una caja en el visor conservando la escala. */
export function centerOn(box: Box, viewW: number, viewH: number, scale: number): Transform {
  return { scale, x: viewW / 2 - (box.x + box.w / 2) * scale, y: viewH / 2 - (box.y + box.h / 2) * scale };
}

/** Zoom alrededor de un punto del visor (el punto bajo el cursor queda fijo). */
export function zoomAt(t: Transform, factor: number, px: number, py: number): Transform {
  const scale = clampScale(t.scale * factor);
  const k = scale / t.scale;
  return { scale, x: px - (px - t.x) * k, y: py - (py - t.y) * k };
}
