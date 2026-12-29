import {
  DEVICE_FRAME,
  addEdge,
  addNode,
  cleanText,
  dropLinksTo,
  emptyDiagram,
  isLinkable,
  nodeDefaults,
  nodeSize,
  pageType,
  sanitizeDiagram,
  uid,
  updateNode,
  without,
  MAX_NAME,
  type Device,
  type Diagram,
  type NodeKind,
  type PageType,
} from './model';

/*
 * Proyecto de diagramas: varias páginas enlazadas (flujos, subprocesos, modelos de base de datos y
 * pantallas). La primera página es la principal y da nombre al proyecto. Los enlaces (subproceso →
 * página hija, botón → otra pantalla) siempre apuntan a páginas que existen.
 */

export interface FlowProject {
  readonly id: string;
  readonly pages: readonly Diagram[];
  readonly createdAt: number;
  readonly updatedAt: number;
}

export const MAX_PAGES = 40;

export const projectName = (project: FlowProject) => project.pages[0]?.name ?? '';

export function projectOf(diagram: Diagram): FlowProject {
  return { id: uid('p'), pages: [diagram], createdAt: diagram.createdAt, updatedAt: diagram.updatedAt };
}

export const asProject = (input: FlowProject | Diagram): FlowProject =>
  'pages' in input ? input : projectOf(input);

export const pageById = (project: FlowProject, id: string) => project.pages.find((p) => p.id === id);

const touch = (project: FlowProject, pages: readonly Diagram[], now = Date.now()): FlowProject => ({
  ...project,
  pages,
  updatedAt: Math.max(now, project.updatedAt),
});

export function replacePage(project: FlowProject, page: Diagram): FlowProject {
  return touch(
    project,
    project.pages.map((p) => (p.id === page.id ? page : p)),
    page.updatedAt,
  );
}

export interface NewPage {
  readonly type: PageType;
  readonly name: string;
  readonly device?: Device;
  readonly parentId?: string;
}

export function addPage(
  project: FlowProject,
  spec: NewPage,
  now = Date.now(),
): { readonly project: FlowProject; readonly id: string } | null {
  if (project.pages.length >= MAX_PAGES) return null;
  const base = emptyDiagram(spec.name, now, spec.type, spec.device ?? 'mobile');
  const page: Diagram = spec.parentId ? { ...base, parentId: spec.parentId } : base;
  return { project: touch(project, [...project.pages, page], now), id: page.id };
}

/** Elimina una página (nunca la principal): se quitan los enlaces hacia ella y sus hijas suben de nivel. */
export function removePage(project: FlowProject, id: string, now = Date.now()): FlowProject {
  if (project.pages[0]?.id === id || !pageById(project, id)) return project;
  const removed = pageById(project, id);
  const pages = project.pages
    .filter((p) => p.id !== id)
    .map((p) => {
      const clean = dropLinksTo(p, id);
      if (p.parentId !== id) return clean;
      return removed?.parentId ? { ...clean, parentId: removed.parentId } : withoutParent(clean);
    });
  return touch(project, pages, now);
}

const withoutParent = (page: Diagram): Diagram => without(page, 'parentId');

export interface SubprocessTexts {
  readonly start: string;
  readonly step: string;
  readonly end: string;
}

/**
 * Convierte una forma en subproceso con su propia página (Inicio → paso → Fin) y los enlaza.
 * Si ya enlaza a una página existente, devuelve esa.
 */
export function createSubprocess(
  project: FlowProject,
  pageId: string,
  nodeId: string,
  texts: SubprocessTexts,
  now = Date.now(),
): { readonly project: FlowProject; readonly id: string } | null {
  const page = pageById(project, pageId);
  const node = page?.nodes.find((n) => n.id === nodeId);
  if (!page || !node) return null;
  if (node.link && pageById(project, node.link)) return { project, id: node.link };
  const added = addPage(project, { type: 'flow', name: node.label || texts.step, parentId: pageId }, now);
  if (!added) return null;
  let child = pageById(added.project, added.id);
  if (!child) return null;
  const a = addNode(child, 'start', { x: 0, y: 0 }, texts.start, now);
  const b = a && addNode(a.diagram, 'process', { x: 0, y: 112 }, texts.step, now);
  const c = b && addNode(b.diagram, 'end', { x: 0, y: 224 }, texts.end, now);
  if (a && b && c) {
    let linked = c.diagram;
    const e1 = addEdge(linked, a.id, b.id, '', now);
    if ('diagram' in e1) linked = e1.diagram;
    const e2 = addEdge(linked, b.id, c.id, '', now);
    if ('diagram' in e2) linked = e2.diagram;
    child = linked;
  }
  const parent = updateNode(page, nodeId, { kind: 'subprocess', link: added.id }, now);
  return { project: replacePage(replacePage(added.project, child), parent), id: added.id };
}

/** Camino de páginas desde la principal hasta esta (para las migas de pan). */
export function pagePath(project: FlowProject, id: string): Diagram[] {
  const path: Diagram[] = [];
  const seen = new Set<string>();
  let current = pageById(project, id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? pageById(project, current.parentId) : undefined;
  }
  return path;
}

/** Profundidad para mostrar el árbol de páginas (0 = sin padre). */
export const pageDepth = (project: FlowProject, id: string) => pagePath(project, id).length - 1;

/** Páginas en orden de árbol: cada página seguida de sus hijas. */
export function pageTree(project: FlowProject): Diagram[] {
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

/** Páginas a las que puede enlazar una forma: pantallas (elementos de pantalla) o cualquier otra. */
export function linkTargets(project: FlowProject, from: Diagram): Diagram[] {
  return project.pages.filter(
    (p) => p.id !== from.id && (pageType(from) !== 'mockup' || pageType(p) === 'mockup'),
  );
}

/** Valida un proyecto (o un diagrama suelto de la versión 1) que viene de fuera. Nunca lanza. */
export function sanitizeProject(raw: unknown, now = Date.now()): FlowProject | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const data = raw as Record<string, unknown>;
  if (!Array.isArray(data.pages)) {
    const single = sanitizeDiagram(raw, now);
    return single ? projectOf(single) : null;
  }
  const pages: Diagram[] = [];
  const ids = new Set<string>();
  for (const item of data.pages.slice(0, MAX_PAGES) as unknown[]) {
    const page = sanitizeDiagram(item, now);
    if (!page || ids.has(page.id)) continue;
    ids.add(page.id);
    pages.push(page);
  }
  if (!pages.length) return null;
  // Enlaces y padres solo hacia páginas del mismo proyecto.
  const clean = pages.map((page) => {
    const nodes = page.nodes.map((n) => {
      if (!n.link || (ids.has(n.link) && n.link !== page.id && isLinkable(n.kind))) return n;
      return without(n, 'link');
    });
    const base = { ...page, nodes };
    return page.parentId && (!ids.has(page.parentId) || page.parentId === page.id)
      ? withoutParent(base)
      : base;
  });
  const createdAt = typeof data.createdAt === 'number' && data.createdAt > 0 ? data.createdAt : now;
  return {
    id: typeof data.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(data.id) ? data.id : uid('p'),
    pages: clean,
    createdAt,
    updatedAt: Math.max(createdAt, typeof data.updatedAt === 'number' ? data.updatedAt : createdAt),
  };
}

/** Copia con ids nuevos de páginas, formas y conexiones (duplicar o importar). */
export function cloneProject(project: FlowProject, name: string, now = Date.now()): FlowProject {
  const pageIds = new Map(project.pages.map((p) => [p.id, uid('d')] as const));
  const pages = project.pages.map((page, index) => {
    const nodeIds = new Map(page.nodes.map((n) => [n.id, uid('n')] as const));
    const parentId = page.parentId ? pageIds.get(page.parentId) : undefined;
    const copy: Diagram = {
      ...page,
      id: pageIds.get(page.id) ?? uid('d'),
      name: index === 0 ? cleanText(name, MAX_NAME) : page.name,
      nodes: page.nodes.map((n) => {
        const link = n.link ? pageIds.get(n.link) : undefined;
        return { ...n, id: nodeIds.get(n.id) ?? uid('n'), ...(link ? { link } : {}) };
      }),
      edges: page.edges.map((e) => ({
        ...e,
        id: uid('e'),
        from: nodeIds.get(e.from) ?? e.from,
        to: nodeIds.get(e.to) ?? e.to,
      })),
      createdAt: now,
      updatedAt: now,
    };
    return parentId ? { ...copy, parentId } : withoutParent(copy);
  });
  return { id: uid('p'), pages, createdAt: now, updatedAt: now };
}

export function renameProjectPage(project: FlowProject, id: string, name: string, now = Date.now()) {
  const page = pageById(project, id);
  return page ? replacePage(project, { ...page, name: cleanText(name, MAX_NAME), updatedAt: now }) : project;
}

/**
 * Dónde agregar un elemento en una pantalla: centrado, debajo del último (como se apila una
 * interfaz real); el menú de navegación va abajo del todo. Null si ya no cabe en el marco.
 */
export function nextScreenSlot(page: Diagram, kind: NodeKind): { x: number; y: number } | null {
  const device = page.device ?? 'mobile';
  const frame = DEVICE_FRAME[device];
  const size = nodeSize({ kind, ...nodeDefaults(kind, page) });
  const top = device === 'web' ? 52 : 44;
  if (kind === 'ui-nav' && device === 'mobile') return { x: frame.w / 2, y: frame.h - size.h / 2 - 1 };
  const bottom = page.nodes
    .filter((n) => !(n.kind === 'ui-nav' && device === 'mobile'))
    .reduce((max, n) => Math.max(max, n.y + nodeSize(n).h / 2), top - 16);
  const y = bottom + 16 + size.h / 2;
  return y + size.h / 2 <= frame.h ? { x: frame.w / 2, y } : null;
}
