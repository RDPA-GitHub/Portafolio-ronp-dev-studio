import type { TechnologyCategory } from '../types/technology.types';

/**
 * Especialidades del ecosistema (§9). Agregar una especialidad = agregar un registro aquí, su
 * color `--color-category-<id>` en los tokens y su glifo: la interfaz no cambia.
 * Estado: propuesta del propietario (P006), pendiente de aprobación.
 */
const base = { verification: 'pending', visible: true } as const;

export const TECHNOLOGY_CATEGORIES: readonly TechnologyCategory[] = [
  {
    ...base,
    id: 'backend',
    displayOrder: 1,
    glyph: 'server',
    name: { es: 'Desarrollo backend', en: 'Backend Development' },
    short: { es: 'Backend', en: 'Backend' },
    description: {
      es: 'Servicios, APIs y lógica de negocio del lado del servidor.',
      en: 'Server-side services, APIs and business logic.',
    },
  },
  {
    ...base,
    id: 'frontend',
    displayOrder: 2,
    glyph: 'layout',
    name: { es: 'Desarrollo frontend', en: 'Frontend Development' },
    short: { es: 'Frontend', en: 'Frontend' },
    description: {
      es: 'Interfaces web, componentes y sistemas de diseño.',
      en: 'Web interfaces, components and design systems.',
    },
  },
  {
    ...base,
    id: 'mobile',
    displayOrder: 3,
    glyph: 'smartphone',
    name: { es: 'Desarrollo móvil', en: 'Mobile Development' },
    short: { es: 'Móvil', en: 'Mobile' },
    description: {
      es: 'Aplicaciones móviles conectadas a servicios.',
      en: 'Mobile applications connected to services.',
    },
  },
  {
    ...base,
    id: 'databases',
    displayOrder: 4,
    glyph: 'database',
    name: { es: 'Bases de datos', en: 'Databases' },
    short: { es: 'Datos', en: 'Databases' },
    description: {
      es: 'Persistencia, modelado y consultas.',
      en: 'Persistence, modeling and queries.',
    },
  },
  {
    ...base,
    id: 'architecture',
    displayOrder: 5,
    glyph: 'layers',
    name: { es: 'Arquitectura de software', en: 'Software Architecture' },
    short: { es: 'Arquitectura', en: 'Architecture' },
    description: {
      es: 'Estructura, principios y diseño de sistemas.',
      en: 'Structure, principles and systems design.',
    },
  },
  {
    ...base,
    id: 'devops',
    displayOrder: 6,
    glyph: 'container',
    name: { es: 'DevOps e infraestructura', en: 'DevOps & Infrastructure' },
    short: { es: 'DevOps', en: 'DevOps' },
    description: {
      es: 'Servidores, contenedores, control de versiones y automatización.',
      en: 'Servers, containers, version control and automation.',
    },
  },
  {
    ...base,
    id: 'security',
    displayOrder: 7,
    glyph: 'shield',
    name: { es: 'Seguridad', en: 'Security' },
    short: { es: 'Seguridad', en: 'Security' },
    description: {
      es: 'Protección de aplicaciones, APIs y redes.',
      en: 'Protecting applications, APIs and networks.',
    },
  },
  {
    ...base,
    id: 'ai',
    displayOrder: 8,
    glyph: 'brain',
    name: { es: 'Inteligencia artificial', en: 'Artificial Intelligence' },
    short: { es: 'IA', en: 'AI' },
    description: {
      es: 'Agentes, modelos de lenguaje y automatización del desarrollo.',
      en: 'Agents, language models and development automation.',
    },
  },
  {
    ...base,
    id: 'hardware',
    displayOrder: 9,
    glyph: 'cpu',
    name: { es: 'Ingeniería y hardware', en: 'Engineering & Hardware' },
    short: { es: 'Hardware', en: 'Hardware' },
    description: {
      es: 'Electrónica, redes y laboratorio propio.',
      en: 'Electronics, networks and own lab.',
    },
  },
];
