import type { Localized, Technology, TechnologyIcon } from '../types/technology.types';

/**
 * Catálogo de tecnologías (§9). Inventario propuesto por el propietario en P006, contrastado con lo
 * que muestran sus propios proyectos (este repositorio, RONP Agent Center, su laboratorio):
 *
 * - ownProjects: hay evidencia en proyectos propios (p. ej. este portafolio usa React, TypeScript,
 *   Vite, Java, Spring Boot, Spring Security, Maven y GitHub Actions).
 * - pendingValidation: el propietario la listó pero no hay evidencia a la vista; se muestra en vista
 *   previa con ese rótulo y NUNCA en publicación pública como capacidad confirmada.
 * - learning / research / planned: según P005 (móvil = aprendizaje) y §9.3 (Swift planificado).
 *
 * TODO el catálogo está en `verification: 'pending'` hasta su aprobación
 * (docs/content/pendientes-validacion.md, filas tech.*). Sin versiones específicas.
 */
let order = 0;
const brand = (id: Extract<TechnologyIcon, { kind: 'brand' }>['id']): TechnologyIcon => ({
  kind: 'brand',
  id,
});
const mono = (text: string): TechnologyIcon => ({ kind: 'monogram', text });
const glyph = (id: Extract<TechnologyIcon, { kind: 'glyph' }>['id']): TechnologyIcon => ({
  kind: 'glyph',
  id,
});

interface Extra {
  readonly localizedName?: Localized;
  readonly aliases?: readonly string[];
  readonly tags?: readonly string[];
  readonly applicationContext?: Localized;
  readonly documentationUrl?: string;
}

function tech(
  id: string,
  name: string,
  categoryIds: Technology['categoryIds'],
  icon: TechnologyIcon,
  type: Technology['type'],
  knowledge: Technology['knowledge'],
  description: Localized,
  extra: Extra = {},
): Technology {
  order += 1;
  return {
    id,
    slug: id,
    name,
    categoryIds,
    icon,
    type,
    knowledge,
    description,
    aliases: extra.aliases ?? [],
    tags: extra.tags ?? [],
    verification: 'pending',
    visible: true,
    displayOrder: order,
    ...(extra.localizedName ? { localizedName: extra.localizedName } : {}),
    ...(extra.applicationContext ? { applicationContext: extra.applicationContext } : {}),
    ...(extra.documentationUrl ? { documentationUrl: extra.documentationUrl } : {}),
  };
}

const THIS_PORTFOLIO: Localized = {
  es: 'Aplicada en este portafolio (RONP Dev Studio).',
  en: 'Applied in this portfolio (RONP Dev Studio).',
};
const OWN_LAB: Localized = {
  es: 'Aplicada en el laboratorio y los servidores propios.',
  en: 'Applied in the own lab and servers.',
};
const AGENT_CENTER: Localized = {
  es: 'Aplicada en RONP Agent Center y en el desarrollo diario.',
  en: 'Applied in RONP Agent Center and in daily development.',
};
const TO_VALIDATE: Localized = {
  es: 'Contexto de uso por confirmar con el propietario.',
  en: 'Usage context to be confirmed by the owner.',
};

export const TECHNOLOGIES: readonly Technology[] = [
  /* ── Backend ─────────────────────────────────────────────────────────────── */
  tech(
    'java',
    'Java',
    ['backend'],
    brand('java'),
    'language',
    ['ownProjects'],
    {
      es: 'Lenguaje orientado a objetos, tipado y multiplataforma; base del backend.',
      en: 'Typed, object-oriented, cross-platform language; the backend foundation.',
    },
    {
      aliases: ['JDK', 'OpenJDK', 'JVM'],
      tags: ['jvm', 'backend'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://dev.java/learn/',
    },
  ),
  tech(
    'spring-boot',
    'Spring Boot',
    ['backend'],
    brand('springBoot'),
    'framework',
    ['ownProjects'],
    {
      es: 'Framework del ecosistema Java para construir aplicaciones y servicios backend.',
      en: 'Java ecosystem framework for building backend applications and services.',
    },
    {
      aliases: ['Spring'],
      tags: ['api', 'jvm'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://spring.io/projects/spring-boot',
    },
  ),
  tech(
    'spring-security',
    'Spring Security',
    ['backend', 'security'],
    mono('SS'),
    'framework',
    ['ownProjects'],
    {
      es: 'Autenticación, autorización y protección de aplicaciones Spring.',
      en: 'Authentication, authorization and protection for Spring applications.',
    },
    {
      tags: ['seguridad', 'security'],
      applicationContext: {
        es: 'Seguridad cerrada por defecto en la API de este portafolio.',
        en: 'Closed-by-default security in this portfolio’s API.',
      },
      documentationUrl: 'https://spring.io/projects/spring-security',
    },
  ),
  tech(
    'spring-data-jpa',
    'Spring Data JPA',
    ['backend', 'databases'],
    mono('JPA'),
    'framework',
    ['pendingValidation'],
    {
      es: 'Acceso a datos relacionales con repositorios sobre JPA.',
      en: 'Relational data access with repositories on top of JPA.',
    },
    { aliases: ['JPA'], tags: ['orm', 'persistencia'], applicationContext: TO_VALIDATE },
  ),
  tech(
    'hibernate',
    'Hibernate',
    ['backend', 'databases'],
    mono('Hb'),
    'library',
    ['pendingValidation'],
    {
      es: 'Implementación de JPA para mapear objetos a tablas.',
      en: 'JPA implementation for mapping objects to tables.',
    },
    { aliases: ['ORM'], tags: ['orm'], applicationContext: TO_VALIDATE },
  ),
  tech(
    'php',
    'PHP',
    ['backend'],
    mono('PHP'),
    'language',
    ['pendingValidation'],
    {
      es: 'Lenguaje de servidor para aplicaciones web.',
      en: 'Server-side language for web applications.',
    },
    { applicationContext: TO_VALIDATE },
  ),
  tech(
    'laravel',
    'Laravel',
    ['backend'],
    mono('Lv'),
    'framework',
    ['pendingValidation'],
    {
      es: 'Framework PHP para aplicaciones web completas.',
      en: 'PHP framework for full web applications.',
    },
    { applicationContext: TO_VALIDATE },
  ),
  tech(
    'composer',
    'Composer',
    ['backend'],
    mono('Cp'),
    'tool',
    ['pendingValidation'],
    {
      es: 'Gestor de dependencias de PHP.',
      en: 'PHP dependency manager.',
    },
    { applicationContext: TO_VALIDATE },
  ),
  tech(
    'python',
    'Python',
    ['backend', 'ai'],
    mono('Py'),
    'language',
    ['pendingValidation'],
    {
      es: 'Lenguaje de propósito general, también para automatización e IA.',
      en: 'General-purpose language, also for automation and AI.',
    },
    { applicationContext: TO_VALIDATE },
  ),
  tech(
    'rest-apis',
    'APIs REST',
    ['backend'],
    glyph('route'),
    'practice',
    ['ownProjects'],
    {
      es: 'Servicios HTTP con recursos, contratos claros y errores normalizados.',
      en: 'HTTP services with resources, clear contracts and normalized errors.',
    },
    {
      localizedName: { es: 'APIs REST', en: 'REST APIs' },
      aliases: ['REST', 'HTTP', 'API'],
      tags: ['openapi', 'problem details'],
      applicationContext: THIS_PORTFOLIO,
    },
  ),
  tech(
    'maven',
    'Maven',
    ['backend', 'devops'],
    mono('Mvn'),
    'tool',
    ['ownProjects'],
    {
      es: 'Construcción y gestión de dependencias de proyectos Java.',
      en: 'Build and dependency management for Java projects.',
    },
    {
      tags: ['build'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://maven.apache.org/guides/',
    },
  ),

  /* ── Frontend ────────────────────────────────────────────────────────────── */
  tech(
    'react',
    'React',
    ['frontend'],
    brand('react'),
    'library',
    ['ownProjects'],
    {
      es: 'Biblioteca para construir interfaces con componentes.',
      en: 'Library for building component-based interfaces.',
    },
    {
      aliases: ['React.js', 'ReactJS'],
      tags: ['spa', 'ui'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://react.dev/',
    },
  ),
  tech(
    'typescript',
    'TypeScript',
    ['frontend'],
    brand('typescript'),
    'language',
    ['ownProjects'],
    {
      es: 'JavaScript con tipos estáticos para código más seguro y mantenible.',
      en: 'JavaScript with static types for safer, maintainable code.',
    },
    {
      aliases: ['TS'],
      tags: ['tipado', 'typing'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://www.typescriptlang.org/docs/',
    },
  ),
  tech(
    'javascript',
    'JavaScript',
    ['frontend'],
    mono('JS'),
    'language',
    ['ownProjects'],
    {
      es: 'Lenguaje de la web, base de TypeScript.',
      en: 'The language of the web, foundation of TypeScript.',
    },
    { aliases: ['JS', 'ECMAScript'], applicationContext: THIS_PORTFOLIO },
  ),
  tech(
    'html',
    'HTML',
    ['frontend'],
    mono('</>'),
    'language',
    ['ownProjects'],
    {
      es: 'Estructura semántica y accesible de las páginas.',
      en: 'Semantic, accessible page structure.',
    },
    { aliases: ['HTML5'], tags: ['semántica', 'accesibilidad'], applicationContext: THIS_PORTFOLIO },
  ),
  tech(
    'css',
    'CSS',
    ['frontend'],
    mono('{ }'),
    'language',
    ['ownProjects'],
    {
      es: 'Estilos, diseño adaptable, temas y animaciones.',
      en: 'Styles, responsive layout, themes and animations.',
    },
    { aliases: ['CSS3', 'CSS Modules'], tags: ['responsive', 'temas'], applicationContext: THIS_PORTFOLIO },
  ),
  tech(
    'vite',
    'Vite',
    ['frontend'],
    mono('Vt'),
    'tool',
    ['ownProjects'],
    {
      es: 'Herramienta de desarrollo y empaquetado para el frontend.',
      en: 'Frontend development and bundling tool.',
    },
    { tags: ['build'], applicationContext: THIS_PORTFOLIO, documentationUrl: 'https://vite.dev/guide/' },
  ),
  tech(
    'react-router',
    'React Router',
    ['frontend'],
    mono('RR'),
    'library',
    ['ownProjects'],
    {
      es: 'Rutas de una aplicación React sin recargar la página.',
      en: 'Routing for React applications without page reloads.',
    },
    {
      aliases: ['routing'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://reactrouter.com/',
    },
  ),
  tech(
    'livewire',
    'Livewire',
    ['frontend'],
    mono('Lw'),
    'framework',
    ['pendingValidation'],
    {
      es: 'Componentes dinámicos sobre Laravel sin escribir JavaScript.',
      en: 'Dynamic components on Laravel without writing JavaScript.',
    },
    { applicationContext: TO_VALIDATE },
  ),
  tech(
    'ui-design',
    'Diseño de interfaces',
    ['frontend'],
    glyph('palette'),
    'practice',
    ['ownProjects'],
    {
      es: 'Composición, jerarquía visual y experiencia de usuario.',
      en: 'Composition, visual hierarchy and user experience.',
    },
    {
      localizedName: { es: 'Diseño de interfaces', en: 'Interface design' },
      aliases: ['UI', 'UX'],
      applicationContext: THIS_PORTFOLIO,
    },
  ),
  tech(
    'design-systems',
    'Sistemas de diseño',
    ['frontend'],
    glyph('blocks'),
    'practice',
    ['ownProjects'],
    {
      es: 'Tokens, componentes y reglas compartidas entre temas.',
      en: 'Tokens, components and rules shared across themes.',
    },
    {
      localizedName: { es: 'Sistemas de diseño', en: 'Design systems' },
      aliases: ['design tokens'],
      applicationContext: THIS_PORTFOLIO,
    },
  ),

  /* ── Móvil ───────────────────────────────────────────────────────────────── */
  tech(
    'react-native',
    'React Native',
    ['mobile'],
    mono('RN'),
    'framework',
    ['learning'],
    {
      es: 'Aplicaciones móviles con React para iOS y Android.',
      en: 'Mobile apps with React for iOS and Android.',
    },
    { aliases: ['RN'] },
  ),
  tech('react-native-cli', 'React Native CLI', ['mobile'], glyph('terminal'), 'tool', ['learning'], {
    es: 'Flujo de React Native con proyectos nativos propios.',
    en: 'React Native workflow with own native projects.',
  }),
  tech('swift', 'Swift', ['mobile'], mono('Sw'), 'language', ['planned'], {
    es: 'Lenguaje de Apple para aplicaciones nativas.',
    en: 'Apple’s language for native applications.',
  }),
  tech(
    'ios-native',
    'Desarrollo nativo iOS',
    ['mobile'],
    glyph('smartphone'),
    'platform',
    ['planned'],
    {
      es: 'Aplicaciones nativas para el ecosistema Apple.',
      en: 'Native applications for the Apple ecosystem.',
    },
    {
      localizedName: { es: 'Desarrollo nativo iOS', en: 'Native iOS development' },
      aliases: ['iOS', 'iPhone'],
    },
  ),
  tech(
    'mobile-api-integration',
    'Integración con APIs REST',
    ['mobile'],
    glyph('cable'),
    'practice',
    ['learning'],
    {
      es: 'Aplicaciones móviles que consumen servicios backend.',
      en: 'Mobile apps consuming backend services.',
    },
    { localizedName: { es: 'Integración con APIs REST', en: 'REST API integration' } },
  ),

  /* ── Bases de datos ──────────────────────────────────────────────────────── */
  tech(
    'postgresql',
    'PostgreSQL',
    ['databases'],
    brand('postgresql'),
    'database',
    ['pendingValidation', 'planned'],
    {
      es: 'Base de datos relacional robusta y de código abierto.',
      en: 'Robust open-source relational database.',
    },
    {
      aliases: ['Postgres'],
      tags: ['sql'],
      applicationContext: {
        es: 'Planificada como persistencia de este portafolio (P012); otros usos por confirmar.',
        en: 'Planned as this portfolio’s persistence (P012); other uses to be confirmed.',
      },
      documentationUrl: 'https://www.postgresql.org/docs/',
    },
  ),
  tech(
    'mysql',
    'MySQL',
    ['databases'],
    mono('My'),
    'database',
    ['pendingValidation'],
    {
      es: 'Base de datos relacional muy difundida.',
      en: 'Widely used relational database.',
    },
    { tags: ['sql'], applicationContext: TO_VALIDATE },
  ),
  tech(
    'mariadb',
    'MariaDB',
    ['databases'],
    mono('Ma'),
    'database',
    ['pendingValidation'],
    {
      es: 'Base de datos relacional derivada de MySQL.',
      en: 'Relational database derived from MySQL.',
    },
    { tags: ['sql'], applicationContext: TO_VALIDATE },
  ),
  tech(
    'sql',
    'SQL',
    ['databases'],
    glyph('database'),
    'language',
    ['pendingValidation'],
    {
      es: 'Lenguaje de consulta de bases de datos relacionales.',
      en: 'Query language for relational databases.',
    },
    { applicationContext: TO_VALIDATE },
  ),
  tech(
    'flyway',
    'Flyway',
    ['databases'],
    mono('Fw'),
    'tool',
    ['pendingValidation'],
    {
      es: 'Migraciones versionadas del esquema de base de datos.',
      en: 'Versioned database schema migrations.',
    },
    { tags: ['migraciones'], applicationContext: TO_VALIDATE },
  ),
  tech(
    'relational-modeling',
    'Modelado relacional',
    ['databases'],
    glyph('blocks'),
    'practice',
    ['pendingValidation'],
    {
      es: 'Diseño de entidades, relaciones y restricciones.',
      en: 'Designing entities, relationships and constraints.',
    },
    {
      localizedName: { es: 'Modelado relacional', en: 'Relational modeling' },
      applicationContext: TO_VALIDATE,
    },
  ),
  tech(
    'normalization',
    'Normalización',
    ['databases'],
    glyph('layers'),
    'practice',
    ['pendingValidation'],
    {
      es: 'Estructura de datos sin redundancias ni anomalías.',
      en: 'Data structure without redundancy or anomalies.',
    },
    { localizedName: { es: 'Normalización', en: 'Normalization' }, applicationContext: TO_VALIDATE },
  ),
  tech(
    'query-optimization',
    'Optimización de consultas',
    ['databases'],
    glyph('search'),
    'practice',
    ['pendingValidation'],
    {
      es: 'Índices y planes de ejecución para consultas eficientes.',
      en: 'Indexes and execution plans for efficient queries.',
    },
    {
      localizedName: { es: 'Optimización de consultas', en: 'Query optimization' },
      applicationContext: TO_VALIDATE,
    },
  ),

  /* ── Arquitectura ────────────────────────────────────────────────────────── */
  tech(
    'hexagonal',
    'Arquitectura hexagonal',
    ['architecture'],
    glyph('box'),
    'practice',
    ['ownProjects'],
    {
      es: 'Dominio aislado de la infraestructura mediante puertos y adaptadores.',
      en: 'Domain isolated from infrastructure through ports and adapters.',
    },
    {
      localizedName: { es: 'Arquitectura hexagonal', en: 'Hexagonal architecture' },
      aliases: ['ports and adapters', 'puertos y adaptadores'],
      applicationContext: {
        es: 'Módulos del backend de este portafolio, verificados con reglas ArchUnit.',
        en: 'This portfolio’s backend modules, checked with ArchUnit rules.',
      },
    },
  ),
  tech(
    'modular-monolith',
    'Monolitos modulares',
    ['architecture'],
    glyph('blocks'),
    'practice',
    ['ownProjects'],
    {
      es: 'Una aplicación desplegable con módulos de límites claros.',
      en: 'One deployable application with clearly bounded modules.',
    },
    {
      localizedName: { es: 'Monolitos modulares', en: 'Modular monoliths' },
      applicationContext: THIS_PORTFOLIO,
    },
  ),
  tech('solid', 'SOLID', ['architecture'], mono('S'), 'practice', ['ownProjects'], {
    es: 'Principios de diseño orientado a objetos.',
    en: 'Object-oriented design principles.',
  }),
  tech(
    'clean-code',
    'Clean Code',
    ['architecture'],
    glyph('code'),
    'practice',
    ['ownProjects'],
    {
      es: 'Código legible, con nombres claros y responsabilidades acotadas.',
      en: 'Readable code with clear names and focused responsibilities.',
    },
    { localizedName: { es: 'Código limpio', en: 'Clean Code' } },
  ),
  tech(
    'api-design',
    'Diseño de APIs',
    ['architecture'],
    glyph('route'),
    'practice',
    ['ownProjects'],
    {
      es: 'Contratos versionados, errores normalizados y documentación.',
      en: 'Versioned contracts, normalized errors and documentation.',
    },
    {
      localizedName: { es: 'Diseño de APIs', en: 'API design' },
      aliases: ['OpenAPI'],
      applicationContext: THIS_PORTFOLIO,
    },
  ),
  tech(
    'system-design',
    'Diseño de sistemas',
    ['architecture'],
    glyph('network'),
    'practice',
    ['ownProjects'],
    {
      es: 'Componentes, flujos y decisiones técnicas documentadas.',
      en: 'Components, flows and documented technical decisions.',
    },
    { localizedName: { es: 'Diseño de sistemas', en: 'Systems design' }, aliases: ['ADR'] },
  ),
  tech(
    'event-driven',
    'Arquitectura orientada a eventos',
    ['architecture'],
    glyph('workflow'),
    'concept',
    ['research'],
    {
      es: 'Sistemas que se comunican mediante eventos.',
      en: 'Systems that communicate through events.',
    },
    { localizedName: { es: 'Arquitectura orientada a eventos', en: 'Event-driven architecture' } },
  ),

  /* ── DevOps e infraestructura ────────────────────────────────────────────── */
  tech(
    'linux',
    'Linux',
    ['devops'],
    brand('linux'),
    'platform',
    ['ownProjects'],
    {
      es: 'Sistema operativo de los servidores y del laboratorio.',
      en: 'Operating system of the servers and the lab.',
    },
    { tags: ['servidores', 'servers'], applicationContext: OWN_LAB },
  ),
  tech(
    'ubuntu',
    'Ubuntu',
    ['devops'],
    mono('Ub'),
    'platform',
    ['ownProjects'],
    {
      es: 'Distribución Linux para servidores y escritorio.',
      en: 'Linux distribution for servers and desktop.',
    },
    { applicationContext: OWN_LAB },
  ),
  tech(
    'docker',
    'Docker',
    ['devops'],
    brand('docker'),
    'tool',
    ['ownProjects'],
    {
      es: 'Contenedores para ejecutar servicios de forma aislada y reproducible.',
      en: 'Containers to run services in an isolated, reproducible way.',
    },
    {
      tags: ['contenedores', 'containers'],
      applicationContext: OWN_LAB,
      documentationUrl: 'https://docs.docker.com/',
    },
  ),
  tech(
    'nginx',
    'Nginx',
    ['devops'],
    mono('Nx'),
    'tool',
    ['ownProjects'],
    {
      es: 'Servidor web y proxy inverso para frontend y API.',
      en: 'Web server and reverse proxy for frontend and API.',
    },
    {
      aliases: ['proxy inverso', 'reverse proxy'],
      applicationContext: OWN_LAB,
      documentationUrl: 'https://nginx.org/en/docs/',
    },
  ),
  tech(
    'systemd',
    'systemd',
    ['devops'],
    glyph('terminal'),
    'tool',
    ['ownProjects'],
    {
      es: 'Gestión de servicios del sistema en Linux.',
      en: 'System service management on Linux.',
    },
    { applicationContext: OWN_LAB },
  ),
  tech(
    'git',
    'Git',
    ['devops'],
    brand('git'),
    'tool',
    ['ownProjects'],
    {
      es: 'Control de versiones distribuido.',
      en: 'Distributed version control.',
    },
    { applicationContext: THIS_PORTFOLIO, documentationUrl: 'https://git-scm.com/doc' },
  ),
  tech(
    'github',
    'GitHub',
    ['devops'],
    glyph('git'),
    'platform',
    ['ownProjects'],
    {
      es: 'Repositorios remotos y revisión de cambios.',
      en: 'Remote repositories and change review.',
    },
    { applicationContext: THIS_PORTFOLIO },
  ),
  tech(
    'github-actions',
    'GitHub Actions',
    ['devops'],
    glyph('workflow'),
    'tool',
    ['ownProjects'],
    {
      es: 'Integración continua: pruebas y build en cada cambio.',
      en: 'Continuous integration: tests and build on every change.',
    },
    {
      aliases: ['CI', 'CI/CD'],
      applicationContext: THIS_PORTFOLIO,
      documentationUrl: 'https://docs.github.com/actions',
    },
  ),
  tech(
    'ssh',
    'SSH',
    ['devops', 'security'],
    glyph('key'),
    'tool',
    ['ownProjects'],
    {
      es: 'Acceso remoto cifrado a servidores.',
      en: 'Encrypted remote access to servers.',
    },
    { applicationContext: OWN_LAB },
  ),
  tech(
    'tailscale',
    'Tailscale',
    ['devops', 'security'],
    glyph('network'),
    'tool',
    ['ownProjects'],
    {
      es: 'Red privada para administrar equipos sin exponer puertos.',
      en: 'Private network to manage machines without exposing ports.',
    },
    { aliases: ['VPN', 'WireGuard'], applicationContext: OWN_LAB },
  ),
  tech(
    'automation',
    'Automatización',
    ['devops', 'hardware'],
    glyph('workflow'),
    'practice',
    ['ownProjects'],
    {
      es: 'Scripts y tareas programadas que eliminan trabajo manual.',
      en: 'Scripts and scheduled tasks that remove manual work.',
    },
    {
      localizedName: { es: 'Automatización', en: 'Automation' },
      aliases: ['scripts', 'bash'],
      applicationContext: OWN_LAB,
    },
  ),
  tech(
    'server-admin',
    'Administración de servidores',
    ['devops'],
    glyph('server'),
    'practice',
    ['ownProjects'],
    {
      es: 'Configuración, respaldo y mantenimiento de servidores.',
      en: 'Server configuration, backup and maintenance.',
    },
    {
      localizedName: { es: 'Administración de servidores', en: 'Server administration' },
      applicationContext: OWN_LAB,
    },
  ),

  /* ── Seguridad ───────────────────────────────────────────────────────────── */
  tech(
    'https-tls',
    'HTTPS / TLS',
    ['security'],
    glyph('lock'),
    'concept',
    ['pendingValidation'],
    {
      es: 'Comunicación cifrada entre navegador y servidor.',
      en: 'Encrypted communication between browser and server.',
    },
    { aliases: ['HTTPS', 'TLS', 'SSL'], applicationContext: TO_VALIDATE },
  ),
  tech(
    'authentication',
    'Autenticación',
    ['security'],
    glyph('key'),
    'concept',
    ['pendingValidation'],
    {
      es: 'Verificar la identidad de quien accede.',
      en: 'Verifying who is accessing.',
    },
    { localizedName: { es: 'Autenticación', en: 'Authentication' }, applicationContext: TO_VALIDATE },
  ),
  tech(
    'authorization',
    'Autorización',
    ['security'],
    glyph('shield'),
    'concept',
    ['pendingValidation'],
    {
      es: 'Decidir qué puede hacer cada usuario.',
      en: 'Deciding what each user can do.',
    },
    {
      localizedName: { es: 'Autorización y control de acceso', en: 'Authorization & access control' },
      aliases: ['control de acceso', 'access control', 'roles'],
      applicationContext: TO_VALIDATE,
    },
  ),
  tech(
    'session-management',
    'Gestión de sesiones',
    ['security'],
    glyph('lock'),
    'concept',
    ['pendingValidation'],
    {
      es: 'Ciclo de vida seguro de las sesiones de usuario.',
      en: 'Secure lifecycle of user sessions.',
    },
    {
      localizedName: { es: 'Gestión de sesiones', en: 'Session management' },
      applicationContext: TO_VALIDATE,
    },
  ),
  tech(
    'api-security',
    'Seguridad de APIs',
    ['security'],
    glyph('shield'),
    'practice',
    ['ownProjects'],
    {
      es: 'APIs cerradas por defecto, validación de entradas y errores sin filtrar detalles.',
      en: 'Closed-by-default APIs, input validation and errors that leak no details.',
    },
    { localizedName: { es: 'Seguridad de APIs', en: 'API security' }, applicationContext: THIS_PORTFOLIO },
  ),
  tech(
    'private-networks',
    'Redes privadas',
    ['security'],
    glyph('network'),
    'concept',
    ['ownProjects'],
    {
      es: 'Servicios accesibles solo dentro de una red privada.',
      en: 'Services reachable only inside a private network.',
    },
    { localizedName: { es: 'Redes privadas', en: 'Private networks' }, applicationContext: OWN_LAB },
  ),
  tech(
    'secrets-management',
    'Gestión de secretos',
    ['security'],
    glyph('key'),
    'practice',
    ['pendingValidation'],
    {
      es: 'Credenciales fuera del código y del control de versiones.',
      en: 'Credentials kept out of code and version control.',
    },
    {
      localizedName: { es: 'Gestión de secretos', en: 'Secrets management' },
      applicationContext: TO_VALIDATE,
    },
  ),

  /* ── Inteligencia artificial ─────────────────────────────────────────────── */
  tech(
    'claude-code',
    'Claude Code',
    ['ai'],
    glyph('bot'),
    'aiTool',
    ['ownProjects'],
    {
      es: 'Agente de desarrollo que implementa cambios en el código.',
      en: 'Development agent that implements code changes.',
    },
    {
      tags: ['agente', 'agent'],
      applicationContext: {
        es: 'Agente implementador de este portafolio y de RONP Agent Center.',
        en: 'Implementing agent for this portfolio and RONP Agent Center.',
      },
    },
  ),
  tech(
    'codex',
    'OpenAI Codex',
    ['ai'],
    glyph('bot'),
    'aiTool',
    ['ownProjects'],
    {
      es: 'Agente de desarrollo usado también como auditor independiente.',
      en: 'Development agent also used as an independent auditor.',
    },
    { aliases: ['Codex'], tags: ['auditoría', 'audit'], applicationContext: AGENT_CENTER },
  ),
  tech(
    'code-audit',
    'Auditoría de código',
    ['ai'],
    glyph('search'),
    'practice',
    ['pendingValidation'],
    {
      es: 'Revisión independiente de cambios antes de aceptarlos.',
      en: 'Independent review of changes before accepting them.',
    },
    { localizedName: { es: 'Auditoría de código', en: 'Code audit' }, applicationContext: TO_VALIDATE },
  ),
  tech(
    'llm',
    'Modelos de lenguaje',
    ['ai'],
    glyph('sparkles'),
    'concept',
    ['ownProjects'],
    {
      es: 'Modelos de lenguaje como herramienta de ingeniería.',
      en: 'Language models as an engineering tool.',
    },
    {
      localizedName: { es: 'Modelos de lenguaje', en: 'Language models' },
      aliases: ['LLM', 'IA generativa', 'generative AI'],
      applicationContext: AGENT_CENTER,
    },
  ),
  tech(
    'ai-agents',
    'Agentes de IA',
    ['ai'],
    glyph('bot'),
    'concept',
    ['ownProjects'],
    {
      es: 'Agentes especializados que ejecutan tareas de desarrollo.',
      en: 'Specialized agents that run development tasks.',
    },
    { localizedName: { es: 'Agentes de IA', en: 'AI agents' }, applicationContext: AGENT_CENTER },
  ),
  tech(
    'agent-skills',
    'Skills para agentes',
    ['ai'],
    glyph('blocks'),
    'practice',
    ['ownProjects'],
    {
      es: 'Instrucciones reutilizables que amplían lo que puede hacer un agente.',
      en: 'Reusable instructions that extend what an agent can do.',
    },
    { localizedName: { es: 'Skills para agentes', en: 'Agent skills' }, applicationContext: AGENT_CENTER },
  ),
  tech(
    'multi-agent',
    'Orquestación multiagente',
    ['ai'],
    glyph('network'),
    'concept',
    ['ownProjects'],
    {
      es: 'Coordinación de varios agentes con roles definidos.',
      en: 'Coordinating several agents with defined roles.',
    },
    {
      localizedName: { es: 'Orquestación multiagente', en: 'Multi-agent orchestration' },
      applicationContext: AGENT_CENTER,
    },
  ),
  tech(
    'task-automation',
    'Automatización de tareas',
    ['ai'],
    glyph('workflow'),
    'practice',
    ['ownProjects'],
    {
      es: 'Flujos repetitivos delegados a agentes y scripts.',
      en: 'Repetitive flows delegated to agents and scripts.',
    },
    {
      localizedName: { es: 'Automatización de tareas', en: 'Task automation' },
      applicationContext: AGENT_CENTER,
    },
  ),
  tech(
    'llm-integration',
    'Integración de LLM locales y remotos',
    ['ai'],
    glyph('cable'),
    'concept',
    ['research'],
    {
      es: 'Conectar aplicaciones con modelos propios o en la nube.',
      en: 'Connecting applications with self-hosted or cloud models.',
    },
    { localizedName: { es: 'Integración de LLM locales y remotos', en: 'Local & remote LLM integration' } },
  ),

  /* ── Ingeniería y hardware ───────────────────────────────────────────────── */
  tech(
    'raspberry-pi',
    'Raspberry Pi',
    ['hardware'],
    glyph('cpu'),
    'hardware',
    ['ownProjects'],
    {
      es: 'Computador de placa única usado como servidor del laboratorio.',
      en: 'Single-board computer used as a lab server.',
    },
    { aliases: ['Pi'], applicationContext: OWN_LAB },
  ),
  tech(
    'electronics',
    'Electrónica',
    ['hardware'],
    glyph('cpu'),
    'concept',
    ['pendingValidation'],
    {
      es: 'Formación base de ingeniería electrónica.',
      en: 'Electronic engineering background.',
    },
    {
      localizedName: { es: 'Electrónica', en: 'Electronics' },
      applicationContext: {
        es: 'Formación declarada por el propietario; detalle por confirmar.',
        en: 'Background stated by the owner; details to be confirmed.',
      },
    },
  ),
  tech(
    'embedded-systems',
    'Sistemas embebidos',
    ['hardware'],
    glyph('cpu'),
    'concept',
    ['pendingValidation'],
    {
      es: 'Software que controla hardware dedicado.',
      en: 'Software that controls dedicated hardware.',
    },
    { localizedName: { es: 'Sistemas embebidos', en: 'Embedded systems' }, applicationContext: TO_VALIDATE },
  ),
  tech(
    'networking',
    'Redes',
    ['hardware'],
    glyph('globe'),
    'concept',
    ['ownProjects'],
    {
      es: 'Configuración de redes locales y acceso remoto.',
      en: 'Local network setup and remote access.',
    },
    { localizedName: { es: 'Redes', en: 'Networking' }, applicationContext: OWN_LAB },
  ),
  tech(
    'lab-infrastructure',
    'Infraestructura de laboratorio',
    ['hardware'],
    glyph('flask'),
    'practice',
    ['ownProjects'],
    {
      es: 'Servidores propios para desarrollar, probar y experimentar.',
      en: 'Own servers to develop, test and experiment.',
    },
    {
      localizedName: { es: 'Infraestructura de laboratorio', en: 'Lab infrastructure' },
      applicationContext: {
        es: 'Detalle en RONP Tech Lab (P010), sin datos privados.',
        en: 'Details in RONP Tech Lab (P010), without private data.',
      },
    },
  ),
];
