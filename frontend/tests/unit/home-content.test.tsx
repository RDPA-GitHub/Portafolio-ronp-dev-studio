import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderApp } from '../renderApp';

// Variantes de contenido: CV aprobado y sin proyectos destacados.
vi.mock('../../src/app/config/profile', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/app/config/profile')>()),
  PROFILE_CV: { href: '/docs/Ronald-Pena-CV.pdf', fileName: 'Ronald-Pena-CV.pdf', sizeLabel: 'PDF · 120 KB' },
}));
vi.mock('../../src/features/home/data/featuredProjects', () => ({ FEATURED_PROJECTS: { es: [], en: [] } }));

describe('portada · variantes de contenido', () => {
  it('con CV aprobado, «Descargar CV» descarga el PDF con un nombre coherente e informa el formato', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const cv = screen.getByRole('link', { name: /Descargar CV/ });
    expect(cv).toHaveAttribute('href', '/docs/Ronald-Pena-CV.pdf');
    expect(cv).toHaveAttribute('download', 'Ronald-Pena-CV.pdf');
    expect(cv).toHaveTextContent('PDF · 120 KB');
  });

  it('sin proyectos publicables muestra un estado vacío comprensible', async () => {
    renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const section = screen.getByRole('region', { name: 'Proyectos destacados' });
    expect(within(section).getByRole('status')).toHaveTextContent(
      /se publicarán cuando su contenido esté aprobado/,
    );
    expect(within(section).queryByRole('article')).toBeNull();
  });
});
