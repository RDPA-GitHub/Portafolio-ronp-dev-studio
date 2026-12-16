import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContentPolicy } from '../../src/app/config/contentPolicy';
import { syntheticArchitecture } from '../../src/features/projects/detail/dev/syntheticArchitecture';
import { CASE_STUDY } from '../../src/features/projects/detail/data/ronp-dev-studio.caseStudy';
import {
  availableLevels,
  clampScale,
  computeGraph,
  edgesOf,
  expandableContainers,
  fitTransform,
  nearestInDirection,
  zoomAt,
  type GraphLayout,
} from '../../src/features/projects/detail/lib/architectureGraph';
import {
  adjacentProjects,
  relatedProjects,
  resolveCaseStudy,
  validateArchitecture,
  validateCaseStudy,
} from '../../src/features/projects/detail/services/caseStudyContent';
import { localCaseStudyProvider } from '../../src/features/projects/detail/services/caseStudyProvider';
import type {
  ArchitectureModel,
  ProjectCaseStudy,
} from '../../src/features/projects/detail/types/caseStudy.types';
import { resolveProjectCatalog } from '../../src/features/projects/services/projectCatalog';
import { LOCAL_PROJECT_CATALOG } from '../../src/features/projects/services/projectContentProvider';
import { resolveCatalog } from '../../src/features/technology/services/technologyCatalog';
import { LOCAL_TECHNOLOGY_CATALOG } from '../../src/features/technology/services/technologyContentProvider';
import { renderApp } from '../renderApp';

const PREVIEW: ContentPolicy = { includePending: true, includeDevOnly: true };
const PUBLIC: ContentPolicy = { includePending: false, includeDevOnly: false };
const TECH_IDS = new Set(LOCAL_TECHNOLOGY_CATALOG.technologies.map((t) => t.id));
const PROJECTS = new Map(
  LOCAL_PROJECT_CATALOG.projects.map((p) => [p.id, { slug: p.slug, mediaIds: p.mediaIds }]),
);
const DECISIONS = new Set(CASE_STUDY.technicalDecisions.map((d) => d.id));
const catalogEs = () =>
  resolveProjectCatalog(
    LOCAL_PROJECT_CATALOG,
    resolveCatalog(LOCAL_TECHNOLOGY_CATALOG, 'es', PREVIEW),
    'es',
    PREVIEW,
  );
const ARCH = CASE_STUDY.architectures[0]!;
const ALL = (model: ArchitectureModel) => new Set(expandableContainers(model));

const withArch = (patch: Partial<ArchitectureModel>): ArchitectureModel => ({ ...ARCH, ...patch });

/** Ninguna caja de nodo se superpone con otra (motor de distribución). */
function overlaps(layout: GraphLayout): string[] {
  const out: string[] = [];
  const boxes = layout.nodes;
  for (let i = 0; i < boxes.length; i++)
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!;
      const b = boxes[j]!;
      if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)
        out.push(`${a.node.id}×${b.node.id}`);
    }
  return out;
}

/* ── Modelo de datos y política de publicación ───────────────────────────────────────────── */

describe('Casos de estudio · modelo', () => {
  it('el caso de RONP Dev Studio es íntegro frente a los catálogos de proyectos (P007) y tecnologías (P006)', () => {
    expect(validateCaseStudy(CASE_STUDY, PROJECTS, TECH_IDS)).toEqual([]);
  });

  it('no contiene IP, puertos, nombres de red interna, rutas de servidor ni cadenas con forma de secreto', () => {
    const leaks = [
      '192.168.1.20',
      'host.tail0000.ts.net',
      'equipo.local',
      '/srv/app',
      'localhost',
      'token=abc',
    ];
    for (const leak of leaks) {
      const study: ProjectCaseStudy = {
        ...CASE_STUDY,
        overview: { ...CASE_STUDY.overview, scope: { es: `Ver ${leak}`, en: 'x' } },
      };
      expect(validateCaseStudy(study, PROJECTS, TECH_IDS).map((i) => i.kind)).toContain('sensitiveText');
    }
  });

  it('detecta referencias rotas: tecnología, decisión, padre, conexión, flujo y nivel', () => {
    const first = ARCH.nodes[0]!;
    const kinds = (model: ArchitectureModel) =>
      validateArchitecture(model, TECH_IDS, DECISIONS).map((i) => i.kind);
    expect(
      kinds(withArch({ nodes: [...ARCH.nodes, { ...first, id: 'x', technologyIds: ['no-existe'] }] })),
    ).toContain('unknownTechnology');
    expect(
      kinds(withArch({ nodes: [...ARCH.nodes, { ...first, id: 'x', decisionIds: ['adr-9999'] }] })),
    ).toContain('unknownDecision');
    expect(
      kinds(
        withArch({
          nodes: [...ARCH.nodes, { ...first, id: 'x', parentId: 'nadie', levels: ['components'] }],
        }),
      ),
    ).toContain('unknownParent');
    expect(kinds(withArch({ nodes: [...ARCH.nodes, first] }))).toContain('duplicateId');
    const edge = ARCH.edges[0]!;
    expect(
      kinds(withArch({ edges: [...ARCH.edges, { ...edge, id: 'loop', targetId: edge.sourceId }] })),
    ).toContain('selfEdge');
    expect(kinds(withArch({ edges: [...ARCH.edges, { ...edge, id: 'roto', targetId: 'nadie' }] }))).toContain(
      'unknownNode',
    );
    const flow = ARCH.flows.find((f) => f.steps.length > 2)!;
    const broken = { ...flow, steps: [flow.steps[0]!, { ...flow.steps[2]!, edgeId: ARCH.edges[0]!.id }] };
    expect(kinds(withArch({ flows: [broken] }))).toEqual(expect.arrayContaining(['brokenFlow']));
  });

  it('política: el caso en revisión NO se publica en la build pública; en vista previa sí', () => {
    expect(resolveCaseStudy(CASE_STUDY, PUBLIC)).toBeNull();
    expect(resolveCaseStudy(CASE_STUDY, PREVIEW)?.slug).toBe('ronp-dev-studio');
    expect(resolveCaseStudy({ ...CASE_STUDY, visibility: 'private' }, PREVIEW)).toBeNull();
    expect(resolveCaseStudy({ ...CASE_STUDY, publicationStatus: 'draft' }, PREVIEW)).toBeNull();
  });

  it('un nodo oculto arrastra sus conexiones y los flujos que lo recorren', () => {
    const hidden = {
      ...CASE_STUDY,
      architectures: [
        withArch({ nodes: ARCH.nodes.map((n) => (n.id === 'api' ? { ...n, visible: false } : n)) }),
      ],
    };
    const model = resolveCaseStudy(hidden, PREVIEW)!.architectures[0]!;
    expect(model.nodes.some((n) => n.id === 'api')).toBe(false);
    expect(model.edges.some((e) => e.sourceId === 'api' || e.targetId === 'api')).toBe(false);
    expect(model.flows.every((f) => f.steps.every((s) => s.nodeId !== 'api'))).toBe(true);
  });

  it('proveedor local: solo casos autorizados; slugs desconocidos o de prototipo devuelven null', async () => {
    const signal = new AbortController().signal;
    expect((await localCaseStudyProvider.load('ronp-dev-studio', signal))?.projectId).toBe('ronp-dev-studio');
    for (const slug of ['ronp-gym', 'smart-key', 'ronp-ecosystem', '__proto__', 'constructor'])
      expect(await localCaseStudyProvider.load(slug, signal)).toBeNull();
  });

  it('relacionados: excluye el actual, prioriza relaciones confirmadas y limita a 3; anterior/siguiente circular', () => {
    const catalog = catalogEs();
    const current = catalog.projects.find((p) => p.slug === 'ronp-dev-studio')!;
    const related = relatedProjects(catalog, current);
    expect(related.length).toBeLessThanOrEqual(3);
    expect(related.some((r) => r.project.id === current.id)).toBe(false);
    const { previous, next } = adjacentProjects(catalog, current);
    expect(previous?.id).not.toBe(current.id);
    expect(next?.id).not.toBe(current.id);
  });
});

/* ── Motor del diagrama ──────────────────────────────────────────────────────────────────── */

describe('Architecture Explorer · motor', () => {
  it('ofrece solo los niveles con datos', () => {
    expect(availableLevels(ARCH)).toEqual(['context', 'containers', 'components']);
    const flat = withArch({
      nodes: ARCH.nodes
        .filter((n) => n.levels.includes('context'))
        .map((n) => ({ ...n, levels: ['context' as const] })),
    });
    expect(availableLevels(flat)).toEqual(['context']);
  });

  it('contenedores: sin superposiciones; con «planificado» desactivado desaparecen proxy y base de datos', () => {
    const all = computeGraph(ARCH, { level: 'containers', expanded: new Set(), includePlanned: true });
    expect(overlaps(all)).toEqual([]);
    expect(all.nodes.map((n) => n.node.id)).toEqual(
      expect.arrayContaining(['spa', 'api', 'proxy', 'database']),
    );
    const built = computeGraph(ARCH, { level: 'containers', expanded: new Set(), includePlanned: false });
    expect(built.nodes.map((n) => n.node.id)).not.toContain('database');
    expect(built.edges.every((e) => !e.planned)).toBe(true);
  });

  it('componentes: un contenedor expandido es un grupo; contraído, sus conexiones se agregan', () => {
    const open = computeGraph(ARCH, { level: 'components', expanded: ALL(ARCH), includePlanned: true });
    expect(open.groups.map((g) => g.node.id)).toEqual(expect.arrayContaining(['spa', 'api']));
    expect(open.nodes.find((n) => n.node.id === 'api-controller')?.groupId).toBe('api');
    expect(overlaps(open)).toEqual([]);
    const closed = computeGraph(ARCH, {
      level: 'components',
      expanded: new Set(['spa']),
      includePlanned: true,
    });
    const api = closed.nodes.find((n) => n.node.id === 'api');
    expect(api?.hiddenChildren).toBeGreaterThan(0);
    expect(closed.nodes.some((n) => n.node.id === 'api-controller')).toBe(false);
    expect(edgesOf(closed, 'api').length).toBeGreaterThan(0);
  });

  it('orientación vertical (arriba → abajo): mismas capas, sin superposiciones y más alta que ancha', () => {
    for (const model of [ARCH, syntheticArchitecture(100)]) {
      const view = { level: 'components' as const, expanded: ALL(model), includePlanned: true };
      const tb = computeGraph(model, { ...view, direction: 'TB' });
      const lr = computeGraph(model, view);
      expect(tb.direction).toBe('TB');
      expect(overlaps(tb)).toEqual([]);
      expect(tb.nodes).toHaveLength(lr.nodes.length);
      expect(tb.height / tb.width).toBeGreaterThan(lr.height / lr.width);
    }
  });

  it('cada conexión dibujada une nodos visibles; las flechas navegan entre vecinos', () => {
    const layout = computeGraph(ARCH, { level: 'components', expanded: ALL(ARCH), includePlanned: true });
    const ids = new Set(layout.nodes.map((n) => n.node.id));
    for (const e of layout.edges) {
      expect(ids.has(e.sourceId)).toBe(true);
      expect(ids.has(e.targetId)).toBe(true);
      expect(e.path.startsWith('M')).toBe(true);
    }
    const start = layout.nodes[0]!.node.id;
    const moved = (['right', 'down', 'left', 'up'] as const).map((d) => nearestInDirection(layout, start, d));
    expect(moved.some((id) => id !== undefined && id !== start)).toBe(true);
  });

  it('zoom acotado (40 %–200 %), ajuste con mínimo legible y zoom alrededor del cursor', () => {
    expect(clampScale(0.1)).toBe(0.4);
    expect(clampScale(9)).toBe(2);
    expect(fitTransform(320, 400, 2000, 900).scale).toBeCloseTo(0.8);
    expect(fitTransform(1600, 900, 800, 400).scale).toBeCloseTo(1.1);
    const z = zoomAt({ scale: 1, x: 0, y: 0 }, 2, 100, 100);
    expect(z.scale).toBe(2);
    expect(100 - z.x).toBeCloseTo(200); // el punto bajo el cursor no se mueve
  });

  it('rendimiento con grafos sintéticos de 10 a 200 nodos (solo pruebas)', () => {
    for (const n of [10, 25, 50, 100, 200]) {
      const model = syntheticArchitecture(n);
      expect(model.nodes).toHaveLength(n);
      expect(validateArchitecture(model, TECH_IDS, new Set())).toEqual([]);
      const started = performance.now();
      const layout = computeGraph(model, { level: 'components', expanded: ALL(model), includePlanned: true });
      const elapsed = performance.now() - started;
      expect(layout.nodes.length + layout.groups.length).toBe(n);
      expect(overlaps(layout)).toEqual([]);
      // Umbral holgado (CI compartida): detecta regresiones de orden de complejidad, no mide.
      expect(elapsed).toBeLessThan(1500);
    }
  });
});

/* ── Página /proyectos/:slug ─────────────────────────────────────────────────────────────── */

async function renderCase(path = '/proyectos/ronp-dev-studio') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  await screen.findByRole('group', { name: /Diagrama de arquitectura/ }, { timeout: 8000 });
  return view;
}

const explorer = () => document.getElementById('arquitectura')!;
const node = (name: string) => within(explorer()).getByRole('button', { name: new RegExp(`^${name},`) });
const queryNode = (name: string) =>
  within(explorer()).queryByRole('button', { name: new RegExp(`^${name},`) });

describe('Casos de estudio · página', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('RONP Dev Studio: secciones con contenido, título SEO, sin indexar y navegación de secciones', async () => {
    await renderCase();
    expect(screen.getByRole('heading', { level: 1, name: 'RONP Dev Studio' })).toBeInTheDocument();
    expect(document.title).toBe('RONP Dev Studio | RONP Dev Studio — Ronald Peña');
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    for (const id of [
      'resumen',
      'problema',
      'funcionalidades',
      'arquitectura',
      'flujos',
      'tecnologias',
      'decisiones',
      'retos',
      'seguridad',
      'rendimiento',
      'evolucion',
      'evidencias',
    ])
      expect(document.getElementById(id), id).not.toBeNull();
    // Sin demostraciones autorizadas: la sección no existe (nunca vacía).
    expect(document.getElementById('demos')).toBeNull();
    const nav = screen.getByRole('navigation', { name: 'Secciones del caso de estudio' });
    expect(within(nav).getByRole('link', { name: 'Arquitectura' })).toHaveAttribute('href', '#arquitectura');
    expect(within(nav).queryByRole('link', { name: 'Demostraciones' })).toBeNull();
    expect(screen.getByText('En revisión: pendiente de aprobación')).toBeInTheDocument();
  }, 20_000);

  it('slugs inexistentes, inválidos o excluidos (Smart Key, Ecosystem) son «no encontrado»', async () => {
    for (const path of [
      '/proyectos/smart-key',
      '/proyectos/ronp-ecosystem',
      '/proyectos/no-existe',
      '/proyectos/A_B',
    ]) {
      const view = renderApp(path);
      expect(
        await screen.findByRole('heading', { name: 'Página no encontrada' }, { timeout: 8000 }),
      ).toBeInTheDocument();
      view.unmount();
    }
  }, 30_000);

  it('en inglés: textos de la interfaz y del caso traducidos', async () => {
    renderApp('/en/proyectos/ronp-dev-studio');
    await screen.findByRole('group', { name: /Architecture diagram/ }, { timeout: 8000 });
    expect(screen.getByRole('navigation', { name: 'Case study sections' })).toBeInTheDocument();
    expect(within(explorer()).getByRole('button', { name: /^REST API,/ })).toBeInTheDocument();
  }, 20_000);

  it('relacionados excluye el proyecto actual y regresa a la galería con sus filtros', async () => {
    await renderCase();
    const related = document.getElementById('relacionados');
    if (related) expect(within(related).queryByRole('heading', { name: 'RONP Dev Studio' })).toBeNull();
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' });
    expect(within(crumbs).getByRole('link', { name: 'Proyectos' })).toHaveAttribute('href', '/proyectos');
  }, 20_000);

  it('funcionalidades: filtro por categoría y detalle de la seleccionada', async () => {
    const user = userEvent.setup();
    await renderCase();
    const section = document.getElementById('funcionalidades')!;
    const chips = within(section).getAllByRole('button', { pressed: false });
    const before = within(section).getAllByRole('button').length;
    await user.click(chips[0]!);
    await waitFor(() => {
      expect(within(section).getAllByRole('button').length).toBeLessThanOrEqual(before);
    });
  }, 20_000);
});

describe('Architecture Explorer · interacción', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('selección: panel de detalle, conexiones resaltadas y cierre con Escape', async () => {
    const user = userEvent.setup();
    await renderCase();
    expect(within(explorer()).getByRole('heading', { name: 'Explora la arquitectura' })).toBeInTheDocument();
    await user.click(node('API REST'));
    expect(node('API REST')).toHaveAttribute('aria-pressed', 'true');
    const panel = within(explorer()).getByRole('complementary');
    expect(within(panel).getByRole('heading', { name: 'API REST' })).toBeInTheDocument();
    expect(explorer().querySelectorAll('path[data-lit]').length).toBeGreaterThan(0);
    expect(explorer().querySelectorAll('button[data-dim]').length).toBeGreaterThan(0);
    // Navegar a una conexión desde el panel selecciona ese nodo.
    const connection = within(panel).getAllByRole('button', { name: /Aplicación web \(SPA\)/ })[0]!;
    await user.click(connection);
    expect(node('Aplicación web \\(SPA\\)')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(within(explorer()).getByRole('group', { name: /Diagrama/ }), { key: 'Escape' });
    expect(explorer().querySelectorAll('button[aria-pressed="true"][data-tone]').length).toBe(0);
  }, 20_000);

  it('niveles, contraer/expandir, filtro de lo planificado y versión en texto', async () => {
    const user = userEvent.setup();
    await renderCase();
    expect(within(explorer()).getByRole('button', { name: 'Contenedores' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(queryNode('PostgreSQL')).not.toBeNull();
    await user.click(within(explorer()).getByRole('checkbox', { name: 'Incluir lo planificado' }));
    expect(queryNode('PostgreSQL')).toBeNull();
    await user.click(within(explorer()).getByRole('checkbox', { name: 'Incluir lo planificado' }));

    await user.click(within(explorer()).getByRole('button', { name: 'Componentes' }));
    expect(queryNode('Controlador REST')).not.toBeNull();
    await user.click(within(explorer()).getByRole('button', { name: 'Contraer API REST' }));
    expect(queryNode('Controlador REST')).toBeNull();
    await user.click(within(explorer()).getByRole('button', { name: 'Expandir API REST' }));
    expect(queryNode('Controlador REST')).not.toBeNull();

    await user.click(within(explorer()).getByRole('button', { name: 'Contexto' }));
    expect(queryNode('RONP Dev Studio')).not.toBeNull();
    expect(queryNode('API REST')).toBeNull();

    await user.click(within(explorer()).getByRole('button', { name: 'Texto' }));
    expect(
      within(explorer()).getByRole('heading', { name: 'Arquitectura en texto · nivel contexto' }),
    ).toBeInTheDocument();
    expect(within(explorer()).queryByRole('group', { name: /Diagrama/ })).toBeNull();
    await user.click(within(explorer()).getByRole('button', { name: 'RONP Dev Studio' }));
    expect(
      within(within(explorer()).getByRole('complementary')).getByRole('heading', { name: 'RONP Dev Studio' }),
    ).toBeInTheDocument();
  }, 30_000);

  it('zoom con botones y teclado; restablecer vuelve al estado inicial', async () => {
    const user = userEvent.setup();
    await renderCase();
    const value = () => within(explorer()).getByText(/^\d+ %$/).textContent;
    const initial = value();
    await user.click(within(explorer()).getByRole('button', { name: 'Acercar' }));
    expect(value()).not.toBe(initial);
    fireEvent.keyDown(within(explorer()).getByRole('group', { name: /Diagrama/ }), { key: '-' });
    fireEvent.keyDown(within(explorer()).getByRole('group', { name: /Diagrama/ }), { key: '-' });
    expect(Number.parseInt(value(), 10)).toBeLessThan(Number.parseInt(initial, 10));
    await user.click(within(explorer()).getByRole('button', { name: 'Componentes' }));
    await user.click(within(explorer()).getByRole('button', { name: 'Restablecer vista' }));
    expect(within(explorer()).getByRole('button', { name: 'Contenedores' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }, 20_000);

  it('teclado: un único nodo tabulable y las flechas mueven el foco', async () => {
    await renderCase();
    const tabbable = explorer().querySelectorAll('button[data-tone][tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    const first = tabbable[0] as HTMLButtonElement;
    act(() => {
      first.focus();
    });
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      fireEvent.keyDown(document.activeElement!, { key });
      if (document.activeElement !== first) break;
    }
    expect(document.activeElement).not.toBe(first);
    expect(document.activeElement).toHaveAttribute('data-tone');
  }, 20_000);

  it('flujo: reproducir avanza por pasos, pausa, paso a paso y reinicio (sin telemetría)', async () => {
    await renderCase();
    const flows = document.getElementById('flujos')!;
    expect(within(flows).getByText(/no telemetría en tiempo real/)).toBeInTheDocument();
    fireEvent.click(within(flows).getByRole('button', { name: /Consulta de la configuración pública/ }));
    expect(within(explorer()).getByRole('button', { name: 'Componentes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(flows).getByText(/^Paso 1 de \d+$/)).toBeInTheDocument();
    expect(explorer().querySelector('button[data-current]')).not.toBeNull();

    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    fireEvent.click(within(flows).getByRole('button', { name: 'Reproducir recorrido' }));
    act(() => {
      vi.advanceTimersByTime(2200);
    });
    expect(within(flows).getByText(/^Paso 2 de \d+$/)).toBeInTheDocument();
    fireEvent.click(within(flows).getByRole('button', { name: 'Pausar recorrido' }));
    act(() => {
      vi.advanceTimersByTime(6600);
    });
    expect(within(flows).getByText(/^Paso 2 de \d+$/)).toBeInTheDocument();
    vi.useRealTimers();

    fireEvent.click(within(flows).getByRole('button', { name: 'Paso siguiente' }));
    expect(within(flows).getByText(/^Paso 3 de \d+$/)).toBeInTheDocument();
    fireEvent.click(within(flows).getByRole('button', { name: 'Paso anterior' }));
    expect(within(flows).getByText(/^Paso 2 de \d+$/)).toBeInTheDocument();
    fireEvent.click(within(flows).getByRole('button', { name: 'Reiniciar' }));
    expect(within(flows).getByText(/^Paso 1 de \d+$/)).toBeInTheDocument();
    expect(explorer().querySelector('path[data-direction]')).toBeNull(); // paso 1: aún sin tramo recorrido
    fireEvent.click(within(flows).getByRole('button', { name: 'Salir del recorrido' }));
    expect(explorer().querySelector('button[data-current]')).toBeNull();
  }, 20_000);

  it(
    'axe-core sin infracciones en el caso de estudio (contraste: navegador real)',
    { timeout: 40_000 },
    async () => {
      const user = userEvent.setup();
      await renderCase();
      const rules = {
        'color-contrast': { enabled: false },
        'label-content-name-mismatch': { enabled: true },
      };
      let result = await axe.run(document.body, { rules });
      expect(
        result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
      await user.click(node('API REST'));
      await user.click(within(explorer()).getByRole('button', { name: 'Texto' }));
      result = await axe.run(document.body, { rules });
      expect(
        result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
      ).toEqual([]);
    },
  );
});
