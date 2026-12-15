import type { ProjectCatalog, ProjectView } from '../types/project.types';
import { sharedTechnologies, type SharedTechnology } from '../services/projectCatalog';

/** Coordenadas en % del escenario (independientes del tamaño: escalan con él). */
export interface EcosystemProjectNode {
  readonly project: ProjectView;
  readonly x: number;
  readonly y: number;
}

export interface EcosystemTechNode {
  readonly tech: SharedTechnology;
  readonly x: number;
  readonly y: number;
}

export interface EcosystemEdge {
  readonly id: string;
  readonly projectId: string;
  readonly techId: string;
  /** El proyecto la tiene implementada (trazo continuo); si no, planificada o por confirmar. */
  readonly confirmed: boolean;
}

export interface EcosystemLayout {
  readonly projects: readonly EcosystemProjectNode[];
  /** Tecnologías DIBUJADAS (las que caben sin montarse). */
  readonly technologies: readonly EcosystemTechNode[];
  readonly edges: readonly EcosystemEdge[];
  /** TODAS las tecnologías compartidas (versión en texto y panel de detalle). */
  readonly shared: readonly SharedTechnology[];
  /** Compartidas que no se dibujan por falta de espacio (están en la versión en texto). */
  readonly hidden: number;
}

export const PROJECT_ROW = 16;
export const TECH_ROWS = [50, 69, 88] as const;
/** Tecnologías por fila si no se conoce el ancho del escenario. */
export const DEFAULT_PER_ROW = 5;

/**
 * Disposición del ecosistema: proyectos en una fila, agrupados por familia (dentro de cada una, el
 * que más comparte al centro, para cruzar menos líneas) y tecnologías compartidas debajo, cada una bajo el promedio de sus proyectos y
 * repartidas en dos filas alternas para que sus nombres no se monten. Determinista: el mismo
 * catálogo da siempre el mismo dibujo. Solo usa relaciones del catálogo (nada inventado).
 */
export function layoutEcosystem(catalog: ProjectCatalog, perRow = DEFAULT_PER_ROW): EcosystemLayout {
  const shared = sharedTechnologies(catalog);
  const degree = new Map(catalog.projects.map((p) => [p.id, 0]));
  for (const s of shared) for (const p of s.projects) degree.set(p.id, (degree.get(p.id) ?? 0) + 1);

  // Agrupados por familia (en su orden), para que cada familia ocupe un tramo continuo y su rótulo no
  // se cruce con otra. Dentro de cada familia, «del centro hacia afuera»: el de mayor grado al centro.
  // Las familias del catálogo resuelto ya vienen en su orden editorial.
  const familyOrder = new Map(catalog.families.map((f, i) => [f.id, i]));
  const familyIds = [...new Set(catalog.projects.map((p) => p.familyId))].sort(
    (a, b) => (familyOrder.get(a) ?? 99) - (familyOrder.get(b) ?? 99) || a.localeCompare(b),
  );
  const ordered: ProjectView[] = familyIds.flatMap((familyId) => {
    const ranked = catalog.projects
      .filter((p) => p.familyId === familyId)
      .sort((a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) || a.displayOrder - b.displayOrder);
    const group: ProjectView[] = [];
    ranked.forEach((p, i) => {
      if (i % 2 === 0) group.push(p);
      else group.unshift(p);
    });
    return group;
  });
  const n = ordered.length;
  const projects = ordered.map((project, i) => ({ project, x: ((i + 0.5) / n) * 100, y: PROJECT_ROW }));
  const px = new Map(projects.map((p) => [p.project.id, p.x]));

  // Caben `perRow` por fila (según el ancho real del escenario): se dibujan las más compartidas
  // (más proyectos, luego confirmadas, luego por nombre); el resto queda en la versión en texto.
  const capacity = Math.max(1, perRow) * TECH_ROWS.length;
  const chosen = [...shared]
    .sort(
      (a, b) =>
        b.projects.length - a.projects.length ||
        Number(b.confirmed) - Number(a.confirmed) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, capacity);
  const placed = chosen
    .map((tech) => ({
      tech,
      ideal: tech.projects.reduce((sum, p) => sum + (px.get(p.id) ?? 50), 0) / tech.projects.length,
    }))
    .sort((a, b) => a.ideal - b.ideal || a.tech.name.localeCompare(b.tech.name));
  // Filas alternas (conservan el orden aproximado de izquierda a derecha) y, en cada fila,
  // separación pareja: ninguna etiqueta se monta sobre otra.
  const rows = Math.min(TECH_ROWS.length, Math.ceil(placed.length / Math.max(1, perRow)));
  const byRow = Array.from({ length: rows }, (_, r) => placed.filter((_, i) => i % rows === r));
  const technologies = byRow.flatMap((row, r) =>
    row.map(({ tech }, j) => ({
      tech,
      // Centro de su tramo: cada etiqueta dispone de 1/k del ancho y nunca toca los bordes.
      x: ((j + 0.5) / row.length) * 100,
      y: TECH_ROWS[r] ?? TECH_ROWS[0],
    })),
  );
  const drawn = new Set(technologies.map((n) => n.tech.id));

  const edges = chosen.flatMap((tech) =>
    tech.projects.map((p) => ({
      id: `${p.id}|${tech.id}`,
      projectId: p.id,
      techId: tech.id,
      confirmed: p.status === 'implemented',
    })),
  );
  return { projects, technologies, edges, shared, hidden: shared.length - drawn.size };
}
