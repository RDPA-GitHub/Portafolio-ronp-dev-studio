import type { Diagram } from './model';

/*
 * Recorridos sobre las conexiones dibujadas: nunca se inventan caminos que no existen.
 *  - alcance: todo lo que viene antes (aguas arriba) o después (aguas abajo) de una forma;
 *  - ruta: el camino más corto, en número de pasos, entre dos formas.
 */

export type Direction = 'up' | 'down';

export interface Reach {
  readonly nodes: ReadonlySet<string>;
  readonly edges: ReadonlySet<string>;
}

export function reach(diagram: Pick<Diagram, 'edges'>, start: string, direction: Direction): Reach {
  const nodes = new Set<string>();
  const edges = new Set<string>();
  const queue = [start];
  const seen = new Set([start]);
  while (queue.length) {
    const current = queue.shift();
    for (const edge of diagram.edges) {
      const [here, next] = direction === 'down' ? [edge.from, edge.to] : [edge.to, edge.from];
      if (here !== current) continue;
      edges.add(edge.id);
      if (!seen.has(next)) {
        seen.add(next);
        nodes.add(next);
        queue.push(next);
      }
    }
  }
  return { nodes, edges };
}

export interface Route {
  /** Formas en orden, de origen a destino (ambos incluidos). */
  readonly nodes: readonly string[];
  /** Conexiones en orden. */
  readonly edges: readonly string[];
}

/** Camino dirigido más corto (BFS); null si el destino no se alcanza siguiendo las flechas. */
export function route(diagram: Pick<Diagram, 'edges'>, from: string, to: string): Route | null {
  if (from === to) return null;
  const previous = new Map<string, { readonly node: string; readonly edge: string }>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const current = queue.shift();
    if (current === to) break;
    for (const edge of diagram.edges) {
      if (edge.from !== current || seen.has(edge.to)) continue;
      seen.add(edge.to);
      previous.set(edge.to, { node: current, edge: edge.id });
      queue.push(edge.to);
    }
  }
  if (!previous.has(to)) return null;
  const nodes = [to];
  const edges: string[] = [];
  let cursor = to;
  for (let step = previous.get(cursor); step; step = previous.get(cursor)) {
    edges.unshift(step.edge);
    nodes.unshift(step.node);
    cursor = step.node;
  }
  return { nodes, edges };
}

export interface Degree {
  readonly incoming: number;
  readonly outgoing: number;
}

export function degrees(diagram: Pick<Diagram, 'edges'>): ReadonlyMap<string, Degree> {
  const map = new Map<string, { incoming: number; outgoing: number }>();
  const get = (id: string) => {
    let value = map.get(id);
    if (!value) {
      value = { incoming: 0, outgoing: 0 };
      map.set(id, value);
    }
    return value;
  };
  for (const edge of diagram.edges) {
    get(edge.from).outgoing += 1;
    get(edge.to).incoming += 1;
  }
  return map;
}

/**
 * Orden de lectura para la descripción en texto: primero las formas sin entradas (inicio),
 * luego en anchura siguiendo las flechas; las sueltas al final, de arriba abajo.
 */
export function readingOrder(diagram: Pick<Diagram, 'nodes' | 'edges'>): string[] {
  const deg = degrees(diagram);
  const byPosition = [...diagram.nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  const roots = byPosition.filter((n) => !deg.get(n.id)?.incoming);
  const order: string[] = [];
  const seen = new Set<string>();
  const visit = (start: string) => {
    const queue = [start];
    seen.add(start);
    while (queue.length) {
      const current = queue.shift();
      if (current === undefined) break;
      order.push(current);
      for (const edge of diagram.edges) {
        if (edge.from === current && !seen.has(edge.to)) {
          seen.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
  };
  for (const node of [...roots, ...byPosition]) if (!seen.has(node.id)) visit(node.id);
  return order;
}
