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
  readonly technologies: readonly EcosystemTechNode[];
  readonly edges: readonly EcosystemEdge[];
}

export const PROJECT_ROW = 16;
export const TECH_ROWS = [60, 84] as const;

/**
 * Disposición del ecosistema: proyectos en una fila (el que más comparte, al centro, para cruzar
 * menos líneas) y tecnologías compartidas debajo, cada una bajo el promedio de sus proyectos y
 * repartidas en dos filas alternas para que sus nombres no se monten. Determinista: el mismo
 * catálogo da siempre el mismo dibujo. Solo usa relaciones del catálogo (nada inventado).
 */
export function layoutEcosystem(catalog: ProjectCatalog): EcosystemLayout {
  const shared = sharedTechnologies(catalog);
  const degree = new Map(catalog.projects.map((p) => [p.id, 0]));
  for (const s of shared) for (const p of s.projects) degree.set(p.id, (degree.get(p.id) ?? 0) + 1);

  // Orden «del centro hacia afuera»: el de mayor grado al centro, luego alternando a cada lado.
  const ranked = [...catalog.projects].sort(
    (a, b) => (degree.get(b.id) ?? 0) - (degree.get(a.id) ?? 0) || a.displayOrder - b.displayOrder,
  );
  const ordered: ProjectView[] = [];
  ranked.forEach((p, i) => {
    if (i % 2 === 0) ordered.push(p);
    else ordered.unshift(p);
  });
  const n = ordered.length;
  const projects = ordered.map((project, i) => ({ project, x: ((i + 0.5) / n) * 100, y: PROJECT_ROW }));
  const px = new Map(projects.map((p) => [p.project.id, p.x]));

  const placed = shared
    .map((tech) => ({
      tech,
      ideal: tech.projects.reduce((sum, p) => sum + (px.get(p.id) ?? 50), 0) / tech.projects.length,
    }))
    .sort((a, b) => a.ideal - b.ideal || a.tech.name.localeCompare(b.tech.name));
  const m = placed.length;
  const technologies = placed.map(({ tech }, i) => ({
    tech,
    x: m === 1 ? 50 : 6 + (i / (m - 1)) * 88,
    y: TECH_ROWS[i % 2] ?? TECH_ROWS[0],
  }));

  const edges = shared.flatMap((tech) =>
    tech.projects.map((p) => ({
      id: `${p.id}|${tech.id}`,
      projectId: p.id,
      techId: tech.id,
      confirmed: p.status === 'implemented',
    })),
  );
  return { projects, technologies, edges };
}
