import type { CaseStudyProvider } from '../services/caseStudyProvider';
import { localCaseStudyProvider } from '../services/caseStudyProvider';
import type {
  ArchitectureEdge,
  ArchitectureModel,
  ArchitectureNode,
  ArchitectureNodeType,
} from '../types/caseStudy.types';

/**
 * SOLO DESARROLLO Y PRUEBAS (§34, §40): arquitectura sintética de N nodos para medir el motor de
 * diagramas con 10, 25, 50, 100 y 200 nodos. Se carga con import() dinámico desde `?bench=N`
 * únicamente en modo desarrollo; no entra en ningún caso de estudio ni en la build de producción.
 * Los registros son `devOnly` y sus nombres dicen «Demo».
 */
export function syntheticArchitecture(n: number): ArchitectureModel {
  const total = Math.max(4, Math.floor(n));
  const containers = Math.max(2, Math.round(Math.sqrt(total)));
  const types: ArchitectureNodeType[] = ['webApp', 'api', 'module', 'automation', 'database', 'messaging'];
  const note = {
    kind: 'concept' as const,
    text: { es: 'Dato sintético de medición.', en: 'Synthetic measurement data.' },
  };
  const base = { verification: 'devOnly' as const, visible: true };
  const text = (es: string, en: string) => ({ es, en });

  const nodes: ArchitectureNode[] = [];
  const edges: ArchitectureEdge[] = [];
  const edge = (sourceId: string, targetId: string) => {
    edges.push({
      ...base,
      id: `e-${String(edges.length + 1)}`,
      sourceId,
      targetId,
      relationship: 'internal',
      direction: 'oneWay',
      description: text('Conexión sintética.', 'Synthetic connection.'),
      implementationStatus: 'implemented',
    });
  };

  for (let c = 0; c < containers; c++) {
    nodes.push({
      ...base,
      id: `c-${String(c + 1)}`,
      name: text(`Demo contenedor ${String(c + 1)}`, `Demo container ${String(c + 1)}`),
      nodeType: types[c % types.length] ?? 'module',
      levels: ['containers', 'components'],
      description: text('Contenedor sintético.', 'Synthetic container.'),
      responsibility: text('Medición del motor de diagramas.', 'Diagram engine measurement.'),
      technologyIds: [],
      implementationStatus: c % 5 === 4 ? 'planned' : 'implemented',
      evidence: note,
    });
    if (c > 0) edge(`c-${String(c)}`, `c-${String(c + 1)}`);
  }
  for (let i = 0; nodes.length < total; i++) {
    const parent = `c-${String((i % containers) + 1)}`;
    const id = `k-${String(i + 1)}`;
    nodes.push({
      ...base,
      id,
      parentId: parent,
      name: text(`Demo componente ${String(i + 1)}`, `Demo component ${String(i + 1)}`),
      nodeType: 'module',
      levels: ['components'],
      description: text('Componente sintético.', 'Synthetic component.'),
      responsibility: text('Medición del motor de diagramas.', 'Diagram engine measurement.'),
      technologyIds: [],
      implementationStatus: 'implemented',
      evidence: note,
    });
    const previous = i - containers;
    if (previous >= 0) edge(`k-${String(previous + 1)}`, id);
    if (i % 3 === 0 && i > 0) edge(id, `k-${String(i)}`);
  }

  return {
    ...base,
    id: `synthetic-${String(total)}`,
    name: text(`Demo · ${String(total)} nodos`, `Demo · ${String(total)} nodes`),
    stage: 'implemented',
    summary: text(
      'Arquitectura sintética para medir rendimiento.',
      'Synthetic architecture for performance measurement.',
    ),
    nodes,
    edges,
    flows: [],
  };
}

/** Proveedor de desarrollo: el caso real con su arquitectura sustituida por una sintética de N nodos. */
export function syntheticCaseStudyProvider(n: number): CaseStudyProvider {
  return {
    kind: 'local',
    load: async (slug, signal) => {
      const study = await localCaseStudyProvider.load(slug, signal);
      return study ? { ...study, architectures: [syntheticArchitecture(n)] } : null;
    },
  };
}
