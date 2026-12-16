import type { Project } from '../types/project.types';

/**
 * Proyectos de la galería (§10). Solo proyectos propios ya presentados en P004 y este portafolio.
 * NO están, ni como registros ocultos (el catálogo local viaja en el JavaScript publicado):
 * RONP Smart Key y RONP Ecosystem (publicación pendiente de autorización del propietario).
 * UNBROKEN QR Commerce (proyecto de cliente) se incluye con la autorización comunicada por el
 * propietario el 15 dic 2026; sin enlaces (repositorio privado, entornos internos). Sus capturas son
 * del entorno de prueba con datos sintéticos. Ver docs/content/pendientes-validacion.md.
 *
 * Estados con evidencia:
 * - RONP Dev Studio: este repositorio (P000–P007), vista previa privada; sin publicación pública.
 * - RONP Agent Center: sus registros de despliegue; en uso interno, en desarrollo.
 * - RONP Gym: su repositorio (fase «Fundación técnica»): API Spring Boot, SPA React y vistas de
 *   demostración con datos simulados; no desplegado.
 * - RONP Digital Task App: su repositorio (README y avance.json): API, app móvil y web completas,
 *   en uso interno y demo en la red privada; su certificación dice «no apto» para producción.
 *   Sin enlaces: el repositorio es privado y las direcciones de la demo son internas.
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
          caseStudy: 'available',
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
          mediaIds: ['ac-proto-atlas', 'ac-proto-coordination'],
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
          mediaIds: ['gym-proto-admin', 'gym-proto-booking'],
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
        {
          id: 'ronp-digital-task-app',
          slug: 'ronp-digital-task-app',
          name: 'RONP Digital Task App',
          shortDescription: {
            es: 'Aplicación móvil de tareas personales con API segura propia, también disponible en el navegador.',
            en: 'Personal task mobile app with its own secure API, also available in the browser.',
          },
          description: {
            es: 'Proyecto completo de punta a punta: API REST en Spring Boot con Spring Security y JWT, contraseñas con BCrypt, base MariaDB con migraciones Flyway y una app en Expo / React Native para iOS, Android y web. Cada usuario solo accede a sus propias tareas y la sesión se guarda en el almacenamiento seguro del dispositivo.',
            en: 'An end-to-end project: a Spring Boot REST API with Spring Security and JWT, BCrypt passwords, a MariaDB database with Flyway migrations and an Expo / React Native app for iOS, Android and the web. Each user can only access their own tasks, and the session is kept in the device secure storage.',
          },
          valueProposition: {
            es: 'Seguridad y arquitectura completas en una aplicación sencilla.',
            en: 'Complete security and architecture in a simple app.',
          },
          categoryIds: ['mobile-applications', 'web-applications'],
          productType: 'mobileApp',
          familyId: 'own-products',
          developmentStatus: 'inDevelopment',
          statusNote: {
            es: 'API, app móvil y web completas; verificación para producción en curso (aún no apta).',
            en: 'API, mobile and web app complete; production verification in progress (not yet ready).',
          },
          deploymentStatus: 'internalUse',
          publicationStatus: 'inReview',
          visibility: 'public',
          // Colores del ícono de la app (R con degradado rojo → violeta sobre #1E033C).
          branding: {
            gradient: ['#F0063C', '#A010D8'],
            accent: '#E600E6',
            surface: '#1E033C',
            logo: null,
            monogram: 'TA',
          },
          mediaIds: ['ta-mobile-tasks', 'ta-sign-in'],
          highlightTechnologyIds: [
            'react-native',
            'typescript',
            'java',
            'spring-boot',
            'spring-security',
            'mariadb',
          ],
          featured: true,
          featuredOrder: 4,
          displayOrder: 4,
          links: [],
          caseStudy: 'inPreparation',
          tags: ['tareas', 'tasks', 'expo', 'jwt', 'móvil', 'mobile', 'to-do'],
          verification: 'pending',
          visible: true,
        },
        {
          id: 'unbroken-qr-commerce',
          slug: 'unbroken-qr-commerce',
          name: 'UNBROKEN QR Commerce',
          shortDescription: {
            es: 'Portal administrativo y venta de productos mediante códigos QR para la marca UNBROKEN.',
            en: 'Admin portal and QR-code product sales for the UNBROKEN brand.',
          },
          description: {
            es: 'Plataforma desarrollada para un cliente: productos e inventario, afiliados con importación desde Excel, generación de códigos QR y etiquetas, compra desde el móvil, órdenes, caja, entregas, reportes y comprobantes. API Spring Boot con arquitectura hexagonal en un monolito modular, PostgreSQL con migraciones Flyway y portales en React. Autenticación con segundo factor, roles y permisos. Los pagos son simulados mientras se valida la integración con la pasarela de pagos.',
            en: 'A platform built for a client: products and inventory, members with Excel import, QR code and label generation, mobile checkout, orders, cash desk, deliveries, reports and receipts. A Spring Boot API with hexagonal architecture in a modular monolith, PostgreSQL with Flyway migrations and React portals. Authentication with a second factor, roles and permissions. Payments are simulated while the payment gateway integration is being validated.',
          },
          valueProposition: {
            es: 'Del código QR a la venta registrada, con control de inventario y caja.',
            en: 'From QR code to recorded sale, with inventory and cash control.',
          },
          categoryIds: ['digital-commerce', 'web-applications'],
          productType: 'webPlatform',
          familyId: 'client-projects',
          developmentStatus: 'inDevelopment',
          statusNote: {
            es: 'Cierre funcional en curso, en un entorno interno de prueba sin datos reales; aún no apto para operaciones comerciales.',
            en: 'Functional close-out in progress, in an internal test environment with no real data; not yet ready for commercial operations.',
          },
          deploymentStatus: 'staging',
          publicationStatus: 'inReview',
          visibility: 'public',
          // Marca del cliente: plateado sobre medallón #111111 (sin recolorear).
          branding: {
            gradient: ['#E2E6EA', '#565D67'],
            accent: '#C6CBD2',
            surface: '#111111',
            logo: null,
            monogram: 'UB',
          },
          mediaIds: ['ub-dashboard', 'ub-products', 'ub-mobile-checkout'],
          highlightTechnologyIds: ['react', 'typescript', 'java', 'spring-boot', 'postgresql', 'hexagonal'],
          featured: true,
          featuredOrder: 5,
          displayOrder: 5,
          links: [],
          caseStudy: 'inPreparation',
          tags: [
            'qr',
            'comercio',
            'commerce',
            'inventario',
            'inventory',
            'afiliados',
            'checkout',
            'cliente',
            'client',
          ],
          verification: 'pending',
          visible: true,
        },
      ];

/** Proyectos aprobados por el propietario (verification: 'verified'). Hoy, ninguno. */
const VERIFIED_PROJECTS: readonly Project[] = [];

export const PROJECTS: readonly Project[] = [...VERIFIED_PROJECTS, ...PENDING_PROJECTS];
