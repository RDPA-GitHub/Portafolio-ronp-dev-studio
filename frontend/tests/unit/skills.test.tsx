import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { describe, expect, it, vi } from 'vitest';
import type { ContentPolicy } from '../../src/app/config/contentPolicy';
import { HOME_CONTENT } from '../../src/features/home/data/homeContent';
import { FEATURED_TECHNOLOGY_IDS } from '../../src/features/skills/data/featuredTechnologies';
import { readSession, readViewPreference } from '../../src/features/skills/lib/explorerState';
import {
  applyFilter,
  buildSearchIndex,
  EMPTY_FILTER,
  normalize,
} from '../../src/features/skills/lib/filtering';
import { buildGraph } from '../../src/features/skills/lib/graph';
import {
  boundsOf,
  clampScale,
  computeLayout,
  DESKTOP_LAYOUT,
  fitViewport,
  ZOOM_LIMITS,
} from '../../src/features/skills/lib/layout';
import { useTechnologyCatalog } from '../../src/features/technology/hooks/useTechnologyCatalog';
import { resolveCatalog, validateCatalog } from '../../src/features/technology/services/technologyCatalog';
import {
  LOCAL_TECHNOLOGY_CATALOG,
  type TechnologyContentProvider,
} from '../../src/features/technology/services/technologyContentProvider';
import type { TechnologyCatalogSource } from '../../src/features/technology/types/technology.types';
import { messages } from '../../src/i18n/config';
import { I18nContext } from '../../src/i18n/i18n-context';
import { renderApp } from '../renderApp';

const PREVIEW: ContentPolicy = { includePending: true, includeDevOnly: true };
const PUBLIC: ContentPolicy = { includePending: false, includeDevOnly: false };
const catalogEs = () => resolveCatalog(LOCAL_TECHNOLOGY_CATALOG, 'es', PREVIEW);

/** Copia del catálogo con todo aprobado: para comprobar qué vería una publicación pública. */
const approved = (source: TechnologyCatalogSource): TechnologyCatalogSource => ({
  categories: source.categories.map((x) => ({ ...x, verification: 'verified' })),
  technologies: source.technologies.map((x) => ({ ...x, verification: 'verified' })),
  relationships: source.relationships.map((x) => ({ ...x, verification: 'verified' })),
  projects: source.projects.map((x) => ({ ...x, verification: 'verified' })),
  associations: source.associations.map((x) => ({ ...x, verification: 'verified' })),
});

async function renderSkills(path = '/skills') {
  if (!document.querySelector('meta[name="description"]')) {
    const meta = document.createElement('meta');
    meta.name = 'description';
    document.head.append(meta);
  }
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  return view;
}

const main = () => screen.getByRole('main');
const map = () => screen.getByRole('group', { name: 'Mapa interactivo del ecosistema tecnológico' });
const node = (name: string | RegExp) => within(map()).getByRole('button', { name });
/**
 * Espera el mapa con sus nodos: el grupo aparece antes que los nodos (se ubican tras medir el
 * escenario), y en un equipo lento (CI) consultar un nodo enseguida fallaba de forma intermitente.
 */
async function mapReady() {
  const group = await screen.findByRole('group', { name: 'Mapa interactivo del ecosistema tecnológico' });
  await within(group).findByRole('button', { name: /^Backend:/ }, { timeout: 5000 });
}
const panel = () => screen.getByRole('complementary');

/* ── Modelo de datos ────────────────────────────────────────────────────────────────────── */

describe('Skills · catálogo tecnológico', () => {
  it('es íntegro: ids únicos, referencias válidas, sin duplicados ni huérfanos, enlaces seguros', () => {
    expect(validateCatalog(LOCAL_TECHNOLOGY_CATALOG)).toEqual([]);
  });

  it('la validación detecta duplicados, referencias rotas, autorrelaciones y enlaces inseguros', () => {
    const [first] = LOCAL_TECHNOLOGY_CATALOG.technologies;
    const [rel] = LOCAL_TECHNOLOGY_CATALOG.relationships;
    if (!first || !rel) throw new Error('catálogo vacío');
    const broken: TechnologyCatalogSource = {
      ...LOCAL_TECHNOLOGY_CATALOG,
      technologies: [
        ...LOCAL_TECHNOLOGY_CATALOG.technologies,
        { ...first, documentationUrl: 'javascript:alert(1)' },
      ],
      relationships: [
        ...LOCAL_TECHNOLOGY_CATALOG.relationships,
        rel,
        { ...rel, id: 'x', sourceTechnologyId: 'no-existe' },
        { ...rel, id: 'y', targetTechnologyId: rel.sourceTechnologyId },
      ],
      associations: [
        ...LOCAL_TECHNOLOGY_CATALOG.associations,
        {
          technologyId: 'java',
          projectId: 'otro',
          implementationStatus: 'implemented',
          verification: 'pending',
          visible: true,
        },
      ],
    };
    const kinds = new Set(validateCatalog(broken).map((i) => i.kind));
    for (const kind of [
      'duplicateId',
      'unsafeDocumentationUrl',
      'unknownTechnology',
      'selfRelationship',
      'duplicateRelationship',
      'unknownProject',
    ])
      expect(kinds).toContain(kind);
  });

  it('comparte ids con la portada: el stack de P004 y las tecnologías principales existen en el catálogo', () => {
    const ids = new Set(LOCAL_TECHNOLOGY_CATALOG.technologies.map((x) => x.id));
    for (const id of FEATURED_TECHNOLOGY_IDS) expect(ids).toContain(id);
    const brandIcons = new Set(
      LOCAL_TECHNOLOGY_CATALOG.technologies.flatMap((x) => (x.icon.kind === 'brand' ? [x.icon.id] : [])),
    );
    for (const tech of HOME_CONTENT.es.technologies) expect(brandIcons).toContain(tech.id);
  });

  it('sin porcentajes ni «experto», sin proyectos excluidos ni direcciones internas', () => {
    const text = JSON.stringify([LOCAL_TECHNOLOGY_CATALOG, messages.es.skills, messages.en.skills]);
    expect(text).not.toMatch(/\d+\s?%/);
    expect(text).not.toMatch(/expert/i);
    // UNBROKEN se publica desde P007 con autorización; siguen fuera Smart Key y Ecosystem.
    expect(text).not.toMatch(/smart key|ronp ecosystem/i);
    expect(text).not.toMatch(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    expect(text).not.toMatch(/\.ts\.net|tailnet|\bfolio\b|raspberrypi\.local/i);
  });

  it('publicación pública: nada pendiente se publica; aprobado, «pendiente de validación» nunca es capacidad', () => {
    expect(resolveCatalog(LOCAL_TECHNOLOGY_CATALOG, 'es', PUBLIC).technologies).toEqual([]);
    const published = resolveCatalog(approved(LOCAL_TECHNOLOGY_CATALOG), 'es', PUBLIC);
    expect(published.technologies.length).toBeGreaterThan(30);
    expect(published.technologies.flatMap((x) => x.knowledge)).not.toContain('pendingValidation');
    expect(published.technologies.map((x) => x.id)).not.toContain('php');
    // PostgreSQL conserva solo su contexto confirmable (planificada).
    expect(published.technologies.find((x) => x.id === 'postgresql')?.knowledge).toEqual(['planned']);
    const ids = new Set(published.technologies.map((x) => x.id));
    for (const r of published.relationships) {
      expect(ids).toContain(r.source);
      expect(ids).toContain(r.target);
    }
  });

  it('traduce descripciones y conceptos, sin traducir nombres oficiales', () => {
    const en = resolveCatalog(LOCAL_TECHNOLOGY_CATALOG, 'en', PREVIEW);
    expect(en.technologies.find((x) => x.id === 'spring-boot')?.name).toBe('Spring Boot');
    expect(en.technologies.find((x) => x.id === 'hexagonal')?.name).toBe('Hexagonal architecture');
    expect(en.categories.find((x) => x.id === 'devops')?.name).toBe('DevOps & Infrastructure');
  });
});

describe('Skills · búsqueda y filtros (lógica)', () => {
  const catalog = catalogEs();
  const index = buildSearchIndex(catalog);
  const ids = (filter: Partial<typeof EMPTY_FILTER>) =>
    applyFilter(catalog, { ...EMPTY_FILTER, ...filter }, index).map((x) => x.id);

  it('normaliza acentos y mayúsculas; busca por nombre, alias, proyecto y tecnología relacionada', () => {
    expect(normalize('  AutenticaCIÓN ')).toBe('autenticacion');
    expect(ids({ query: 'autenticacion' })).toContain('authentication');
    expect(ids({ query: 'postgres' })).toContain('postgresql');
    expect(ids({ query: 'agent center' })).toContain('multi-agent');
    expect(ids({ query: 'spring boot' })).toContain('java');
    expect(ids({ query: 'zzzz' })).toEqual([]);
  });

  it('O dentro de una faceta, Y entre facetas; el tipo de conexión no oculta tecnologías', () => {
    const learning = ids({ statuses: ['learning'] });
    const planned = ids({ statuses: ['planned'] });
    expect(ids({ statuses: ['learning', 'planned'] }).sort()).toEqual(
      [...new Set([...learning, ...planned])].sort(),
    );
    expect(ids({ statuses: ['learning'], categories: ['ai'] })).toEqual([]);
    expect(ids({ relationTypes: ['security'] })).toHaveLength(catalog.technologies.length);
  });
});

describe('Skills · universo (modelo y disposición)', () => {
  const catalog = catalogEs();
  const sectors = (expanded: string[]) =>
    buildGraph(catalog, catalog.technologies, new Set(expanded as never[]), []).sectors;

  it('el estado de conocimiento no influye en la posición de los nodos', () => {
    const changed = {
      ...LOCAL_TECHNOLOGY_CATALOG,
      technologies: LOCAL_TECHNOLOGY_CATALOG.technologies.map((x) => ({
        ...x,
        knowledge: ['research'] as const,
      })),
    };
    const other = resolveCatalog(changed, 'es', PREVIEW);
    const a = computeLayout(
      { categories: sectors(['backend']), expanded: new Set(['backend']) },
      DESKTOP_LAYOUT,
    );
    const graphB = buildGraph(other, other.technologies, new Set(['backend']), []);
    const b = computeLayout({ categories: graphB.sectors, expanded: new Set(['backend']) }, DESKTOP_LAYOUT);
    expect([...b]).toEqual([...a]);
  });

  it('las especialidades no se superponen y las tecnologías quedan fuera de su anillo', () => {
    for (const expanded of [
      [],
      ['backend'],
      ['backend', 'frontend', 'ai'],
      catalog.categories.map((c) => c.id),
    ]) {
      const layout = computeLayout(
        { categories: sectors(expanded), expanded: new Set(expanded as never[]) },
        DESKTOP_LAYOUT,
      );
      const cats = [...layout].filter(([k]) => k.startsWith('category:')).map(([, p]) => p);
      for (let i = 0; i < cats.length; i += 1)
        for (let j = i + 1; j < cats.length; j += 1) {
          const [p, q] = [cats[i], cats[j]];
          if (p && q) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(120);
        }
      const ring = Math.max(...cats.map((p) => Math.hypot(p.x, p.y)));
      for (const [k, p] of layout)
        if (k.startsWith('tech:')) expect(Math.hypot(p.x, p.y)).toBeGreaterThan(ring);
    }
  });

  it('con una especialidad contraída, sus conexiones se agregan en ella (sin nodos huérfanos)', () => {
    const graph = buildGraph(catalog, catalog.technologies, new Set(['backend']), []);
    const toDevops = graph.edges.filter(
      (e) => e.kind === 'relationship' && (e.source === 'category:devops' || e.target === 'category:devops'),
    );
    expect(toDevops.length).toBeGreaterThan(0);
    const keys = new Set(graph.nodes.map((n) => n.key));
    for (const e of graph.edges) {
      expect(keys).toContain(e.source);
      expect(keys).toContain(e.target);
    }
    const onlySecurity = buildGraph(catalog, catalog.technologies, new Set(['backend']), ['security']);
    const types = onlySecurity.edges.flatMap((e) => (e.kind === 'relationship' ? [e.type] : []));
    expect(new Set(types)).toEqual(new Set(['security']));
  });

  it('el encuadre contiene todo y el zoom tiene límites', () => {
    const layout = computeLayout(
      { categories: sectors(['backend']), expanded: new Set(['backend']) },
      DESKTOP_LAYOUT,
    );
    const bounds = boundsOf(layout.values());
    const v = fitViewport(bounds, 1000, 700, 72);
    expect(bounds.minX * v.scale + v.x).toBeGreaterThanOrEqual(-500 + 71);
    expect(bounds.maxX * v.scale + v.x).toBeLessThanOrEqual(500 - 71);
    expect(clampScale(99)).toBe(ZOOM_LIMITS.max);
    expect(clampScale(0)).toBe(ZOOM_LIMITS.min);
  });
});

describe('Skills · preferencias guardadas', () => {
  it('valida lo leído: valores manipulados se descartan sin romper la página', () => {
    expect(readViewPreference({ getItem: () => 'grid' })).toBe('grid');
    expect(readViewPreference({ getItem: () => '<script>' })).toBeNull();
    expect(readSession({ getItem: () => '{no json' })).toEqual({});
    const s = readSession({
      getItem: () =>
        JSON.stringify({ filter: { query: 42, statuses: [1] }, selection: { kind: 'x', id: 'y' } }),
    });
    expect(s.filter?.query).toBe('');
    expect(s.filter?.statuses).toEqual([]);
    expect(s.selection).toBeNull();
  });
});

describe('Skills · proveedor de contenido', () => {
  function Probe({ provider }: { readonly provider: TechnologyContentProvider }) {
    const state = useTechnologyCatalog(provider, PREVIEW);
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
  const withI18n = (provider: TechnologyContentProvider) =>
    render(
      <I18nContext value={{ locale: 'es', t: messages.es }}>
        <Probe provider={provider} />
      </I18nContext>,
    );

  it('un error de la API se muestra como error (sin caer en datos locales) y permite reintentar', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('caída'))
      .mockResolvedValueOnce(LOCAL_TECHNOLOGY_CATALOG);
    withI18n({ kind: 'api', load });
    expect(screen.getByText('loading')).toBeInTheDocument();
    await screen.findByText('error');
    await userEvent.click(screen.getByRole('button', { name: 'reintentar' }));
    await screen.findByText('ready');
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('un catálogo vacío produce el estado vacío', async () => {
    withI18n({ kind: 'local', source: { ...LOCAL_TECHNOLOGY_CATALOG, technologies: [] } });
    expect(await screen.findByText('empty')).toBeInTheDocument();
  });
});

/* ── Página e interacción ───────────────────────────────────────────────────────────────── */

describe('Skills · página', () => {
  it('un h1, título y descripción propios, y las secciones en el orden definido', async () => {
    await renderSkills();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Un universo de tecnologías conectadas.',
    );
    expect(within(main()).getByText('Ecosistema tecnológico')).toBeVisible();
    expect(document.title).toBe('Skills & Technology Universe | RONP Dev Studio');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(
      /^Explora el ecosistema tecnológico de Ronald Peña/,
    );
    const h2 = within(main())
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    expect(h2).toEqual([
      'Explorador de tecnologías',
      'El núcleo del stack',
      'Dónde se aplican',
      'La IA como parte del proceso de ingeniería',
      'Del código al servicio',
      'Mira estas tecnologías en acción',
    ]);
  });

  it('el universo muestra el núcleo y las nueve especialidades con su conteo', async () => {
    await renderSkills();
    await mapReady();
    expect(within(map()).getAllByRole('button')).toHaveLength(9);
    expect(node('Backend: Desarrollo backend, 11 tecnologías')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('74 de 74 tecnologías')).toBeInTheDocument();
  });

  it('expandir una especialidad revela sus tecnologías; seleccionar abre el detalle; Escape lo cierra', async () => {
    const user = userEvent.setup();
    await renderSkills();
    await mapReady();
    await user.click(node(/^Backend:/));
    expect(node(/^Backend:/)).toHaveAttribute('aria-expanded', 'true');
    await user.click(node('Spring Boot, Backend'));
    const detail = panel();
    expect(within(detail).getByRole('heading', { name: 'Spring Boot' })).toBeVisible();
    expect(within(detail).getByText('Aplicada en proyectos propios')).toBeVisible();
    expect(within(detail).getByRole('button', { name: /Java\s*Depende de/ })).toBeVisible();
    const docs = within(detail).getByRole('link', { name: /Documentación oficial/ });
    expect(docs).toHaveAttribute('href', 'https://spring.io/projects/spring-boot');
    expect(docs).toHaveAttribute('rel', 'noopener noreferrer');
    // Una tecnología relacionada se abre desde el propio panel.
    await user.click(within(detail).getByRole('button', { name: /Java\s*Depende de/ }));
    expect(within(panel()).getByRole('heading', { name: 'Java' })).toBeVisible();
    within(panel()).getByRole('button', { name: 'Cerrar detalle' }).focus();
    await user.keyboard('{Escape}');
    expect(within(panel()).getByText(/Selecciona una tecnología/)).toBeVisible();
  });

  it('controles del mapa: acercar con botón y con teclado; la rueda sin Ctrl no se captura', async () => {
    const user = userEvent.setup();
    await renderSkills();
    await mapReady();
    const zoom = () => screen.getByText(/^Zoom \d+ %$/).textContent;
    const before = zoom();
    await user.click(screen.getByRole('button', { name: 'Acercar' }));
    await waitFor(() => {
      expect(zoom()).not.toBe(before);
    });
    const afterButton = zoom();
    node(/^Backend:/).focus();
    await user.keyboard('+');
    await waitFor(() => {
      expect(zoom()).not.toBe(afterButton);
    });
    const wheel = new WheelEvent('wheel', { deltaY: 100, cancelable: true, bubbles: true });
    act(() => {
      map().dispatchEvent(wheel);
    });
    expect(wheel.defaultPrevented).toBe(false);
    const ctrlWheel = new WheelEvent('wheel', {
      deltaY: 100,
      ctrlKey: true,
      cancelable: true,
      bubbles: true,
    });
    act(() => {
      map().dispatchEvent(ctrlWheel);
    });
    expect(ctrlWheel.defaultPrevented).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Expandir todo' }));
    expect(node(/^IA:/)).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('button', { name: 'Contraer todo' }));
    expect(node(/^IA:/)).toHaveAttribute('aria-expanded', 'false');
  });

  it(
    'búsqueda en vivo sin acentos, sin llamadas de red, con estado sin resultados y limpieza',
    { timeout: 30_000 },
    async () => {
      const user = userEvent.setup();
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      await renderSkills();
      const calls = fetchSpy.mock.calls.length;
      const search = screen.getByRole('searchbox', { name: 'Buscar tecnologías' });
      await user.type(search, 'autenticaci');
      expect(screen.getByText(/^\d+ de 74 tecnologías$/)).toBeInTheDocument();
      // La búsqueda despliega la especialidad con coincidencias.
      expect(node('Autenticación, Seguridad')).toBeVisible();
      await user.clear(search);
      await user.type(search, 'zz');
      expect(screen.getByRole('heading', { name: 'Sin coincidencias' })).toBeVisible();
      await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
      expect(search).toHaveValue('');
      expect(search).toHaveFocus();
      expect(fetchSpy.mock.calls.length).toBe(calls);
      fetchSpy.mockRestore();
    },
  );

  it('filtros combinables con conteo real, filtros activos visibles y limpieza', async () => {
    const user = userEvent.setup();
    await renderSkills();
    await user.click(screen.getByRole('button', { name: 'Filtros' }));
    const status = screen.getByRole('group', { name: 'Estado' });
    await user.click(within(status).getByRole('checkbox', { name: 'En aprendizaje' }));
    expect(screen.getByText('3 de 74 tecnologías')).toBeInTheDocument();
    await user.click(within(status).getByRole('checkbox', { name: 'Planificada' }));
    const both = Number(/^(\d+)/.exec(screen.getByText(/de 74 tecnologías$/).textContent)?.[1]);
    expect(both).toBeGreaterThan(3);
    await user.click(
      within(screen.getByRole('group', { name: 'Especialidad' })).getByRole('checkbox', { name: 'IA' }),
    );
    expect(screen.getByRole('heading', { name: 'Sin coincidencias' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Quitar filtro IA' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByText('74 de 74 tecnologías')).toBeInTheDocument();
  });

  it('la cuadrícula comparte filtros y selección, recuerda la preferencia y vuelve al universo', async () => {
    const user = userEvent.setup();
    const view = await renderSkills();
    await user.type(screen.getByRole('searchbox'), 'docker');
    await user.click(screen.getByRole('button', { name: 'Cuadrícula' }));
    expect(screen.getByRole('button', { name: 'Cuadrícula' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('rds-skills-view')).toBe('grid');
    await user.click(
      within(screen.getByRole('region', { name: /^DevOps e infraestructura/ })).getByRole('button', {
        name: /^Docker/,
      }),
    );
    expect(within(panel()).getByRole('heading', { name: 'Docker' })).toBeVisible();
    expect(readSession(sessionStorage).filter?.query).toBe('docker');
    await user.click(within(panel()).getByRole('button', { name: 'Ver en el universo' }));
    expect(screen.getByRole('button', { name: 'Universo' })).toHaveAttribute('aria-pressed', 'true');
    expect(await within(map()).findByRole('button', { name: 'Docker, DevOps' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    view.unmount();
    // Al volver (otra visita en la misma sesión) se conserva el estado; la vista guardada se respeta.
    localStorage.setItem('rds-skills-view', 'grid');
    await renderSkills();
    expect(screen.getByRole('searchbox')).toHaveValue('docker');
    expect(screen.getByRole('button', { name: 'Cuadrícula' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('versión en texto del universo con todas las tecnologías y sus conexiones', async () => {
    await renderSkills();
    const details = screen.getByText('Ver el universo como lista').closest('details');
    if (!details) throw new Error('sin versión en texto');
    expect(within(details).getAllByRole('listitem')).toHaveLength(74);
    expect(within(details).getAllByText(/Depende de: Java/).length).toBeGreaterThan(0);
  });

  it('las secciones inferiores abren el detalle y distinguen implementado de planificado', async () => {
    const user = userEvent.setup();
    await renderSkills();
    const projects = screen.getByRole('region', { name: 'Dónde se aplican' });
    const studio = within(projects).getByRole('heading', { name: 'RONP Dev Studio' }).closest('li');
    if (!studio) throw new Error('sin proyecto');
    expect(within(studio).getByText('Implementada')).toBeVisible();
    expect(within(studio).getByText('Planificada')).toBeVisible();
    await user.click(
      within(screen.getByRole('region', { name: 'El núcleo del stack' })).getByRole('button', {
        name: /^React/,
      }),
    );
    expect(within(panel()).getByRole('heading', { name: 'React' })).toBeVisible();
    const infra = screen.getByRole('region', { name: 'Del código al servicio' });
    expect(infra.textContent).not.toMatch(/\b(?:\d{1,3}\.){3}\d{1,3}\b|:\d{4}\b/);
  });

  it('en inglés traduce la página y conserva los nombres oficiales', async () => {
    await renderSkills('/en/skills');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'A universe of connected technologies.',
    );
    expect(within(main()).getByText('Technology ecosystem')).toBeVisible();
    expect(document.documentElement.lang).toBe('en');
    expect(
      await screen.findByRole('group', { name: 'Interactive map of the technology ecosystem' }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('region', { name: 'The core of the stack' })).getByRole('button', {
        name: /^Spring Boot/,
      }),
    ).toBeVisible();
  });

  it(
    'axe-core sin infracciones en universo y cuadrícula (contraste se mide en navegador real)',
    { timeout: 40_000 },
    async () => {
      const user = userEvent.setup();
      await renderSkills();
      await mapReady();
      await user.click(node(/^Backend:/));
      await user.click(node('Spring Boot, Backend'));
      let result = await axe.run(document.body, {
        rules: { 'color-contrast': { enabled: false }, 'label-content-name-mismatch': { enabled: true } },
      });
      expect(result.violations.map((v) => v.id)).toEqual([]);
      await user.click(screen.getByRole('button', { name: 'Cuadrícula' }));
      await user.click(screen.getByRole('button', { name: 'Filtros' }));
      result = await axe.run(document.body, {
        rules: { 'color-contrast': { enabled: false }, 'label-content-name-mismatch': { enabled: true } },
      });
      expect(result.violations.map((v) => v.id)).toEqual([]);
    },
  );
});
