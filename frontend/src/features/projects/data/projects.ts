import type { Project } from '../types/project.types';

/**
 * Proyectos de la galería (§10). Solo proyectos propios ya presentados en P004 y este portafolio.
 * NO están, ni como registros ocultos (el catálogo local viaja en el JavaScript publicado):
 * UNBROKEN QR Commerce (proyecto de cliente: requiere autorización), RONP Smart Key y RONP Ecosystem
 * (publicación pendiente de autorización del propietario). Ver docs/content/pendientes-validacion.md.
 *
 * Estados con evidencia:
 * - RONP Dev Studio: este repositorio (P000–P007), vista previa privada; sin publicación pública.
 * - RONP Agent Center: sus registros de despliegue; en uso interno, en desarrollo.
 * - RONP Gym: su repositorio (fase «Fundación técnica»): API Spring Boot, SPA React y vistas de
 *   demostración con datos simulados; no desplegado.
 *
 * Todo está `pending` hasta su aprobación. En una publicación pública (VITE_PUBLIC_RELEASE=true,
 * constante de compilación) estos registros NO entran al bundle: la rama se elimina al compilar.
 */
const PENDING_PROJECTS: readonly Project[] =
  import.meta.env.VITE_PUBLIC_RELEASE === 'true'
    ? []
    : [
        {
          id: 'ronp-dev-studio',
          slug: 'ronp-dev-studio',
          name: 'RONP Dev Studio',
          shortDescription: {
            es: 'Plataforma profesional de Ronald Peña: perfil, tecnologías, proyectos y visión de ingeniería.',
            en: "Ronald Peña's professional platform: profile, technologies, projects and engineering vision.",
          },
          description: {
            es: 'Este mismo portafolio, construido como producto: React + TypeScript con un sistema de diseño propio (Deep Ocean Studio), API en Spring Boot, integración continua y pruebas automatizadas. Se presenta también como caso de estudio de diseño, arquitectura y desarrollo.',
            en: 'This very portfolio, built as a product: React + TypeScript with its own design system (Deep Ocean Studio), a Spring Boot API, continuous integration and automated tests. It also serves as a design, architecture and development case study.',
          },
          valueProposition: {
            es: 'Ingeniería y diseño aplicados a la propia presentación profesional.',
            en: 'Engineering and design applied to a professional presence.',
          },
          categoryIds: ['web-applications', 'developer-tools'],
          productType: 'webPlatform',
          familyId: 'own-products',
          developmentStatus: 'inDevelopment',
          statusNote: {
            es: 'Etapas de diseño e implementación del frontend en curso.',
            en: 'Frontend design and implementation stages in progress.',
          },
          deploymentStatus: 'privatePreview',
          publicationStatus: 'inReview',
          visibility: 'public',
          branding: {
            gradient: ['#06D5F5', '#123BBF'],
            accent: '#22D3EE',
            surface: '#050D1F',
            logo: 'ronp-isotype',
            monogram: 'RD',
          },
          mediaIds: ['rds-home-dark', 'rds-skills-universe', 'rds-about', 'rds-home-light'],
          highlightTechnologyIds: ['react', 'typescript', 'vite', 'java', 'spring-boot', 'github-actions'],
          featured: true,
          featuredOrder: 1,
          displayOrder: 1,
          links: [
            {
              kind: 'repository',
              href: 'https://github.com/RDPA-GitHub/Portafolio-ronp-dev-studio',
              verification: 'pending',
              visible: true,
            },
          ],
          caseStudy: 'inPreparation',
          tags: ['portafolio', 'portfolio', 'design system', 'deep ocean', 'full-stack'],
          verification: 'pending',
          visible: true,
        },
        {
          id: 'ronp-agent-center',
          slug: 'ronp-agent-center',
          name: 'RONP Agent Center',
          shortDescription: {
            es: 'Orquestador de agentes de IA especializados para desarrollar, auditar y mantener proyectos.',
            en: 'Orchestrator of specialised AI agents to build, audit and maintain projects.',
          },
          description: {
            es: 'Sistema que organiza agentes de inteligencia artificial especializados para colaborar en el desarrollo, la auditoría y el mantenimiento de proyectos: asignación de tareas, skills, coordinación multiagente y gestión de recursos, siempre con aprobación humana.',
            en: 'A system that organises specialised artificial intelligence agents to collaborate on developing, auditing and maintaining projects: task assignment, skills, multi-agent coordination and resource management, always with human approval.',
          },
          valueProposition: {
            es: 'Agentes de IA coordinados, con supervisión humana en cada etapa.',
            en: 'Coordinated AI agents, with human oversight at every stage.',
          },
          categoryIds: ['artificial-intelligence', 'automation', 'developer-tools'],
          productType: 'aiSystem',
          familyId: 'own-products',
          developmentStatus: 'inDevelopment',
          deploymentStatus: 'internalUse',
          publicationStatus: 'inReview',
          visibility: 'public',
          branding: {
            gradient: ['#14D1E5', '#9A80F0'],
            accent: '#14D1E5',
            surface: '#0B1020',
            logo: null,
            monogram: 'AC',
          },
          mediaIds: [],
          highlightTechnologyIds: ['claude-code', 'codex', 'multi-agent', 'agent-skills'],
          featured: true,
          featuredOrder: 2,
          displayOrder: 2,
          links: [],
          caseStudy: 'inPreparation',
          tags: ['agentes', 'agents', 'orquestación', 'orchestration', 'ia', 'ai'],
          verification: 'pending',
          visible: true,
        },
        {
          id: 'ronp-gym',
          slug: 'ronp-gym',
          name: 'RONP Gym',
          shortDescription: {
            es: 'Plataforma multiempresa para gestionar gimnasios: reservas, entrenamiento, nutrición y administración.',
            en: 'Multi-tenant platform to run gyms: bookings, training, nutrition and administration.',
          },
          description: {
            es: 'SaaS multiempresa para gimnasios con una API Spring Boot (monolito modular), aplicaciones web en React y una aplicación móvil planificada. Su piloto usa datos simulados: no contiene información de gimnasios ni de personas reales.',
            en: 'Multi-tenant SaaS for gyms with a Spring Boot API (modular monolith), React web applications and a planned mobile app. Its pilot uses simulated data: it holds no information about real gyms or people.',
          },
          valueProposition: {
            es: 'La operación completa de un gimnasio en una sola plataforma.',
            en: "A gym's entire operation on a single platform.",
          },
          categoryIds: ['saas', 'web-applications', 'mobile-applications'],
          productType: 'saas',
          familyId: 'own-products',
          developmentStatus: 'inDevelopment',
          statusNote: {
            es: 'Fundación técnica: API y aplicaciones web con vistas de demostración.',
            en: 'Technical foundation: API and web apps with demo views.',
          },
          deploymentStatus: 'notDeployed',
          publicationStatus: 'inReview',
          visibility: 'public',
          branding: {
            gradient: ['#1649D8', '#00AFDC'],
            accent: '#00AFDC',
            surface: '#06122B',
            logo: null,
            monogram: 'GY',
          },
          mediaIds: [],
          highlightTechnologyIds: ['java', 'spring-boot', 'react', 'typescript', 'react-native'],
          featured: true,
          featuredOrder: 3,
          displayOrder: 3,
          links: [],
          caseStudy: 'inPreparation',
          tags: ['gimnasios', 'gyms', 'multiempresa', 'multi-tenant', 'reservas', 'bookings'],
          verification: 'pending',
          visible: true,
        },
      ];

/** Proyectos aprobados por el propietario (verification: 'verified'). Hoy, ninguno. */
const VERIFIED_PROJECTS: readonly Project[] = [];

export const PROJECTS: readonly Project[] = [...VERIFIED_PROJECTS, ...PENDING_PROJECTS];
