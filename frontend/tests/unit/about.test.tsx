import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { contentPolicyFrom, type ContentPolicy } from '../../src/app/config/contentPolicy';
import { ABOUT_CONTENT } from '../../src/features/about/data/aboutContent';
import { PersonalPortrait } from '../../src/features/about/components/PersonalPortrait/PersonalPortrait';
import {
  createLocalAboutProvider,
  isPublishable,
  publishAboutContent,
} from '../../src/features/about/services/aboutContentProvider';
import type { AboutContent } from '../../src/features/about/types/about.types';
import { HOME_CONTENT } from '../../src/features/home/data/homeContent';
import { messages } from '../../src/i18n/config';
import { I18nContext } from '../../src/i18n/i18n-context';
import { renderApp } from '../renderApp';

async function renderAbout(path = '/sobre-mi') {
  // jsdom no carga index.html: se crea la meta descripción que useDocumentMeta actualiza.
  if (!document.querySelector('meta[name="description"]')) {
    const meta = document.createElement('meta');
    meta.name = 'description';
    document.head.append(meta);
  }
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Ingeniería, tecnología e innovación.' });
  return view;
}

const main = () => screen.getByRole('main');
const header = () => screen.getByRole('banner');
const section = (name: string | RegExp) => screen.getByRole('region', { name });

describe('Sobre mí · página', () => {
  it('presenta el perfil con un único h1, la etiqueta en el idioma activo y metadatos propios', async () => {
    await renderAbout();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(within(main()).getByText('El ingeniero detrás del código')).toBeVisible();
    expect(within(main()).getByText(/^Soy/)).toHaveTextContent(
      'Soy Ronald Peña, ingeniero electrónico y desarrollador de software.',
    );
    expect(within(main()).getByText(/Mi enfoque combina los fundamentos/)).toBeVisible();
    expect(document.title).toBe('Sobre mí | Ronald Peña — RONP Dev Studio');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toMatch(
      /^Conoce el perfil de Ronald Peña/,
    );
  });

  it('muestra las diez secciones en el orden definido', async () => {
    await renderAbout();
    const h2 = within(main())
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);
    expect(h2).toEqual([
      'Ingeniería aplicada al software',
      'Mapa de evolución tecnológica',
      'Disciplinas que se conectan',
      'Áreas de especialización',
      'Cómo entiendo la ingeniería',
      'Del problema a la evolución',
      'RONP Dev Studio',
      'Objetivos profesionales',
      '¿Construimos algo extraordinario?',
    ]);
  });

  it('el perfil comparte la identidad de la portada (una sola fuente)', async () => {
    await renderAbout();
    const profile = section('Ingeniería aplicada al software');
    expect(within(profile).getByText('Ingeniero Electrónico')).toBeVisible();
    expect(within(profile).getByText('Backend & Full-Stack Developer')).toBeVisible();
    expect(HOME_CONTENT.es.hero.profile).toMatchObject(ABOUT_CONTENT.es.profile.identity);
    for (const paragraph of ABOUT_CONTENT.es.profile.paragraphs) {
      expect(within(profile).getByText(paragraph)).toBeVisible();
    }
  });

  it('no inventa datos: sin años, universidades, empleadores, clientes, certificaciones ni «experto»', async () => {
    await renderAbout();
    const text = main().textContent;
    expect(text).not.toMatch(
      /\d+\+?\s*años|universidad|egresad|certificad[oa]|clientes satisfechos|experto|especialista certificado|%|premio/i,
    );
  });

  it('el mapa de evolución tiene siete etapas sin fechas y aclara que no es una cronología', async () => {
    await renderAbout();
    const journey = section('Mapa de evolución tecnológica');
    const stages = within(journey).getAllByRole('listitem');
    expect(stages).toHaveLength(7);
    expect(stages[0]).toHaveTextContent('Ingeniería electrónica');
    expect(stages[6]).toHaveTextContent('Innovación y productos propios');
    expect(journey.textContent).not.toMatch(/\b(19|20)\d{2}\b/);
    expect(journey).toHaveTextContent(/No es una cronología laboral/);
  });

  it('las seis áreas indican su naturaleza con texto (no solo color)', async () => {
    await renderAbout();
    const areas = section('Áreas de especialización');
    const blocks = within(areas)
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent);
    expect(blocks).toEqual([
      'Desarrollo backend',
      'Desarrollo frontend',
      'Desarrollo móvil',
      'Arquitectura de software',
      'Infraestructura y DevOps',
      'Inteligencia artificial',
    ]);
    expect(within(areas).getAllByText(/Naturaleza:/)).toHaveLength(6);
    expect(within(areas).getAllByText('Aplicada en proyectos propios')).toHaveLength(5);
    expect(within(areas).getByText('Aprendizaje continuo')).toBeVisible();
  });

  it('presenta los seis principios y aclara que no son certificaciones', async () => {
    await renderAbout();
    const philosophy = section('Cómo entiendo la ingeniería');
    expect(within(philosophy).getAllByRole('listitem')).toHaveLength(6);
    expect(within(philosophy).getByText('Seguridad desde el diseño')).toBeVisible();
    expect(philosophy).toHaveTextContent(/No son certificaciones/);
  });

  it('la visión presenta la marca como identidad personal, con eslogan, firma y accesos', async () => {
    await renderAbout();
    const vision = section('RONP Dev Studio');
    expect(within(vision).getByText('por Ronald Peña')).toBeVisible();
    expect(within(vision).getByText('Diseñando ideas. Construyendo soluciones.')).toBeVisible();
    expect(within(vision).getByText(/identidad profesional y tecnológica personal/)).toBeVisible();
    expect(vision.textContent).not.toMatch(/empresa|nuestro equipo|nuestros clientes/i);
    expect(within(vision).getByRole('link', { name: 'Ver proyectos' })).toHaveAttribute('href', '/proyectos');
    expect(within(vision).getByRole('link', { name: 'Explorar el Tech Lab' })).toHaveAttribute(
      'href',
      '/tech-lab',
    );
  });

  it('los objetivos se marcan como «Objetivo», separados de logros', async () => {
    await renderAbout();
    const goals = section('Objetivos profesionales');
    expect(within(goals).getAllByRole('listitem')).toHaveLength(8);
    expect(within(goals).getAllByText('Objetivo')).toHaveLength(8);
    expect(goals).toHaveTextContent(/no logros alcanzados/);
  });
});

describe('Sobre mí · Professional DNA', () => {
  it('ocho disciplinas alrededor de RONP; seleccionar una resalta sus conexiones y la describe', async () => {
    await renderAbout();
    const dna = section('Disciplinas que se conectan');
    const group = within(dna).getByRole('group', { name: 'Disciplinas del ADN profesional' });
    const nodes = within(group).getAllByRole('button');
    expect(nodes).toHaveLength(8);
    expect(nodes[0]).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(within(group).getByRole('button', { name: 'Seguridad' }));
    expect(within(group).getByRole('button', { name: 'Seguridad' })).toHaveAttribute('aria-pressed', 'true');
    expect(nodes[0]).toHaveAttribute('aria-pressed', 'false');
    const panel = document.getElementById(
      within(group).getByRole('button', { name: 'Seguridad' }).getAttribute('aria-controls') ?? '',
    )!;
    expect(panel).toHaveAttribute('aria-live', 'polite');
    expect(within(panel).getByRole('heading', { level: 3 })).toHaveTextContent('Seguridad');
    expect(within(panel).getByText('Infraestructura')).toBeVisible();
    // Conexiones activas: las cuatro relaciones de Seguridad + su radio.
    expect(dna.querySelectorAll('line[data-active]')).toHaveLength(5);
    expect(within(group).getByRole('button', { name: 'Backend' })).toHaveAttribute('data-state', 'related');
    expect(within(group).getByRole('button', { name: 'Frontend' })).not.toHaveAttribute('data-state');
  });

  it('se recorre con flechas, Inicio y Fin', async () => {
    await renderAbout();
    const group = screen.getByRole('group', { name: 'Disciplinas del ADN profesional' });
    const first = within(group).getByRole('button', { name: 'Electrónica' });
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(within(group).getByRole('button', { name: 'Backend' })).toHaveFocus();
    expect(within(group).getByRole('button', { name: 'Backend' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{End}');
    expect(within(group).getByRole('button', { name: 'IA' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(first).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(within(group).getByRole('button', { name: 'IA' })).toHaveFocus();
  });

  it('tiene una versión en texto equivalente con todas las disciplinas y relaciones', async () => {
    await renderAbout();
    const dna = section('Disciplinas que se conectan');
    const summary = within(dna).getByText('Ver el diagrama como texto');
    await userEvent.click(summary);
    const details = summary.closest('details')!;
    expect(details.open).toBe(true);
    const terms = details.querySelectorAll('dt');
    expect(terms).toHaveLength(8);
    expect(details).toHaveTextContent(/Seguridad.*Se conecta con: .*Infraestructura/);
  });
});

describe('Sobre mí · metodología', () => {
  it('siete fases como pestañas; la selección muestra su detalle y la última vuelve a Entender', async () => {
    await renderAbout();
    const tablist = screen.getByRole('tablist', { name: 'Fases de la metodología' });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent.replace(/^\d+/, ''))).toEqual([
      'Entender',
      'Diseñar',
      'Arquitectar',
      'Implementar',
      'Validar',
      'Desplegar',
      'Evolucionar',
    ]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveTextContent('Fase 1 de 7');
    expect(panel).toHaveTextContent('Identificar necesidades.');

    await userEvent.click(tabs[4]!);
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Auditoría técnica.');
    expect(screen.getByRole('tabpanel')).toHaveAccessibleName(/Validar/);

    tabs[4]!.focus();
    await userEvent.keyboard('{End}');
    expect(tabs[6]).toHaveFocus();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Nuevas funcionalidades.');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Entender');
    await userEvent.keyboard('{ArrowRight}');
    expect(tabs[0]).toHaveFocus();
    expect(tabs.filter((tab) => tab.tabIndex === 0)).toHaveLength(1);
    expect(screen.getByText(/vuelve a Entender/)).toBeVisible();
  });
});

describe('Sobre mí · navegación, idioma y tema', () => {
  it('se llega desde la navegación principal sin recargar y queda marcada como activa', async () => {
    const { router } = renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const nav = within(header()).getAllByRole('navigation', { name: 'Navegación principal' })[0]!;
    await userEvent.click(within(nav).getByRole('link', { name: 'Sobre mí' }));
    await screen.findByRole('heading', { level: 1, name: 'Ingeniería, tecnología e innovación.' });
    expect(router.state.location.pathname).toBe('/sobre-mi');
    expect(within(nav).getByRole('link', { name: 'Sobre mí' })).toHaveAttribute('aria-current', 'page');
  });

  it('los llamados llevan a proyectos y contacto; los accesos a Skills, Experiencia y Tech Lab existen', async () => {
    const { router } = await renderAbout();
    const actions = screen.getByRole('group', { name: 'Acciones de Sobre mí' });
    expect(within(actions).getByRole('link', { name: 'Hablemos' })).toHaveAttribute('href', '/contacto');
    const explore = screen.getByRole('navigation', { name: 'Sigue explorando' });
    expect(
      within(explore)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/skills', '/experiencia', '/tech-lab']);
    await userEvent.click(within(actions).getByRole('link', { name: 'Ver proyectos' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/proyectos');
    });
  });

  it('la invitación final lleva a contacto', async () => {
    const { router } = await renderAbout();
    const cta = section('¿Construimos algo extraordinario?');
    await userEvent.click(within(cta).getByRole('link', { name: 'Hablemos de tu proyecto' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/contacto');
    });
  });

  it('en inglés traduce todo el contenido y conserva la página', async () => {
    const { router } = await renderAbout();
    const switcher = within(header()).getByRole('group', { name: 'Idioma' });
    await userEvent.click(within(switcher).getByRole('link', { name: 'English' }));
    await screen.findByRole('heading', { level: 1, name: 'Engineering, technology and innovation.' });
    expect(router.state.location.pathname).toBe('/en/sobre-mi');
    expect(within(main()).getByText('The engineer behind the code')).toBeVisible();
    expect(screen.getByRole('tablist', { name: 'Methodology phases' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Professional DNA disciplines' })).toBeInTheDocument();
    expect(within(main()).getAllByText('Applied in own projects')).toHaveLength(5);
    expect(within(main()).getByText('Engineering ideas. Building solutions.')).toBeVisible();
    expect(document.title).toBe('About | Ronald Peña — RONP Dev Studio');
    expect(main().textContent).not.toMatch(/Ingeniería aplicada|Objetivos profesionales/);
  });

  it('el cambio de tema mantiene la página', async () => {
    await renderAbout();
    const group = within(header()).getByRole('group', { name: 'Tema' });
    await userEvent.click(within(group).getByRole('button', { name: 'Claro' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Ingeniería, tecnología e innovación.',
    );
  });

  it('axe-core sin infracciones (contraste se mide en navegador real)', { timeout: 30_000 }, async () => {
    await renderAbout();
    const result = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('Sobre mí · fotografía', () => {
  const withI18n = (ui: ReactNode) =>
    render(<I18nContext value={{ locale: 'es', t: messages.es }}>{ui}</I18nContext>);

  it('sin foto autorizada usa la composición de identidad con texto alternativo (sin rostro)', () => {
    withI18n(<PersonalPortrait portrait={null} />);
    const art = screen.getByRole('img', { name: /monograma RP/ });
    expect(art).toHaveAttribute('data-kind', 'identity');
    expect(art.querySelector('img')).toBeNull();
  });

  it('con foto autorizada la muestra con dimensiones, recorte y texto alternativo', () => {
    withI18n(
      <PersonalPortrait
        portrait={{
          src: '/img/retrato-640.webp',
          srcSet: '/img/retrato-640.webp 640w, /img/retrato-960.webp 960w',
          width: 640,
          height: 768,
          alt: 'Retrato profesional',
          focus: '50% 30%',
        }}
      />,
    );
    const img = screen.getByRole('img', { name: 'Retrato profesional' });
    expect(img).toHaveAttribute('width', '640');
    expect(img).toHaveAttribute('height', '768');
    expect(img).toHaveAttribute('srcset', expect.stringContaining('960w'));
    expect(img.style.objectPosition).toBe('50% 30%');
  });
});

describe('Sobre mí · política de contenido', () => {
  const dev: ContentPolicy = { includePending: true, includeDevOnly: true };
  const preview: ContentPolicy = { includePending: true, includeDevOnly: false };
  const release: ContentPolicy = { includePending: false, includeDevOnly: false };

  const withStatus = (content: AboutContent): AboutContent => ({
    ...content,
    journey: [
      { ...content.journey[0]!, verification: 'verified' },
      { ...content.journey[1]!, verification: 'devOnly' },
      { ...content.journey[2]!, verification: 'unpublishable' },
      { ...content.journey[3]!, visible: false },
      ...content.journey.slice(4),
    ],
    dna: {
      ...content.dna,
      nodes: content.dna.nodes.map((node) =>
        node.id === 'security' ? { ...node, verification: 'unpublishable' } : node,
      ),
    },
  });

  it('la política se deriva del entorno: la publicación pública oculta lo pendiente', () => {
    expect(contentPolicyFrom({ DEV: true })).toEqual(dev);
    expect(contentPolicyFrom({ DEV: false })).toEqual(preview);
    expect(contentPolicyFrom({ DEV: false, VITE_PUBLIC_RELEASE: 'true' })).toEqual(release);
  });

  it('«no publicable» y ocultos nunca salen; demostración solo en desarrollo', () => {
    const content = withStatus(ABOUT_CONTENT.es);
    const titles = (policy: ContentPolicy) =>
      publishAboutContent(content, policy).journey.map((item) => item.id);
    expect(titles(dev)).toEqual(['electronics', 'logic', 'infrastructure', 'ai', 'innovation']);
    expect(titles(preview)).toEqual(['electronics', 'infrastructure', 'ai', 'innovation']);
    expect(titles(release)).toEqual(['electronics']);
    expect(isPublishable({ ...content.hero, verification: 'unpublishable' }, dev)).toBe(false);
  });

  it('las conexiones del DNA solo unen nodos publicados', () => {
    const published = publishAboutContent(withStatus(ABOUT_CONTENT.es), dev);
    expect(published.dna.nodes.map((node) => node.id)).not.toContain('security');
    expect(published.dna.connections.some((c) => c.from === 'security' || c.to === 'security')).toBe(false);
  });

  it('en publicación pública, con todo pendiente, no se afirma nada como hecho confirmado', () => {
    const published = createLocalAboutProvider(ABOUT_CONTENT, release).getAboutContent('es');
    expect(published.hero).toBeNull();
    expect(published.profile).toBeNull();
    expect(published.areas).toEqual([]);
    expect(published.objectives).toEqual([]);
    expect(published.dna.connections).toEqual([]);
  });

  it('ambos idiomas tienen la misma estructura (ids y orden)', () => {
    const ids = (content: AboutContent) => ({
      journey: content.journey.map((i) => i.id),
      nodes: content.dna.nodes.map((i) => i.id),
      areas: content.areas.map((i) => `${i.id}:${i.nature}`),
      principles: content.principles.map((i) => i.id),
      methodology: content.methodology.map((i) => i.id),
      objectives: content.objectives.map((i) => i.id),
    });
    expect(ids(ABOUT_CONTENT.en)).toEqual(ids(ABOUT_CONTENT.es));
  });
});
