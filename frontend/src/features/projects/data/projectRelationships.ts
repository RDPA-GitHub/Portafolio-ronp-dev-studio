import type { ProjectFamily, ProjectRelationship } from '../types/project.types';

/**
 * Familias editoriales (§21): una forma de ORGANIZAR la galería, no una arquitectura de
 * integración. Pertenecer a la misma familia no significa compartir código ni servicios.
 */
export const PROJECT_FAMILIES: readonly ProjectFamily[] = [
  {
    id: 'own-products',
    name: { es: 'Proyectos propios', en: 'Own projects' },
    description: {
      es: 'Productos y plataformas concebidos y desarrollados por Ronald Peña.',
      en: 'Products and platforms conceived and built by Ronald Peña.',
    },
    displayOrder: 1,
    verification: 'pending',
    visible: true,
  },
  {
    id: 'client-projects',
    name: { es: 'Clientes', en: 'Clients' },
    description: {
      es: 'Soluciones desarrolladas para clientes, publicadas con su autorización.',
      en: 'Solutions built for clients, published with their permission.',
    },
    displayOrder: 2,
    verification: 'pending',
    visible: true,
  },
];

/**
 * Relaciones DIRECTAS entre productos, solo las confirmadas. Hoy no hay ninguna confirmada entre los
 * proyectos publicados: son independientes (no comparten código, servicios ni despliegue).
 * La vista Ecosystem muestra entonces las tecnologías que comparten, calculadas del catálogo P006,
 * y lo explica en pantalla. No se inventan conexiones para completar el dibujo.
 */
export const PROJECT_RELATIONSHIPS: readonly ProjectRelationship[] = [];
