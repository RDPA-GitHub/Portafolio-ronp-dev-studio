import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../renderApp';
import { scrollPast, systemTheme } from '../setup';

const header = () => screen.getByRole('banner');
const footer = () => screen.getByRole('contentinfo');
const mainNav = () => within(header()).getAllByRole('navigation', { name: 'Navegación principal' })[0]!;
const menuDialog = () => document.querySelector('dialog')!;
/**
 * Nombre de la marca sin depender de los espacios: jsdom no aplica CSS y une las piezas en línea
 * («RONPDev Studio…»); en Chromium el nombre real se verifica aparte («RONP Dev Studio by Ronald Peña — Inicio»).
 */
const brandName = (name: string) => name.replace(/\s+/g, '') === 'RONPDevStudiobyRonaldPeña—Inicio';

describe('layout público: encabezado y navegación', () => {
  it('muestra la marca como enlace al inicio y las 9 secciones con la activa marcada', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    const brand = within(header()).getByRole('link', { name: brandName });
    expect(brand).toHaveAttribute('href', '/');

    const links = within(mainNav()).getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual([
      'Inicio',
      'Sobre mí',
      'Skills',
      'Proyectos',
      'Aplicaciones',
      'Servicios',
      'Experiencia',
      'Tech Lab',
      'Contacto',
    ]);
    expect(within(mainNav()).getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page');
    expect(links.filter((l) => l.hasAttribute('aria-current'))).toHaveLength(1);
  });

  it('navega sin recargar: cambia la página, la sección activa, el título y lleva el foco al contenido', async () => {
    const { router } = renderApp('/');
    await userEvent.click(within(mainNav()).getByRole('link', { name: 'Experiencia' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Experiencia' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/experiencia');
    expect(within(mainNav()).getByRole('link', { name: 'Experiencia' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(mainNav()).getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current');
    await waitFor(() => {
      expect(document.title).toBe('Experiencia · RONP Dev Studio');
    });
    expect(screen.getByRole('main')).toHaveFocus();
    expect(screen.getByText('Sección en construcción')).toBeInTheDocument();
  });

  it('marca «Proyectos» también en la ficha de un proyecto y rechaza slugs inválidos', async () => {
    renderApp('/proyectos/ronp-gym');
    // P008: un proyecto sin caso de estudio autorizado muestra su ficha validada en estado parcial.
    expect(await screen.findByRole('heading', { level: 1, name: 'RONP Gym' })).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { name: 'Caso de estudio en preparación' }),
    ).toBeInTheDocument();
    expect(within(mainNav()).getByRole('link', { name: 'Proyectos' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    renderApp('/proyectos/%3Cscript%3E');
    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' }, { timeout: 8000 }),
    ).toBeInTheDocument();
    cleanup();
    renderApp('/proyectos/no-existe');
    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' }, { timeout: 8000 }),
    ).toBeInTheDocument();
  }, 20_000);

  it('tiene salto al contenido y estructura semántica (banner, main, contentinfo)', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toHaveAttribute('href', '#main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main');
    expect(header()).toBeInTheDocument();
    expect(footer()).toBeInTheDocument();
  });

  it('el encabezado gana superficie al desplazarse', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(header()).toHaveAttribute('data-scrolled', 'false');
    scrollPast('8px', true);
    expect(header()).toHaveAttribute('data-scrolled', 'true');
  });

  it('muestra la página 404 en /404 y en rutas desconocidas, con acción para volver al inicio', async () => {
    renderApp('/404');
    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' }, { timeout: 8000 }),
    ).toBeInTheDocument();
    expect(screen.getByText('Error 404')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Volver al inicio' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('no publica perfiles sin URL aprobada (ningún enlace vacío o inventado)', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('link', { name: /GitHub|LinkedIn/ })).toBeNull();
    for (const link of screen.getAllByRole('link')) {
      // rutas internas o anclas de la misma página
      expect(link.getAttribute('href')).toMatch(/^(\/|#[a-z-]+$)/);
    }
  });
});

describe('preferencias: idioma y tema', () => {
  it('cambia al inglés conservando la página, traduce la interfaz, persiste y devuelve el foco', async () => {
    const { router } = renderApp('/experiencia');
    await screen.findByRole('heading', { level: 1, name: 'Experiencia' });
    const switcher = within(header()).getByRole('group', { name: 'Idioma' });
    await userEvent.click(within(switcher).getByRole('link', { name: 'English' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Experience' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/experiencia');
    expect(document.documentElement.lang).toBe('en');
    expect(localStorage.getItem('rds-locale')).toBe('en');
    const nav = within(header()).getAllByRole('navigation', { name: 'Main navigation' })[0]!;
    expect(within(nav).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en');
    expect(within(footer()).getByText('Designed and developed by Ronald Peña.')).toBeInTheDocument();
    await waitFor(() => {
      expect(
        within(within(header()).getByRole('group', { name: 'Language' })).getByRole('link', {
          name: 'English',
        }),
      ).toHaveFocus();
    });
  });

  it('muestra el eslogan en el idioma activo (portada y pie)', async () => {
    const es = renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const slogan = 'Diseñando ideas. Construyendo soluciones.';
    expect(within(screen.getByRole('main')).getByText(slogan)).toBeVisible();
    expect(within(screen.getByRole('contentinfo')).getByText(slogan)).toBeVisible();
    expect(screen.queryByText('Engineering ideas. Building solutions.')).toBeNull();
    es.unmount();

    renderApp('/en');
    await screen.findByRole('heading', { level: 1 });
    const english = 'Engineering ideas. Building solutions.';
    expect(within(screen.getByRole('main')).getByText(english)).toBeVisible();
    expect(within(screen.getByRole('contentinfo')).getByText(english)).toBeVisible();
  });

  it('persiste el tema elegido y lo aplica al documento', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const group = within(header()).getByRole('group', { name: 'Tema' });
    await userEvent.click(within(group).getByRole('button', { name: 'Oscuro' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('rds-theme')).toBe('dark');
    expect(within(group).getByRole('button', { name: 'Oscuro' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('en modo sistema sigue al SO: la alternancia rápida ofrece el tema contrario', async () => {
    systemTheme.dark = true;
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const toggle = within(header()).getByRole('button', { name: 'Cambiar a tema claro' });
    await userEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(within(header()).getByRole('button', { name: 'Cambiar a tema oscuro' })).toBeInTheDocument();
  });
});

describe('menú móvil', () => {
  it('abre como diálogo modal, se cierra con el botón visible y devuelve el foco', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const trigger = within(header()).getByRole('button', { name: 'Abrir menú' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(trigger);
    expect(menuDialog()).toHaveAttribute('open');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const dialog = within(menuDialog());
    expect(dialog.getAllByRole('link').map((l) => l.textContent)).toEqual(
      expect.arrayContaining(['01Inicio', '04Proyectos', '09Contacto']),
    );
    expect(dialog.getByRole('group', { name: 'Tema' })).toBeInTheDocument();
    expect(dialog.getByRole('group', { name: 'Idioma' })).toBeInTheDocument();

    await userEvent.click(dialog.getByRole('button', { name: 'Cerrar menú' }));
    fireEvent.animationEnd(menuDialog());
    await waitFor(() => {
      expect(menuDialog()).not.toHaveAttribute('open');
    });
    expect(within(header()).getByRole('button', { name: 'Abrir menú' })).toHaveFocus();
  });

  it('se cierra con Escape (evento cancel del diálogo)', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    await userEvent.click(within(header()).getByRole('button', { name: 'Abrir menú' }));
    fireEvent(menuDialog(), new Event('cancel', { cancelable: true }));
    expect(menuDialog()).toHaveAttribute('data-closing', 'true');
    fireEvent.animationEnd(menuDialog());
    await waitFor(() => {
      expect(menuDialog()).not.toHaveAttribute('open');
    });
  });

  it('se cierra al elegir una sección y navega a ella', async () => {
    const { router } = renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    await userEvent.click(within(header()).getByRole('button', { name: 'Abrir menú' }));
    await userEvent.click(within(menuDialog()).getByRole('link', { name: /Contacto/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Contacto' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/contacto');
    expect(menuDialog()).not.toHaveAttribute('open');
  });
});

describe('pie y volver arriba', () => {
  it('muestra identidad, autoría, año actual y navegación del pie', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const foot = within(footer());
    expect(foot.getByText('Autor: Ronald Peña')).toBeInTheDocument();
    expect(
      foot.getByText(`© ${new Date().getFullYear()} RONP Dev Studio. Todos los derechos reservados.`),
    ).toBeInTheDocument();
    expect(foot.getByText('Diseñado y desarrollado por Ronald Peña.')).toBeInTheDocument();
    const nav = foot.getByRole('navigation', { name: 'Navegación del pie de página' });
    expect(within(nav).getAllByRole('link')).toHaveLength(9);
  });

  it('el botón flotante aparece tras desplazarse y vuelve arriba dejando el foco en la marca', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const floating = document.querySelector<HTMLButtonElement>('button[data-visible]')!;
    expect(floating).toHaveAccessibleName('Volver arriba');
    expect(floating).toHaveAttribute('data-visible', 'false');
    scrollPast('120vh', true);
    expect(floating).toHaveAttribute('data-visible', 'true');

    const scrollTo = vi.spyOn(window, 'scrollTo');
    await userEvent.click(floating);
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    expect(within(header()).getByRole('link', { name: brandName })).toHaveFocus();
  });

  it('la ruta de un idioma no soportado cae en 404 en español (respaldo controlado)', async () => {
    renderApp('/fr');
    expect(
      await screen.findByRole('heading', { name: 'Página no encontrada' }, { timeout: 8000 }),
    ).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('es');
  });
});
