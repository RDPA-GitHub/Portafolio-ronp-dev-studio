import type { ProjectCategory } from '../types/project.types';

let order = 0;
const category = (
  id: string,
  glyph: ProjectCategory['glyph'],
  name: ProjectCategory['name'],
  description: ProjectCategory['description'],
): ProjectCategory => {
  order += 1;
  return {
    id,
    slug: id,
    glyph,
    name,
    description,
    displayOrder: order,
    verification: 'pending',
    visible: true,
  };
};

/**
 * Clasificación de proyectos (§11). Es abierta: agregar una categoría es agregar un registro. Una
 * categoría sin proyectos publicados no se muestra en los filtros. «Todos» no es una categoría: es
 * la ausencia de filtro.
 */
export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  category(
    'saas',
    'blocks',
    { es: 'SaaS', en: 'SaaS' },
    { es: 'Software como servicio, multiempresa.', en: 'Multi-tenant software as a service.' },
  ),
  category(
    'web-applications',
    'globe',
    { es: 'Aplicaciones web', en: 'Web applications' },
    {
      es: 'Plataformas y aplicaciones para el navegador.',
      en: 'Platforms and applications for the browser.',
    },
  ),
  category(
    'mobile-applications',
    'smartphone',
    { es: 'Aplicaciones móviles', en: 'Mobile applications' },
    { es: 'Aplicaciones para iOS y Android.', en: 'Applications for iOS and Android.' },
  ),
  category(
    'artificial-intelligence',
    'brain',
    { es: 'Inteligencia artificial', en: 'Artificial intelligence' },
    {
      es: 'Sistemas que integran modelos y agentes de IA.',
      en: 'Systems that integrate AI models and agents.',
    },
  ),
  category(
    'automation',
    'workflow',
    { es: 'Automatización', en: 'Automation' },
    {
      es: 'Flujos y tareas que se ejecutan sin intervención manual.',
      en: 'Flows and tasks that run without manual work.',
    },
  ),
  category(
    'iot-hardware',
    'cpu',
    { es: 'IoT y hardware', en: 'IoT & hardware' },
    { es: 'Dispositivos, sensores y sistemas embebidos.', en: 'Devices, sensors and embedded systems.' },
  ),
  category(
    'infrastructure',
    'container',
    { es: 'Infraestructura', en: 'Infrastructure' },
    { es: 'Servidores, despliegue y operación.', en: 'Servers, deployment and operations.' },
  ),
  category(
    'digital-commerce',
    'box',
    { es: 'Comercio digital', en: 'Digital commerce' },
    { es: 'Ventas, inventario y experiencias de compra.', en: 'Sales, inventory and shopping experiences.' },
  ),
  category(
    'developer-tools',
    'terminal',
    { es: 'Herramientas de desarrollo', en: 'Developer tools' },
    {
      es: 'Herramientas para construir, auditar y mantener software.',
      en: 'Tools to build, audit and maintain software.',
    },
  ),
  category(
    'experimental',
    'flask',
    { es: 'Experimental', en: 'Experimental' },
    { es: 'Exploraciones y prototipos.', en: 'Explorations and prototypes.' },
  ),
];
