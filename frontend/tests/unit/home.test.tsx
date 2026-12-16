import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../renderApp';

async function renderHome(path = '/') {
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  return view;
}

describe('portada · Hero', () => {
  it('presenta a Ronald Peña como h1 con roles, eslogan y descripción, bajo la marca RONP Dev Studio', async () => {
    await renderHome();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(/Hola, soy\s*Ronald Peña/);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const main = screen.getByRole('main');
    expect(within(main).getByText('Ingeniero Electrónico')).toBeVisible();
    expect(within(main).getByText('Backend & Full-Stack Developer')).toBeVisible();
    expect(within(main).getByText(/Diseño y desarrollo soluciones de software/)).toBeVisible();
    // La marca principal sigue en el encabezado; el isotipo de la escena es decorativo.
    expect(
      within(screen.getByRole('banner')).getByRole('link', { name: /RONP\s*Dev Studio/i }),
    ).toBeVisible();
    expect(main.querySelector('[aria-hidden="true"] svg path')).not.toBeNull();
    expect(document.title).toBe('RONP Dev Studio | Ronald Peña — Software Developer');
  });

  it('no inventa cifras: sin años de experiencia, cantidad de proyectos ni clientes', async () => {
    await renderHome();
    const text = screen.getByRole('main').textContent;
    expect(text).not.toMatch(/\+\s?\d+|años de experiencia|clientes satisfechos|%/i);
  });

  it('«Explorar proyectos» navega a la galería sin recargar', async () => {
    const { router } = await renderHome();
    await userEvent.click(screen.getByRole('link', { name: 'Explorar proyectos' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/proyectos');
    });
  });

  it('sin CV aprobado, «Descargar CV» queda deshabilitado con una indicación (nunca un enlace roto)', async () => {
    await renderHome();
    const cv = screen.getByRole('button', { name: 'Descargar CV' });
    expect(cv).toBeDisabled();
    expect(cv).toHaveAccessibleDescription('Disponible próximamente');
    expect(screen.queryByRole('link', { name: /CV/ })).toBeNull();
  });

  it('el indicador de desplazamiento apunta a la sección de tecnologías', async () => {
    await renderHome();
    const cue = screen.getByRole('link', { name: 'Ir a las tecnologías' });
    expect(cue).toHaveAttribute('href', '#tecnologias');
    expect(document.getElementById('tecnologias')).not.toBeNull();
  });
});

describe('portada · secciones', () => {
  it('muestra 8 tecnologías con nombre y uso, sin niveles ni porcentajes', async () => {
    await renderHome();
    const section = screen.getByRole('region', { name: 'Tecnologías principales' });
    const items = within(section).getAllByRole('listitem');
    expect(items).toHaveLength(8);
    for (const name of [
      'Java',
      'Spring Boot',
      'React',
      'TypeScript',
      'PostgreSQL',
      'Docker',
      'Git',
      'Linux',
    ]) {
      expect(within(section).getByText(name)).toBeVisible();
    }
    expect(section.textContent).not.toMatch(/\d+\s?%/);
  });

  it('muestra los 4 principios de ingeniería', async () => {
    await renderHome();
    const section = screen.getByRole('region', { name: 'Principios de ingeniería' });
    expect(
      within(section)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Arquitectura', 'Seguridad', 'Calidad', 'Escalabilidad']);
  });

  it('el recorrido de luz de los principios se puede pausar y reanudar (WCAG 2.2.2)', async () => {
    const user = userEvent.setup();
    await renderHome();
    const section = screen.getByRole('region', { name: 'Principios de ingeniería' });
    const toggle = within(section).getByRole('button', { name: 'Pausar animación' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await user.click(toggle);
    const resume = within(section).getByRole('button', { name: 'Reanudar animación' });
    expect(resume).toHaveAttribute('aria-pressed', 'true');
    expect(resume.closest('[data-stopped]')).not.toBeNull();
    await user.click(resume);
    expect(within(section).getByRole('button', { name: 'Pausar animación' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('los proyectos destacados declaran su estado en texto y llevan a su ficha', async () => {
    const { router } = await renderHome();
    const section = screen.getByRole('region', { name: 'Proyectos destacados' });
    // Salen del catálogo compartido (P007), en su orden editorial.
    // Todos los destacados (5), cada uno con su pantalla principal rotulada (captura o prototipo).
    expect(within(section).getAllByText('Ficha pendiente de aprobación')).toHaveLength(5);
    expect(
      within(section)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual([
      'RONP Dev Studio',
      'RONP Agent Center',
      'RONP Gym',
      'RONP Digital Task App',
      'UNBROKEN QR Commerce',
    ]);
    expect(within(section).getAllByRole('img')).toHaveLength(5);
    // 5 fichas: la sexta celda de la grilla invita a ver la galería completa.
    expect(within(section).getByRole('link', { name: /Más proyectos en camino/ })).toHaveAttribute(
      'href',
      '/proyectos',
    );
    await userEvent.click(within(section).getByRole('link', { name: 'Ver ficha de RONP Agent Center' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/proyectos/ronp-agent-center');
    });
  });

  it('el llamado a contacto lleva a la ruta de contacto', async () => {
    const { router } = await renderHome();
    const section = screen.getByRole('region', { name: '¿Construimos algo extraordinario?' });
    await userEvent.click(within(section).getByRole('link', { name: 'Hablemos de tu proyecto' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/contacto');
    });
  });

  it('jerarquía de encabezados: un h1 y las secciones en h2', async () => {
    await renderHome();
    const main = screen.getByRole('main');
    const h2 = within(main)
      .getAllByRole('heading', { level: 2 })
      .map((h) => h.textContent);
    expect(h2).toEqual([
      'Tecnologías principales',
      'Principios de ingeniería',
      'Proyectos destacados',
      'Conoce el portafolio',
      '¿Construimos algo extraordinario?',
    ]);
  });
});

describe('portada · idioma', () => {
  it('en inglés traduce la presentación, las acciones, los principios y el contacto', async () => {
    await renderHome('/en');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Hi, I'm\s*Ronald Peña/);
    expect(screen.getByText('Electronic Engineer')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Explore projects' })).toHaveAttribute('href', '/en/proyectos');
    expect(screen.getByRole('button', { name: 'Download CV' })).toHaveAccessibleDescription('Coming soon');
    expect(screen.getByRole('region', { name: 'Engineering principles' })).toBeVisible();
    expect(screen.getByRole('link', { name: "Let's talk about your project" })).toHaveAttribute(
      'href',
      '/en/contacto',
    );
  });

  it('actualiza la descripción y Open Graph de index.html según el idioma, y los restaura al salir', async () => {
    const meta = document.createElement('meta');
    meta.name = 'description';
    meta.content = 'base';
    document.head.append(meta);
    try {
      const view = await renderHome('/en');
      expect(meta.content).toMatch(/^Professional portfolio of Ronald Peña/);
      view.unmount();
      expect(meta.content).toBe('base');
    } finally {
      meta.remove();
    }
  });

  it('el cambio de idioma conserva la portada', async () => {
    const { router } = await renderHome();
    await userEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'English' }));
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/en');
    });
    expect(await screen.findByText('Electronic Engineer')).toBeVisible();
  });
});
