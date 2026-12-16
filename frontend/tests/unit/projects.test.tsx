import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import type { ContentPolicy } from '../../src/app/config/contentPolicy';
import { homeFeaturedProjects } from '../../src/features/home/data/featuredProjects';
import { PROJECTS } from '../../src/features/projects/data/projects';
import {
  GALLERY_PAGE_SIZE,
  ProjectGallery,
} from '../../src/features/projects/components/ProjectGallery/ProjectGallery';
import { syntheticProjects } from '../../src/features/projects/dev/syntheticProjects';
import { useProjectCatalog } from '../../src/features/projects/hooks/useProjectCatalog';
import { layoutEcosystem } from '../../src/features/projects/lib/ecosystem';
import {
  applyProjectFilter,
  buildProjectIndex,
  EMPTY_PROJECT_FILTER,
  filterOptions,
  readGalleryState,
  sanitizeState,
  writeGalleryState,
} from '../../src/features/projects/lib/filtering';
import {
  featuredProjects,
  isSafePublicUrl,
  resolveProjectCatalog,
  sharedTechnologies,
  validateProjectCatalog,
} from '../../src/features/projects/services/projectCatalog';
import {
  LOCAL_PROJECT_CATALOG,
  type ProjectContentProvider,
} from '../../src/features/projects/services/projectContentProvider';
import type { Project, ProjectCatalogSource } from '../../src/features/projects/types/project.types';
import { TECHNOLOGY_PROJECTS } from '../../src/features/technology/data/technologyProjects';
import { resolveCatalog } from '../../src/features/technology/services/technologyCatalog';
import { LOCAL_TECHNOLOGY_CATALOG } from '../../src/features/technology/services/technologyContentProvider';
import { MemoryRouter } from 'react-router';
import { messages } from '../../src/i18n/config';
import { I18nContext } from '../../src/i18n/i18n-context';
import { renderApp } from '../renderApp';

const PREVIEW: ContentPolicy = { includePending: true, includeDevOnly: true };
const PRODUCTION_PREVIEW: ContentPolicy = { includePending: true, includeDevOnly: false };
const PUBLIC: ContentPolicy = { includePending: false, includeDevOnly: false };
const TECH_IDS = new Set(LOCAL_TECHNOLOGY_CATALOG.technologies.map((t) => t.id));
const techEs = () => resolveCatalog(LOCAL_TECHNOLOGY_CATALOG, 'es', PREVIEW);
const catalogEs = (source: ProjectCatalogSource = LOCAL_PROJECT_CATALOG, policy = PREVIEW) =>
  resolveProjectCatalog(source, techEs(), 'es', policy);
const labels = (catalog: ReturnType<typeof catalogEs>) => ({
  category: (id: string) => catalog.categories.find((c) => c.id === id)?.name ?? id,
  type: (type: keyof typeof messages.es.projects.productType) => messages.es.projects.productType[type],
  family: (id: string) => catalog.families.find((f) => f.id === id)?.name ?? '',
});

const withProject = (patch: Partial<Project>, index = 0): ProjectCatalogSource => ({
  ...LOCAL_PROJECT_CATALOG,
  projects: LOCAL_PROJECT_CATALOG.projects.map((p, i) => (i === index ? { ...p, ...patch } : p)),
});

async function renderProjects(path = '/proyectos') {
  if (!document.querySelector('meta[name="description"]')) {
    const meta = document.createElement('meta');
    meta.name = 'description';
    document.head.append(meta);
  }
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  return view;
}

const gallery = () => screen.getByRole('region', { name: 'Galería de proyectos' });
const cards = () => within(gallery()).queryAllByRole('article');
const cardNames = () => cards().map((c) => within(c).getByRole('heading', { level: 3 }).textContent);

/* ── Modelo de datos ─────────────────────────────────────────────────────────────────────── */

describe('Proyectos · catálogo compartido', () => {
  it('es íntegro: ids y slugs únicos, categorías, familias, medios y tecnologías existentes', () => {
    expect(validateProjectCatalog(LOCAL_PROJECT_CATALOG, TECH_IDS)).toEqual([]);
    const slugs = LOCAL_PROJECT_CATALOG.projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('la validación detecta slugs duplicados, privados, enlaces inseguros, medios y tecnologías inexistentes', () => {
    const [first, second] = LOCAL_PROJECT_CATALOG.projects;
    if (!first || !second) throw new Error('catálogo vacío');
    const broken: ProjectCatalogSource = {
      ...LOCAL_PROJECT_CATALOG,
      projects: [
        first,
        {
          ...second,
          slug: first.slug,
          visibility: 'private',
          categoryIds: ['no-existe'],
          mediaIds: ['nada'],
          highlightTechnologyIds: ['cobol'],
          links: [
            { kind: 'demo', href: 'http://demo.example.com', verification: 'verified', visible: true },
            { kind: 'website', href: 'https://192.168.1.10/panel', verification: 'verified', visible: true },
          ],
        },
      ],
    };
    const kinds = validateProjectCatalog(broken, TECH_IDS).map((i) => i.kind);
    expect(kinds).toEqual(
      expect.arrayContaining([
        'duplicateSlug',
        'privateProject',
        'unknownCategory',
        'unknownMedia',
        'unknownTechnology',
        'unsafeLink',
      ]),
    );
  });

  it('solo admite enlaces públicos https sin credenciales, puertos ni direcciones internas', () => {
    expect(isSafePublicUrl('https://github.com/RDPA-GitHub/Portafolio-ronp-dev-studio')).toBe(true);
    for (const bad of [
      'http://example.com',
      'https://user:pass@example.com',
      'https://example.com:8443',
      'https://10.0.0.4/',
      'https://192.168.0.2/',
      'https://100.101.1.1/',
      'https://equipo.tail1234.ts.net/',
      'https://servidor.local/',
      'javascript:alert(1)',
    ])
      expect(isSafePublicUrl(bad), bad).toBe(false);
  });

  it('UNBROKEN muestra solo capturas reales del entorno de prueba, propias, con texto alternativo', () => {
    const media = LOCAL_PROJECT_CATALOG.media.filter((m) => m.projectId === 'unbroken-qr-commerce');
    expect(media.map((m) => m.id)).toEqual(['ub-dashboard', 'ub-products', 'ub-mobile-checkout']);
    for (const m of media) {
      expect(m.mediaType).toBe('implementationCapture');
      expect(m.publicationAuthorized).toBe(false);
      expect(m.altText.es.length).toBeGreaterThan(20);
      expect(m.altText.en.length).toBeGreaterThan(20);
      expect(m.source.src).toMatch(/unbroken-qr-commerce\/.+\.webp$/);
      expect(JSON.stringify(m)).not.toMatch(/localhost|\b\d{1,3}(\.\d{1,3}){3}\b/);
    }
  });

  it('no contiene proyectos excluidos (Smart Key, Ecosystem), direcciones internas ni datos privados', () => {
    const text = JSON.stringify(LOCAL_PROJECT_CATALOG);
    for (const banned of [
      /Smart Key/i,
      /RONP Ecosystem/i,
      /\b\d{1,3}(\.\d{1,3}){3}\b/,
      /ts\.net/,
      /\bfolio\b/i,
      /token/i,
    ])
      expect(text, String(banned)).not.toMatch(banned);
    expect(LOCAL_PROJECT_CATALOG.projects.every((p) => p.visibility === 'public')).toBe(true);
  });

  it('publicación pública: lo pendiente, los borradores y los medios no autorizados no se muestran', () => {
    expect(catalogEs(LOCAL_PROJECT_CATALOG, PUBLIC).projects).toEqual([]);
    const approved: ProjectCatalogSource = {
      ...LOCAL_PROJECT_CATALOG,
      categories: LOCAL_PROJECT_CATALOG.categories.map((c) => ({ ...c, verification: 'verified' })),
      families: LOCAL_PROJECT_CATALOG.families.map((f) => ({ ...f, verification: 'verified' })),
      media: LOCAL_PROJECT_CATALOG.media.map((m) => ({ ...m, verification: 'verified' })),
      projects: LOCAL_PROJECT_CATALOG.projects.map((p, i) => ({
        ...p,
        verification: 'verified',
        publicationStatus: i === 0 ? 'published' : 'draft',
      })),
    };
    const pub = catalogEs(approved, PUBLIC);
    expect(pub.projects.map((p) => p.id)).toEqual(['ronp-dev-studio']);
    // Capturas aprobadas pero sin autorización de publicación: fuera.
    expect(pub.projects[0]?.media).toEqual([]);
    // Datos de demostración: jamás en producción.
    const demo = syntheticProjects(3);
    expect(resolveProjectCatalog(demo, techEs(), 'es', PRODUCTION_PREVIEW).projects).toEqual([]);
  });

  it('una sola fuente: Skills y la portada derivan sus proyectos de este catálogo', () => {
    expect(TECHNOLOGY_PROJECTS.map((p) => p.id)).toEqual(PROJECTS.map((p) => p.id));
    const projectIds = new Set(PROJECTS.map((p) => p.id));
    expect(LOCAL_TECHNOLOGY_CATALOG.associations.every((a) => projectIds.has(a.projectId))).toBe(true);
    expect(homeFeaturedProjects('es', PREVIEW).map((p) => p.slug)).toEqual(
      featuredProjects(catalogEs()).map((p) => p.slug),
    );
    expect(homeFeaturedProjects('es', PUBLIC)).toEqual([]);
  });

  it('las tecnologías de cada proyecto salen del catálogo P006, con su estado (sin copiar registros)', () => {
    const gym = catalogEs().projects.find((p) => p.id === 'ronp-gym');
    expect(gym?.technologies.find((t) => t.id === 'spring-boot')?.status).toBe('implemented');
    expect(gym?.technologies.find((t) => t.id === 'react-native')?.status).toBe('planned');
    expect(gym?.technologies[0]?.highlighted).toBe(true);
    expect(catalogEs().projects.find((p) => p.id === 'ronp-dev-studio')?.links[0]?.kind).toBe('repository');
  });
});

/* ── Búsqueda, filtros, orden y URL ──────────────────────────────────────────────────────── */

describe('Proyectos · búsqueda, filtros y orden', () => {
  const catalog = catalogEs();
  const index = buildProjectIndex(catalog, labels(catalog));
  const run = (filter = EMPTY_PROJECT_FILTER, sort: 'relevance' | 'name' | 'featured' = 'relevance') =>
    applyProjectFilter(catalog, filter, sort, index, 'es').map((p) => p.id);

  it('busca sin acentos ni mayúsculas en nombre, descripción, tecnología, categoría y etiquetas', () => {
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'GIMNASIOS' })).toEqual(['ronp-gym']);
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'orquestacion' })).toEqual(['ronp-agent-center']);
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'spring boot' })).toEqual([
      'ronp-dev-studio',
      'ronp-gym',
      'ronp-digital-task-app',
      'unbroken-qr-commerce',
    ]);
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'EXPO' })).toEqual(['ronp-digital-task-app']);
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'inteligencia artificial' })).toEqual(['ronp-agent-center']);
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'cobol' })).toEqual([]);
  });

  it('O dentro de una dimensión, Y entre dimensiones', () => {
    expect(run({ ...EMPTY_PROJECT_FILTER, categories: ['saas', 'artificial-intelligence'] })).toEqual([
      'ronp-agent-center',
      'ronp-gym',
    ]);
    expect(
      run({ ...EMPTY_PROJECT_FILTER, categories: ['web-applications'], technologies: ['claude-code'] }),
    ).toEqual(['ronp-dev-studio']);
    expect(run({ ...EMPTY_PROJECT_FILTER, types: ['saas'], technologies: ['claude-code'] })).toEqual([]);
  });

  it('ordena por relevancia, nombre y destacados', () => {
    expect(run({ ...EMPTY_PROJECT_FILTER, query: 'gym' })[0]).toBe('ronp-gym');
    expect(run(EMPTY_PROJECT_FILTER, 'name')).toEqual([
      'ronp-agent-center',
      'ronp-dev-studio',
      'ronp-digital-task-app',
      'ronp-gym',
      'unbroken-qr-commerce',
    ]);
    expect(run(EMPTY_PROJECT_FILTER, 'featured')).toEqual([
      'ronp-dev-studio',
      'ronp-agent-center',
      'ronp-gym',
      'ronp-digital-task-app',
      'unbroken-qr-commerce',
    ]);
  });

  it('solo ofrece opciones con datos reales (sin demos ni fechas; «caso de estudio» solo con casos en la build)', () => {
    const options = filterOptions(catalog);
    expect(options.demo).toBe(false);
    // P008: el único caso de estudio autorizado (RONP Dev Studio) entra en la vista previa.
    expect(options.caseStudy).toBe(true);
    expect(run({ ...EMPTY_PROJECT_FILTER, caseStudy: true })).toEqual(['ronp-dev-studio']);
    expect(options.updated).toBe(false);
    expect(options.featured).toBe(true);
    expect(options.categories).not.toContain('iot-hardware');
  });

  it('lee y escribe el estado en la URL y descarta valores desconocidos', () => {
    const options = filterOptions(catalog);
    const slugs = new Set(catalog.projects.map((p) => p.slug));
    const params = new URLSearchParams(
      'q=gym&categoria=saas,inventada&tecnologia=java&orden=name&vista=ecosystem&proyecto=ronp-gym&demo=1',
    );
    const state = sanitizeState(readGalleryState(params), options, slugs);
    expect(state.filter).toMatchObject({
      query: 'gym',
      categories: ['saas'],
      technologies: ['java'],
      demo: false,
    });
    expect(state).toMatchObject({ sort: 'name', view: 'ecosystem', preview: 'ronp-gym' });
    const written = writeGalleryState(state, new URLSearchParams());
    expect(written.toString()).toBe(
      'q=gym&categoria=saas&tecnologia=java&orden=name&vista=ecosystem&proyecto=ronp-gym',
    );
    const hostile = sanitizeState(
      readGalleryState(new URLSearchParams('proyecto=<script>&vista=x&orden=updated')),
      options,
      slugs,
    );
    expect(hostile).toMatchObject({ preview: null, view: 'showcase', sort: 'relevance' });
  });

  it('el catálogo sintético (solo desarrollo) filtra 500 proyectos en poco tiempo', () => {
    const big = resolveProjectCatalog(syntheticProjects(500), techEs(), 'es', PREVIEW);
    const bigIndex = buildProjectIndex(big, labels(big));
    const start = performance.now();
    const found = applyProjectFilter(
      big,
      { ...EMPTY_PROJECT_FILTER, query: 'demo 4', categories: ['saas'] },
      'name',
      bigIndex,
      'es',
    );
    const elapsed = performance.now() - start;
    expect(found.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(100);
  });
});

/* ── Ecosistema ──────────────────────────────────────────────────────────────────────────── */

describe('Proyectos · ecosistema', () => {
  it('solo usa relaciones del catálogo: tecnologías compartidas, confirmadas solo si todos la implementan', () => {
    const catalog = catalogEs();
    expect(catalog.relationships).toEqual([]);
    const shared = sharedTechnologies(catalog);
    const java = shared.find((s) => s.id === 'java');
    expect(java?.projects.map((p) => p.id).sort()).toEqual([
      'ronp-dev-studio',
      'ronp-digital-task-app',
      'ronp-gym',
      'unbroken-qr-commerce',
    ]);
    expect(java?.confirmed).toBe(true);
    expect(shared.find((s) => s.id === 'codex')?.confirmed).toBe(false);
    const layout = layoutEcosystem(catalog);
    // Cada arista corresponde a un uso real del proyecto.
    for (const edge of layout.edges) {
      const use = catalog.projects
        .find((p) => p.id === edge.projectId)
        ?.technologies.find((t) => t.id === edge.techId);
      expect(use).toBeDefined();
      expect(edge.confirmed).toBe(use?.status === 'implemented');
    }
    // Cada familia ocupa un tramo continuo; dentro de ella, el que más comparte queda al centro.
    const sharedCount = (id: string) => shared.filter((t) => t.projects.some((p) => p.id === id)).length;
    const familyRuns = layout.projects.map((p) => p.project.familyId).filter((f, i, all) => f !== all[i - 1]);
    expect(familyRuns).toEqual([...new Set(familyRuns)]);
    for (const familyId of new Set(familyRuns)) {
      const group = layout.projects.filter((p) => p.project.familyId === familyId);
      const center = group[Math.floor(group.length / 2)]?.project.id ?? '';
      expect(sharedCount(center)).toBe(Math.max(...group.map((p) => sharedCount(p.project.id))));
    }
    expect(layoutEcosystem(catalog)).toEqual(layout);
    // Capacidad: como máximo `perRow` por fila en 3 filas; lo que no cabe se cuenta, no se pierde.
    const narrow = layoutEcosystem(catalog, 2);
    expect(narrow.technologies.length).toBeLessThanOrEqual(6);
    expect(narrow.technologies.length + narrow.hidden).toBe(shared.length);
    expect(narrow.edges.every((e) => narrow.technologies.some((n) => n.tech.id === e.techId))).toBe(true);
  });
});

/* ── Página ──────────────────────────────────────────────────────────────────────────────── */

describe('Proyectos · página', () => {
  it('título, descripción, h1 y orden de secciones', async () => {
    await renderProjects();
    await waitFor(() => {
      expect(document.title).toBe('Proyectos | RONP Dev Studio — Ronald Peña');
    });
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(
      /^Explora proyectos de software, aplicaciones web y móviles/,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Ideas convertidas en soluciones.' }),
    ).toBeInTheDocument();
    const h2 = within(screen.getByRole('main'))
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    expect(h2).toEqual([
      'Productos en primer plano',
      'Galería de proyectos',
      'Qué tecnología usa cada proyecto',
      '¿Tienes una idea que convertir en solución?',
    ]);
  });

  it('los indicadores de la cabecera se calculan del catálogo publicado', async () => {
    await renderProjects();
    const catalog = catalogEs();
    const applied = new Set(
      catalog.projects.flatMap((p) =>
        p.technologies.filter((t) => t.status === 'implemented').map((t) => t.id),
      ),
    );
    const stats = screen.getByText('Tecnologías aplicadas').closest('dl');
    expect(stats).not.toBeNull();
    expect(within(stats as HTMLElement).getByText(String(applied.size))).toBeInTheDocument();
    expect(within(stats as HTMLElement).getByText(String(catalog.categories.length))).toBeInTheDocument();
  });

  it('destacados: navegación manual con botones, puntos y teclado; sin reproducción automática', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      await renderProjects();
      const showcase = screen.getByRole('region', { name: 'Productos en primer plano' });
      const slide = () => within(showcase).getByRole('group', { name: /^\d de 5:/ });
      expect(slide()).toHaveAccessibleName('1 de 5: RONP Dev Studio');
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(slide()).toHaveAccessibleName('1 de 5: RONP Dev Studio');
      fireEvent.click(within(showcase).getByRole('button', { name: 'Proyecto siguiente' }));
      expect(slide()).toHaveAccessibleName('2 de 5: RONP Agent Center');
      fireEvent.click(within(showcase).getByRole('button', { name: /UNBROKEN QR Commerce/ }));
      expect(slide()).toHaveAccessibleName('5 de 5: UNBROKEN QR Commerce');
      fireEvent.keyDown(slide(), { key: 'ArrowRight' });
      expect(slide()).toHaveAccessibleName('1 de 5: RONP Dev Studio');
      // Solo la diapositiva activa está montada: las imágenes de las demás no se descargan.
      expect(within(showcase).getAllByRole('heading', { level: 3 })).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('tarjetas: estado en texto, naturaleza de la imagen, miniatura liviana y composición de marca', async () => {
    await renderProjects();
    expect(cardNames()).toEqual([
      'RONP Dev Studio',
      'RONP Agent Center',
      'RONP Gym',
      'RONP Digital Task App',
      'UNBROKEN QR Commerce',
    ]);
    const dev = cards()[0]!;
    const img = within(dev).getByRole('img', { name: /Portada de RONP Dev Studio/ });
    expect(img.getAttribute('src')).toMatch(/home-dark-720.*\.webp$/);
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('width', '720');
    expect(within(dev).getByText('Captura real')).toBeInTheDocument();
    const gym = cards()[2]!;
    // En desarrollo: prototipo visual rotulado como tal, nunca como captura.
    expect(within(gym).getByRole('img', { name: /Prototipo del panel Gym Admin/ })).toBeInTheDocument();
    expect(within(gym).getByText('Prototipo visual')).toBeInTheDocument();
    expect(within(gym).queryByText('Captura real')).toBeNull();
    const tasks = cards()[3]!;
    expect(within(tasks).getByRole('img', { name: /en modo demostración/ })).toBeInTheDocument();
    expect(within(tasks).getByText('Captura real')).toBeInTheDocument();
    expect(within(gym).getByText('En desarrollo')).toBeInTheDocument();
    expect(within(gym).getByText('Sin desplegar')).toBeInTheDocument();
    // Sin botones ni enlaces anidados.
    for (const control of within(gallery()).getAllByRole('button'))
      expect(control.querySelector('a, button')).toBeNull();
    // Recurso que no carga: composición con aviso.
    fireEvent.error(img);
    expect(
      within(dev).getByRole('img', { name: 'RONP Dev Studio: Imagen no disponible' }),
    ).toBeInTheDocument();
  });

  it('búsqueda en vivo sin red, conteo, sin resultados y limpieza', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const user = userEvent.setup();
    const { router } = await renderProjects();
    const search = screen.getByRole('searchbox', { name: 'Buscar proyectos' });
    await user.type(search, 'agentes');
    expect(cardNames()).toEqual(['RONP Agent Center']);
    expect(screen.getByText('1 de 5 proyectos')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=agentes');
    await user.clear(search);
    await user.type(search, 'xyz');
    expect(screen.getByRole('heading', { name: 'Sin coincidencias' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda y filtros' }));
    expect(cards()).toHaveLength(5);
    await user.type(search, 'gym');
    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  }, 30_000);

  it('filtros combinados, chips y orden', async () => {
    const user = userEvent.setup();
    const { router } = await renderProjects();
    const categories = within(gallery()).getByRole('group', { name: 'Categoría' });
    await user.click(within(categories).getByRole('button', { name: /^SaaS/ }));
    expect(cardNames()).toEqual(['RONP Gym']);
    await user.click(within(categories).getByRole('button', { name: /^Inteligencia artificial/ }));
    expect(cardNames()).toEqual(['RONP Agent Center', 'RONP Gym']);
    await user.click(within(categories).getByRole('button', { name: /^Todos/ }));
    expect(cards()).toHaveLength(5);
    await user.click(within(gallery()).getByRole('button', { name: 'Filtros' }));
    const tech = within(gallery()).getByRole('group', { name: 'Tecnología' });
    await user.click(within(tech).getByRole('checkbox', { name: 'Claude Code' }));
    expect(cardNames()).toEqual(['RONP Dev Studio', 'RONP Agent Center']);
    await user.click(within(categories).getByRole('button', { name: /^Herramientas de desarrollo/ }));
    expect(cardNames()).toEqual(['RONP Dev Studio', 'RONP Agent Center']);
    await user.click(within(categories).getByRole('button', { name: /^Aplicaciones web/ }));
    expect(cardNames()).toEqual(['RONP Dev Studio', 'RONP Agent Center']);
    const chips = within(gallery()).getByRole('list', { name: 'Filtros activos' });
    await user.click(within(chips).getByRole('button', { name: /Claude Code/ }));
    expect(within(tech).getByRole('checkbox', { name: 'Claude Code' })).not.toBeChecked();
    await user.selectOptions(within(gallery()).getByRole('combobox', { name: 'Ordenar' }), 'name');
    expect(cardNames()).toEqual([
      'RONP Agent Center',
      'RONP Dev Studio',
      'RONP Digital Task App',
      'RONP Gym',
      'UNBROKEN QR Commerce',
    ]);
    expect(router.state.location.search).toContain('orden=name');
    // Sin fechas verificadas no se ofrece ordenar por actualización.
    expect(within(gallery()).queryByRole('option', { name: 'Actualización' })).toBeNull();
  }, 30_000);

  it('una vista filtrada se comparte por URL y se conserva al cambiar de idioma', async () => {
    const user = userEvent.setup();
    const { router } = await renderProjects('/proyectos?categoria=saas&q=gym');
    expect(cardNames()).toEqual(['RONP Gym']);
    await user.click(screen.getAllByRole('link', { name: 'English' })[0]!);
    await screen.findByRole('heading', { level: 1, name: 'Ideas turned into solutions.' });
    expect(router.state.location.pathname).toBe('/en/proyectos');
    expect(router.state.location.search).toBe('?categoria=saas&q=gym');
    expect(
      within(screen.getByRole('region', { name: 'Project gallery' })).getAllByRole('article'),
    ).toHaveLength(1);
  }, 30_000);

  it('vista previa: diálogo con foco, galería multimedia, tecnologías hacia Skills, Escape y foco de vuelta', async () => {
    const user = userEvent.setup();
    const { router } = await renderProjects();
    const opener = within(cards()[0]!).getByRole('button', { name: 'RONP Dev Studio' });
    await user.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'RONP Dev Studio' });
    expect(router.state.location.search).toBe('?proyecto=ronp-dev-studio');
    expect(within(dialog).getByRole('heading', { level: 2, name: 'RONP Dev Studio' })).toHaveFocus();
    // El resto de la página queda inerte (no se alcanza con teclado ni lector).
    const page = () => screen.getByRole('main', { hidden: true }).closest('body > *');
    expect(page()).toHaveAttribute('inert');
    // Galería multimedia: posición, siguiente, miniaturas, flechas, ampliar.
    const media = within(dialog).getByRole('group', { name: /Imagen 1 de 4/ });
    await user.click(within(media).getByRole('button', { name: 'Imagen siguiente' }));
    expect(within(media).getByText('Imagen 2 de 4')).toBeInTheDocument();
    await user.click(within(media).getByRole('button', { name: /Ver imagen 4/ }));
    expect(within(media).getByText('Imagen 4 de 4')).toBeInTheDocument();
    expect(within(media).getByRole('button', { name: 'Imagen siguiente' })).toBeDisabled();
    fireEvent.keyDown(media, { key: 'Home' });
    expect(within(media).getByText('Imagen 1 de 4')).toBeInTheDocument();
    const expand = within(media).getByRole('button', { name: 'Ampliar' });
    await user.click(expand);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(within(media).getByRole('button', { name: 'Ampliar' })).toHaveFocus();
    // Tecnologías → Technology Universe; enlace externo autorizado y seguro.
    expect(within(dialog).getByRole('link', { name: 'React: Ver en Technology Universe' })).toHaveAttribute(
      'href',
      '/skills?tecnologia=react#universo',
    );
    const repo = within(dialog).getByRole('link', { name: /Código fuente/ });
    expect(repo).toHaveAttribute('rel', 'noopener noreferrer');
    expect(repo).toHaveAttribute('target', '_blank');
    // Proyecto siguiente sin cerrar.
    await user.click(within(dialog).getByRole('button', { name: /Proyecto siguiente/ }));
    expect(await screen.findByRole('dialog', { name: 'RONP Agent Center' })).toBeInTheDocument();
    expect(screen.getAllByText(/Atlas de agentes · datos de ejemplo/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Prototipo visual/).length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: /Código fuente/ })).toBeNull();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull();
    });
    expect(router.state.location.search).toBe('');
    expect(page()).not.toHaveAttribute('inert');
    await waitFor(() => {
      expect(opener).toHaveFocus();
    });
  }, 30_000);

  it('la vista previa se abre desde la URL y Tab queda dentro del diálogo', async () => {
    const user = userEvent.setup();
    await renderProjects('/proyectos?proyecto=ronp-gym');
    const dialog = await screen.findByRole('dialog', { name: 'RONP Gym' });
    for (let i = 0; i < 40; i += 1) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  }, 30_000);

  it('vista Ecosystem: diferida, sin relaciones inventadas, nodos seleccionables y versión en texto', async () => {
    const user = userEvent.setup();
    const { router } = await renderProjects();
    await user.click(within(gallery()).getByRole('button', { name: 'Ecosystem' }));
    const stage = await screen.findByRole('group', { name: 'Ecosistema de proyectos' });
    expect(router.state.location.search).toBe('?vista=ecosystem');
    expect(
      screen.getByText(/No hay relaciones directas confirmadas entre estos productos/),
    ).toBeInTheDocument();
    await user.click(within(stage).getByRole('button', { name: /RONP Gym/ }));
    const panel = screen.getByRole('heading', { level: 3, name: 'RONP Gym' }).parentElement!;
    expect(within(panel).getAllByText(/Java, /).length).toBeGreaterThan(0);
    await user.click(within(stage).getByRole('button', { name: /^Java,/ }));
    expect(screen.getByRole('link', { name: /Ver en Technology Universe/ })).toHaveAttribute(
      'href',
      '/skills?tecnologia=java#universo',
    );
    // Solo se dibujan las que caben (3 filas); el resto se anuncia y está en la versión en texto.
    expect(screen.getByText(/tecnologías compartidas más: están en la versión en texto/)).toBeInTheDocument();
    await user.click(screen.getByText('Ver el ecosistema como lista'));
    expect(
      screen.getByText(/RONP Dev Studio \(Implementada\), RONP Agent Center \(Implementada\)/),
    ).toBeInTheDocument();
    // Los filtros también aplican: con un solo proyecto no hay relaciones que mostrar.
    await user.click(within(gallery()).getByRole('button', { name: /^SaaS/ }));
    expect(screen.getByText(/Se necesitan al menos dos proyectos/)).toBeInTheDocument();
  }, 30_000);

  it('caso de estudio parcial (sin contenido autorizado): ficha validada, sin indexar, con ruta de regreso', async () => {
    await renderProjects('/proyectos/ronp-agent-center');
    expect(screen.getByRole('heading', { level: 1, name: 'RONP Agent Center' })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Caso de estudio en preparación' }),
    ).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    const crumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' });
    expect(within(crumbs).getByRole('link', { name: 'Proyectos' })).toHaveAttribute('href', '/proyectos');
    expect(within(crumbs).getByText('RONP Agent Center')).toHaveAttribute('aria-current', 'page');
    // Sin caso de estudio no hay arquitectura ni decisiones inventadas.
    expect(document.getElementById('arquitectura')).toBeNull();
    expect(document.getElementById('decisiones')).toBeNull();
  });

  it('en inglés: textos, estados y categorías traducidos; nombres comerciales intactos', async () => {
    await renderProjects('/en/proyectos');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Ideas turned into solutions.' }),
    ).toBeInTheDocument();
    const region = screen.getByRole('region', { name: 'Project gallery' });
    expect(within(region).getAllByText('In development').length).toBeGreaterThan(0);
    expect(within(region).getByRole('button', { name: /^Artificial intelligence/ })).toBeInTheDocument();
    expect(within(region).getByRole('button', { name: 'RONP Agent Center' })).toBeInTheDocument();
  });

  it(
    'axe-core sin infracciones en galería, vista previa y ecosistema (contraste: navegador real)',
    { timeout: 40_000 },
    async () => {
      const user = userEvent.setup();
      await renderProjects();
      const rules = {
        'color-contrast': { enabled: false },
        'label-content-name-mismatch': { enabled: true },
      };
      let result = await axe.run(document.body, { rules });
      expect(result.violations.map((v) => v.id)).toEqual([]);
      await user.click(within(cards()[0]!).getByRole('button', { name: 'RONP Dev Studio' }));
      await screen.findByRole('dialog');
      result = await axe.run(document.body, { rules });
      expect(result.violations.map((v) => v.id)).toEqual([]);
      await user.keyboard('{Escape}');
      await user.click(within(gallery()).getByRole('button', { name: 'Ecosystem' }));
      await screen.findByRole('group', { name: 'Ecosistema de proyectos' });
      result = await axe.run(document.body, { rules });
      expect(result.violations.map((v) => v.id)).toEqual([]);
    },
  );
});

/* ── Integración con Skills y proveedor ──────────────────────────────────────────────────── */

describe('Proyectos · integración', () => {
  it('desde Skills: el detalle de una tecnología lleva a la galería filtrada y al caso de estudio', async () => {
    renderApp('/skills?tecnologia=react');
    await screen.findByRole('heading', { name: 'React' });
    await waitFor(() => {
      expect(within(document.body).getByRole('link', { name: 'Ver proyectos con React' })).toHaveAttribute(
        'href',
        '/proyectos?tecnologia=react#galeria',
      );
    });
    expect(screen.getAllByRole('link', { name: 'RONP Dev Studio' })[0]).toHaveAttribute(
      'href',
      '/proyectos/ronp-dev-studio',
    );
  });

  it('la galería abierta con ?tecnologia= muestra solo los proyectos que la usan', async () => {
    await renderProjects('/proyectos?tecnologia=claude-code');
    expect(cardNames()).toEqual(['RONP Dev Studio', 'RONP Agent Center']);
  });

  function Probe({ provider }: { readonly provider: ProjectContentProvider }) {
    const state = useProjectCatalog(provider, undefined, PREVIEW);
    return (
      <p>
        {state.status}
        {state.status === 'error' && (
          <button type="button" onClick={state.retry}>
            reintentar
          </button>
        )}
      </p>
    );
  }
  const withI18n = (provider: ProjectContentProvider) =>
    render(
      <I18nContext value={{ locale: 'es', t: messages.es }}>
        <Probe provider={provider} />
      </I18nContext>,
    );

  it('un error de la API se muestra como error (sin caer en datos locales) y permite reintentar', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('caída'))
      .mockResolvedValueOnce(LOCAL_PROJECT_CATALOG);
    withI18n({ kind: 'api', load });
    expect(screen.getByText('loading')).toBeInTheDocument();
    await screen.findByText('error');
    await userEvent.click(screen.getByRole('button', { name: 'reintentar' }));
    await screen.findByText('ready');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('catálogos grandes: la galería pinta por tandas y el foco pasa a la primera tarjeta nueva', async () => {
    const big = resolveProjectCatalog(syntheticProjects(30), techEs(), 'es', PREVIEW);
    const user = userEvent.setup();
    render(
      <I18nContext value={{ locale: 'es', t: messages.es }}>
        <MemoryRouter>
          <ProjectGallery
            projects={big.projects}
            categoryName={(id) => id}
            query=""
            onPreview={() => undefined}
            onClear={() => undefined}
          />
        </MemoryRouter>
      </I18nContext>,
    );
    expect(screen.getAllByRole('article')).toHaveLength(GALLERY_PAGE_SIZE);
    await user.click(screen.getByRole('button', { name: 'Mostrar 6 proyectos más' }));
    expect(screen.getAllByRole('article')).toHaveLength(30);
    expect(screen.queryByRole('button', { name: /Mostrar/ })).toBeNull();
    await waitFor(() => {
      expect(document.activeElement).toBe(
        within(screen.getAllByRole('article')[GALLERY_PAGE_SIZE]!).getByRole('button', {
          name: big.projects[GALLERY_PAGE_SIZE]?.name ?? '',
        }),
      );
    });
  });

  it('sin proyectos publicables, estado vacío', async () => {
    withI18n({ kind: 'local', source: { ...LOCAL_PROJECT_CATALOG, projects: [] } });
    await screen.findByText('empty');
  });

  it('un proyecto en borrador o archivado no aparece', () => {
    expect(catalogEs(withProject({ publicationStatus: 'draft' })).projects.map((p) => p.id)).not.toContain(
      'ronp-dev-studio',
    );
    expect(
      catalogEs(withProject({ publicationStatus: 'archived' }, 1)).projects.map((p) => p.id),
    ).not.toContain('ronp-agent-center');
  });
});
