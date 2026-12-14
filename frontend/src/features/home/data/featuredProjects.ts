import type { Locale } from '../../../i18n/config';
import type { FeaturedProject } from '../types/home.types';

/**
 * Proyectos destacados (máx. 3). Solo los que tienen una descripción del propietario (REF-002);
 * todos «pending-approval»: la ficha se muestra rotulada como pendiente y no afirma estado del producto.
 * Excluidos: UNBROKEN QR Commerce (proyecto de cliente: requiere autorización) y los que aún no
 * tienen descripción (RONP Ecosystem, RONP Smart Key).
 */
export const FEATURED_PROJECTS: Record<Locale, readonly FeaturedProject[]> = {
  es: [
    {
      slug: 'ronp-agent-center',
      name: 'RONP Agent Center',
      category: 'Inteligencia artificial',
      summary: 'Orquestador multiagente con IA.',
      monogram: 'AC',
      technologies: [],
      status: 'pending-approval',
    },
    {
      slug: 'ronp-gym',
      name: 'RONP Gym',
      category: 'SaaS',
      summary: 'SaaS multiempresa para la gestión de gimnasios.',
      monogram: 'GY',
      technologies: [],
      status: 'pending-approval',
    },
  ],
  en: [
    {
      slug: 'ronp-agent-center',
      name: 'RONP Agent Center',
      category: 'Artificial intelligence',
      summary: 'AI-powered multi-agent orchestrator.',
      monogram: 'AC',
      technologies: [],
      status: 'pending-approval',
    },
    {
      slug: 'ronp-gym',
      name: 'RONP Gym',
      category: 'SaaS',
      summary: 'Multi-tenant SaaS for gym management.',
      monogram: 'GY',
      technologies: [],
      status: 'pending-approval',
    },
  ],
};
