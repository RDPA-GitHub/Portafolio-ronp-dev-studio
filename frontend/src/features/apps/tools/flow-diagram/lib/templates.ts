import type { Locale } from '../../../../../i18n/config';
import { templateSpec, type TemplateId } from '../texts';
import { uid, type Diagram, type FlowEdge, type FlowNode } from './model';

/** Diagrama de ejemplo listo para editar, con ids nuevos cada vez. */
export function buildTemplate(id: TemplateId, locale: Locale, name: string, now = Date.now()): Diagram {
  const spec = templateSpec(id, locale);
  const nodes: FlowNode[] = spec.nodes.map((node) => ({ id: uid('n'), ...node }));
  const edges: FlowEdge[] = [];
  for (const [from, to, label, color] of spec.edges) {
    const a = nodes[from];
    const b = nodes[to];
    if (a && b) edges.push({ id: uid('e'), from: a.id, to: b.id, label, color });
  }
  return { id: uid('d'), name, nodes, edges, createdAt: now, updatedAt: now };
}
