import type {
  ArchitectureEdge,
  ArchitectureNode,
  EvidenceNote,
  ProjectCaseStudy,
} from '../types/caseStudy.types';

/**
 * Caso de estudio de RONP Dev Studio (P008): el primero, y la referencia del motor reutilizable.
 * Fuente única: ESTE repositorio (código, ADR 0001–0007, CHANGELOG, informes P002–P007 y sus
 * mediciones). Nada se deduce ni se completa: lo previsto se marca como previsto.
 * Todo `pending` hasta la aprobación del propietario; en una publicación pública este módulo no se
 * carga (ver caseStudies.ts).
 */

const p = { verification: 'pending', visible: true } as const;

const fromTests = (es: string, en: string): EvidenceNote => ({ kind: 'tests', text: { es, en } });
const fromRepo = (es: string, en: string): EvidenceNote => ({ kind: 'repository', text: { es, en } });
const fromDocs = (es: string, en: string): EvidenceNote => ({ kind: 'documentation', text: { es, en } });

const same = (name: string) => ({ es: name, en: name });

/* ── Nodos ──────────────────────────────────────────────────────────────────────────── */

const NODES: readonly ArchitectureNode[] = [
  // Contexto
  {
    id: 'visitor',
    name: { es: 'Visitante', en: 'Visitor' },
    nodeType: 'person',
    levels: ['context', 'containers', 'components'],
    description: {
      es: 'Persona que recorre el portafolio desde un navegador de escritorio o móvil.',
      en: 'A person browsing the portfolio from a desktop or mobile browser.',
    },
    responsibility: {
      es: 'Explora el perfil, las tecnologías y los proyectos.',
      en: 'Explores the profile, technologies and projects.',
    },
    technologyIds: [],
    implementationStatus: 'implemented',
    evidence: fromRepo('Rutas públicas de P003–P007.', 'Public routes from P003–P007.'),
    ...p,
  },
  {
    id: 'author',
    name: { es: 'Autor (Ronald Peña)', en: 'Author (Ronald Peña)' },
    nodeType: 'person',
    levels: ['context'],
    description: {
      es: 'Diseña y desarrolla el portafolio, con Claude Code como agente implementador y Codex como auditor.',
      en: 'Designs and builds the portfolio, with Claude Code as implementing agent and Codex as auditor.',
    },
    responsibility: {
      es: 'Define el alcance de cada etapa, aprueba el contenido y publica los cambios.',
      en: 'Defines each stage scope, approves content and publishes changes.',
    },
    technologyIds: ['git', 'claude-code'],
    implementationStatus: 'implemented',
    evidence: fromRepo('Historial de commits y prompts P000–P008.', 'Commit history and prompts P000–P008.'),
    ...p,
  },
  {
    id: 'system',
    name: same('RONP Dev Studio'),
    nodeType: 'system',
    levels: ['context'],
    description: {
      es: 'Plataforma profesional: portafolio web con API propia.',
      en: 'Professional platform: web portfolio with its own API.',
    },
    responsibility: {
      es: 'Presentar perfil, tecnologías, proyectos y casos de estudio en español e inglés.',
      en: 'Present profile, technologies, projects and case studies in Spanish and English.',
    },
    technologyIds: ['react', 'typescript', 'java', 'spring-boot'],
    implementationStatus: 'implemented',
    evidence: fromRepo(
      'Monorepo frontend/ + backend/ (ADR-0001).',
      'frontend/ + backend/ monorepo (ADR-0001).',
    ),
    decisionIds: ['adr-0001'],
    ...p,
  },
  {
    id: 'github',
    name: same('GitHub · GitHub Actions'),
    nodeType: 'externalSystem',
    levels: ['context', 'containers'],
    description: {
      es: 'Repositorio del código e integración continua.',
      en: 'Code repository and continuous integration.',
    },
    responsibility: {
      es: 'Compilar, analizar y probar cada cambio del frontend y del backend; Dependabot propone actualizaciones.',
      en: 'Build, lint and test every frontend and backend change; Dependabot proposes updates.',
    },
    technologyIds: ['github', 'github-actions'],
    implementationStatus: 'implemented',
    evidence: fromRepo(
      '.github/workflows/ci.yml y dependabot.yml.',
      '.github/workflows/ci.yml and dependabot.yml.',
    ),
    ...p,
  },
  {
    id: 'administrator',
    name: { es: 'Administrador', en: 'Administrator' },
    nodeType: 'person',
    levels: ['context', 'containers'],
    description: {
      es: 'Gestionará el contenido desde un panel propio.',
      en: 'Will manage content from a dedicated panel.',
    },
    responsibility: {
      es: 'Publicar y actualizar perfil, proyectos y casos de estudio (P013–P015).',
      en: 'Publish and update profile, projects and case studies (P013–P015).',
    },
    technologyIds: [],
    implementationStatus: 'planned',
    evidence: fromDocs('Plan de etapas y ADR-0006.', 'Stage plan and ADR-0006.'),
    decisionIds: ['adr-0006'],
    ...p,
  },

  // Contenedores
  {
    id: 'spa',
    name: { es: 'Aplicación web (SPA)', en: 'Web application (SPA)' },
    nodeType: 'webApp',
    levels: ['containers', 'components'],
    description: {
      es: 'Aplicación React de una sola página, con rutas por idioma y carga diferida por sección.',
      en: 'Single-page React application with per-language routes and per-section lazy loading.',
    },
    responsibility: {
      es: 'Interfaz completa del portafolio: navegación, contenido, temas, idiomas y accesibilidad.',
      en: 'The whole portfolio interface: navigation, content, themes, languages and accessibility.',
    },
    pattern: { es: 'Módulos por funcionalidad (features)', en: 'Feature modules' },
    technologyIds: ['react', 'typescript', 'vite', 'react-router', 'html', 'css', 'design-systems'],
    inputs: [{ es: 'Navegación del visitante', en: 'Visitor navigation' }],
    outputs: [{ es: 'Peticiones REST de mismo origen', en: 'Same-origin REST requests' }],
    securityNotes: [
      {
        es: 'Contenido pendiente de autorización excluido del paquete público al compilar.',
        en: 'Content pending authorisation excluded from the public bundle at build time.',
      },
      {
        es: 'Script anti-destello de tema en archivo propio, compatible con una CSP estricta.',
        en: 'Theme anti-flash script in its own file, compatible with a strict CSP.',
      },
    ],
    decisionIds: ['adr-0007', 'd-02'],
    implementationStatus: 'tested',
    evidence: fromTests('154 pruebas de frontend (Vitest + axe).', '154 frontend tests (Vitest + axe).'),
    ...p,
  },
  {
    id: 'api',
    name: { es: 'API REST', en: 'REST API' },
    nodeType: 'api',
    levels: ['containers', 'components'],
    description: {
      es: 'Monolito modular en Spring Boot con arquitectura hexagonal pragmática.',
      en: 'Spring Boot modular monolith with pragmatic hexagonal architecture.',
    },
    responsibility: {
      es: 'Casos de uso y servicios de aplicación; hoy expone la configuración pública del sitio.',
      en: 'Use cases and application services; today it exposes the public site settings.',
    },
    pattern: { es: 'Monolito modular · hexagonal', en: 'Modular monolith · hexagonal' },
    technologyIds: [
      'java',
      'spring-boot',
      'spring-security',
      'maven',
      'rest-apis',
      'hexagonal',
      'modular-monolith',
    ],
    inputs: [{ es: 'Peticiones REST (JSON)', en: 'REST requests (JSON)' }],
    outputs: [
      { es: 'Respuestas JSON y errores Problem Details', en: 'JSON responses and Problem Details errors' },
    ],
    securityNotes: [
      {
        es: 'Todo cerrado salvo una lista blanca explícita de lecturas públicas.',
        en: 'Everything closed except an explicit allow-list of public reads.',
      },
      { es: 'Protección CSRF del patrón SPA.', en: 'SPA-pattern CSRF protection.' },
    ],
    decisionIds: ['adr-0003', 'adr-0005'],
    implementationStatus: 'tested',
    evidence: fromTests(
      '20 pruebas de backend, incluidas 7 reglas de arquitectura (ArchUnit).',
      '20 backend tests, including 7 architecture rules (ArchUnit).',
    ),
    ...p,
  },
  {
    id: 'proxy',
    name: { es: 'Proxy inverso', en: 'Reverse proxy' },
    nodeType: 'proxy',
    levels: ['containers'],
    description: {
      es: 'Servirá la aplicación y la API bajo un mismo origen con HTTPS.',
      en: 'Will serve the application and the API under one origin over HTTPS.',
    },
    responsibility: {
      es: 'Terminación TLS, archivos estáticos y reenvío de /api a la API.',
      en: 'TLS termination, static files and forwarding /api to the API.',
    },
    technologyIds: ['nginx'],
    implementationStatus: 'planned',
    evidence: fromDocs(
      'Plantilla de configuración en infrastructure/ (sin desplegar; despliegue en P017).',
      'Configuration template in infrastructure/ (not deployed; deployment in P017).',
    ),
    decisionIds: ['adr-0006'],
    ...p,
  },
  {
    id: 'database',
    name: same('PostgreSQL'),
    nodeType: 'database',
    levels: ['containers', 'components'],
    description: {
      es: 'Persistencia del contenido administrable.',
      en: 'Persistence for administrable content.',
    },
    responsibility: {
      es: 'Guardar perfil, proyectos y casos de estudio con migraciones versionadas.',
      en: 'Store profile, projects and case studies with versioned migrations.',
    },
    technologyIds: ['postgresql', 'flyway'],
    implementationStatus: 'planned',
    evidence: fromDocs('ADR-0004: la persistencia entra en P012.', 'ADR-0004: persistence arrives in P012.'),
    decisionIds: ['adr-0004'],
    ...p,
  },

  // Componentes de la SPA
  {
    id: 'spa-router',
    parentId: 'spa',
    name: { es: 'Enrutador y diseño', en: 'Router and layout' },
    nodeType: 'module',
    levels: ['components'],
    description: {
      es: 'Árbol de rutas por idioma (/ y /en), diseño público y límite de errores por página.',
      en: 'Per-language route tree (/ and /en), public layout and per-page error boundary.',
    },
    responsibility: {
      es: 'Cargar cada sección bajo demanda y restaurar el desplazamiento al volver atrás.',
      en: 'Load each section on demand and restore scrolling on back navigation.',
    },
    technologyIds: ['react-router'],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas de navegación y de 404.', 'Navigation and 404 tests.'),
    ...p,
  },
  {
    id: 'spa-features',
    parentId: 'spa',
    name: { es: 'Páginas de funcionalidad', en: 'Feature pages' },
    nodeType: 'module',
    levels: ['components'],
    description: {
      es: 'Portada, Sobre mí, Skills (Technology Universe), Proyectos y casos de estudio.',
      en: 'Home, About, Skills (Technology Universe), Projects and case studies.',
    },
    responsibility: {
      es: 'Componer cada experiencia a partir de contenido estructurado.',
      en: 'Compose each experience from structured content.',
    },
    pattern: { es: 'Módulos por funcionalidad', en: 'Feature modules' },
    technologyIds: ['react', 'typescript'],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas por página (P004–P008).', 'Per-page tests (P004–P008).'),
    ...p,
  },
  {
    id: 'spa-design-system',
    parentId: 'spa',
    name: { es: 'Sistema de diseño', en: 'Design system' },
    nodeType: 'library',
    levels: ['components'],
    description: {
      es: 'Tokens generados (Deep Ocean / Light Ocean), componentes base y patrones de movimiento.',
      en: 'Generated tokens (Deep Ocean / Light Ocean), base components and motion patterns.',
    },
    responsibility: {
      es: 'Coherencia visual, contraste verificado y temas claro y oscuro sin destello.',
      en: 'Visual consistency, verified contrast and flash-free light and dark themes.',
    },
    technologyIds: ['design-systems', 'ui-design', 'css'],
    implementationStatus: 'tested',
    evidence: fromRepo(
      'Comprobación de tokens en cada build (tokens:check).',
      'Token check on every build (tokens:check).',
    ),
    ...p,
  },
  {
    id: 'spa-i18n',
    parentId: 'spa',
    name: { es: 'Internacionalización', en: 'Internationalisation' },
    nodeType: 'library',
    levels: ['components'],
    description: {
      es: 'Diccionarios tipados propios en español e inglés; el idioma vive en la URL.',
      en: 'Own typed dictionaries in Spanish and English; the language lives in the URL.',
    },
    responsibility: {
      es: 'Textos de interfaz y contenido en el idioma activo, sin claves faltantes (lo impide el tipo).',
      en: 'Interface and content text in the active language, with no missing keys (enforced by type).',
    },
    technologyIds: ['typescript'],
    decisionIds: ['adr-0007'],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas de cambio de idioma.', 'Language switch tests.'),
    ...p,
  },
  {
    id: 'spa-content',
    parentId: 'spa',
    name: { es: 'Proveedores de contenido', en: 'Content providers' },
    nodeType: 'port',
    levels: ['components'],
    description: {
      es: 'Contrato único de acceso al contenido: hoy local, en P012 la API, sin reescribir pantallas.',
      en: 'Single content access contract: local today, the API in P012, without rewriting screens.',
    },
    responsibility: {
      es: 'Aplicar la política de publicación y entregar el contenido resuelto en el idioma activo.',
      en: 'Apply the publication policy and deliver resolved content in the active language.',
    },
    pattern: { es: 'Puerto con origen intercambiable', en: 'Port with swappable source' },
    technologyIds: ['typescript'],
    securityNotes: [
      {
        es: 'Un error de la API se muestra como error: nunca se cae en silencio a datos locales.',
        en: 'An API error is shown as an error: it never silently falls back to local data.',
      },
    ],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas de catálogo, política y errores.', 'Catalog, policy and error tests.'),
    ...p,
  },
  {
    id: 'spa-catalogs',
    parentId: 'spa',
    name: { es: 'Catálogos locales autorizados', en: 'Authorised local catalogs' },
    nodeType: 'module',
    levels: ['components'],
    description: {
      es: 'Perfil, tecnologías (P006), proyectos (P007) y casos de estudio (P008), tipados y validados.',
      en: 'Profile, technologies (P006), projects (P007) and case studies (P008), typed and validated.',
    },
    responsibility: {
      es: 'Fuente única de contenido hasta P012; cada registro lleva su estado de verificación.',
      en: 'Single content source until P012; every record carries its verification status.',
    },
    technologyIds: ['typescript'],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas de integridad de los catálogos.', 'Catalog integrity tests.'),
    ...p,
  },
  {
    id: 'spa-http',
    parentId: 'spa',
    name: { es: 'Cliente HTTP', en: 'HTTP client' },
    nodeType: 'adapter',
    levels: ['components'],
    description: {
      es: 'Cliente único de mismo origen con errores tipados.',
      en: 'Single same-origin client with typed errors.',
    },
    responsibility: {
      es: 'Llamar a la API, cancelar peticiones y traducir errores Problem Details.',
      en: 'Call the API, cancel requests and translate Problem Details errors.',
    },
    technologyIds: ['typescript', 'rest-apis'],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas del cliente y de errores de la API.', 'Client and API error tests.'),
    ...p,
  },

  // Componentes de la API (hexagonal)
  {
    id: 'api-security',
    parentId: 'api',
    name: { es: 'Filtros de seguridad', en: 'Security filters' },
    nodeType: 'security',
    levels: ['components'],
    description: {
      es: 'Spring Security: lista blanca de lecturas públicas, CSRF del patrón SPA y cabeceras de seguridad.',
      en: 'Spring Security: public-read allow-list, SPA-pattern CSRF and security headers.',
    },
    responsibility: {
      es: 'Denegar toda ruta no declarada y exigir autenticación en la administración.',
      en: 'Deny every undeclared route and require authentication for administration.',
    },
    pattern: { es: 'Cerrado por defecto', en: 'Closed by default' },
    technologyIds: ['spring-security', 'api-security'],
    securityNotes: [
      { es: 'Rutas no declaradas: denegadas.', en: 'Undeclared routes: denied.' },
      { es: 'Escrituras sin token CSRF: rechazadas.', en: 'Writes without a CSRF token: rejected.' },
      {
        es: 'Sin formulario de inicio de sesión ni usuario generado al arrancar.',
        en: 'No login form and no user generated at start-up.',
      },
    ],
    decisionIds: ['adr-0005'],
    implementationStatus: 'tested',
    evidence: fromTests('ApiSecurityAndContractTest (8 pruebas).', 'ApiSecurityAndContractTest (8 tests).'),
    ...p,
  },
  {
    id: 'api-controller',
    parentId: 'api',
    name: { es: 'Controlador REST', en: 'REST controller' },
    nodeType: 'adapter',
    levels: ['components'],
    description: {
      es: 'Adaptador de entrada web de la configuración pública.',
      en: 'Web input adapter for the public settings.',
    },
    responsibility: {
      es: 'Traducir HTTP ↔ caso de uso y fijar el contrato JSON y la caché de la respuesta.',
      en: 'Translate HTTP ↔ use case and set the JSON contract and response caching.',
    },
    pattern: { es: 'Adaptador de entrada', en: 'Input adapter' },
    technologyIds: ['spring-boot', 'rest-apis', 'api-design'],
    implementationStatus: 'tested',
    evidence: fromTests('Contrato y caché verificados por prueba.', 'Contract and caching verified by test.'),
    ...p,
  },
  {
    id: 'api-usecase',
    parentId: 'api',
    name: { es: 'Caso de uso', en: 'Use case' },
    nodeType: 'useCase',
    levels: ['components'],
    description: {
      es: 'Obtener la configuración pública (Java puro, sin Spring).',
      en: 'Get public settings (plain Java, no Spring).',
    },
    responsibility: {
      es: 'Orquestar la consulta y validar el modelo de dominio.',
      en: 'Orchestrate the query and validate the domain model.',
    },
    pattern: { es: 'El caso de uso es el puerto de entrada', en: 'The use case is the input port' },
    technologyIds: ['java', 'hexagonal'],
    decisionIds: ['adr-0003'],
    implementationStatus: 'tested',
    evidence: fromTests('Prueba unitaria del caso de uso.', 'Use case unit test.'),
    ...p,
  },
  {
    id: 'api-domain',
    parentId: 'api',
    name: { es: 'Modelo de dominio', en: 'Domain model' },
    nodeType: 'domain',
    levels: ['components'],
    description: {
      es: 'Configuración pública del sitio con sus invariantes.',
      en: 'Public site settings with their invariants.',
    },
    responsibility: {
      es: 'Rechazar configuraciones inválidas antes de que salgan de la API.',
      en: 'Reject invalid settings before they leave the API.',
    },
    technologyIds: ['java'],
    implementationStatus: 'tested',
    evidence: fromTests('Pruebas unitarias del dominio.', 'Domain unit tests.'),
    ...p,
  },
  {
    id: 'api-port',
    parentId: 'api',
    name: { es: 'Puerto de salida', en: 'Output port' },
    nodeType: 'port',
    levels: ['components'],
    description: {
      es: 'Contrato del origen de la configuración pública.',
      en: 'Contract for the public settings source.',
    },
    responsibility: {
      es: 'Permitir cambiar configuración externa por base de datos sin tocar el caso de uso.',
      en: 'Allow swapping external configuration for a database without touching the use case.',
    },
    pattern: { es: 'Puerto de salida reemplazable', en: 'Replaceable output port' },
    technologyIds: ['java', 'hexagonal'],
    decisionIds: ['adr-0003', 'adr-0004'],
    implementationStatus: 'implemented',
    evidence: fromRepo(
      'Interfaz del puerto en application/port/out.',
      'Port interface in application/port/out.',
    ),
    ...p,
  },
  {
    id: 'api-config-adapter',
    parentId: 'api',
    name: { es: 'Adaptador de configuración', en: 'Configuration adapter' },
    nodeType: 'adapter',
    levels: ['components'],
    description: {
      es: 'Lee la configuración pública de la configuración externalizada.',
      en: 'Reads public settings from externalised configuration.',
    },
    responsibility: {
      es: 'Implementar el puerto de salida mientras no existe persistencia.',
      en: 'Implement the output port while there is no persistence.',
    },
    pattern: { es: 'Adaptador de salida', en: 'Output adapter' },
    technologyIds: ['spring-boot'],
    decisionIds: ['adr-0004'],
    implementationStatus: 'tested',
    evidence: fromTests('Cubierto por la prueba de contrato.', 'Covered by the contract test.'),
    ...p,
  },
  {
    id: 'api-errors',
    parentId: 'api',
    name: { es: 'Errores y trazabilidad', en: 'Errors and traceability' },
    nodeType: 'module',
    levels: ['components'],
    description: {
      es: 'Errores Problem Details con identificador de solicitud.',
      en: 'Problem Details errors with a request id.',
    },
    responsibility: {
      es: 'Responder errores homogéneos sin detalles internos y aceptar solo identificadores seguros.',
      en: 'Return uniform errors without internal details and accept only safe request ids.',
    },
    technologyIds: ['spring-boot', 'api-design'],
    implementationStatus: 'tested',
    evidence: fromTests(
      'Pruebas de Problem Details y del id de solicitud.',
      'Problem Details and request id tests.',
    ),
    ...p,
  },
  {
    id: 'api-persistence',
    parentId: 'api',
    name: { es: 'Adaptador de persistencia', en: 'Persistence adapter' },
    nodeType: 'adapter',
    levels: ['components'],
    description: {
      es: 'Implementará los puertos de salida sobre PostgreSQL.',
      en: 'Will implement the output ports on PostgreSQL.',
    },
    responsibility: {
      es: 'Acceso a datos con migraciones versionadas (P012).',
      en: 'Data access with versioned migrations (P012).',
    },
    technologyIds: ['postgresql', 'flyway'],
    decisionIds: ['adr-0004'],
    implementationStatus: 'planned',
    evidence: fromDocs('ADR-0004.', 'ADR-0004.'),
    ...p,
  },
];

/* ── Conexiones ─────────────────────────────────────────────────────────────────────── */

const edge = (
  id: string,
  sourceId: string,
  targetId: string,
  relationship: ArchitectureEdge['relationship'],
  description: { es: string; en: string },
  implementationStatus: ArchitectureEdge['implementationStatus'] = 'implemented',
  protocol?: string,
): ArchitectureEdge => ({
  id,
  sourceId,
  targetId,
  relationship,
  direction: 'oneWay',
  description,
  implementationStatus,
  ...(protocol ? { protocol } : {}),
  ...p,
});

const EDGES: readonly ArchitectureEdge[] = [
  // Contexto
  edge(
    'visitor-system',
    'visitor',
    'system',
    'http',
    { es: 'Navega el portafolio.', en: 'Browses the portfolio.' },
    'implemented',
    'HTTPS',
  ),
  edge(
    'author-github',
    'author',
    'github',
    'build',
    { es: 'Publica cambios en ramas.', en: 'Pushes changes to branches.' },
    'implemented',
    'Git',
  ),
  edge('github-system', 'github', 'system', 'build', {
    es: 'Compila y prueba cada cambio (sin despliegue automático).',
    en: 'Builds and tests every change (no automatic deployment).',
  }),
  edge(
    'admin-system',
    'administrator',
    'system',
    'authentication',
    { es: 'Gestionará el contenido.', en: 'Will manage content.' },
    'planned',
    'HTTPS',
  ),

  // Contenedores
  edge(
    'visitor-spa',
    'visitor',
    'spa',
    'http',
    { es: 'Carga la aplicación en el navegador.', en: 'Loads the application in the browser.' },
    'implemented',
    'HTTPS',
  ),
  edge(
    'visitor-proxy',
    'visitor',
    'proxy',
    'http',
    { es: 'Entrada pública prevista con el despliegue.', en: 'Planned public entry with deployment.' },
    'planned',
    'HTTPS',
  ),
  edge(
    'proxy-spa',
    'proxy',
    'spa',
    'http',
    { es: 'Servirá los archivos estáticos.', en: 'Will serve the static files.' },
    'planned',
  ),
  edge(
    'proxy-api',
    'proxy',
    'api',
    'http',
    { es: 'Reenviará /api a la API.', en: 'Will forward /api to the API.' },
    'planned',
  ),
  edge(
    'spa-api',
    'spa',
    'api',
    'rest',
    { es: 'Consulta la API en el mismo origen.', en: 'Queries the API on the same origin.' },
    'tested',
    'REST · JSON',
  ),
  edge(
    'api-database',
    'api',
    'database',
    'dataAccess',
    { es: 'Leerá y guardará contenido.', en: 'Will read and store content.' },
    'planned',
    'SQL',
  ),
  edge(
    'admin-spa',
    'administrator',
    'spa',
    'authentication',
    { es: 'Sesión del mismo origen con segundo factor.', en: 'Same-origin session with a second factor.' },
    'planned',
    'HTTPS',
  ),
  edge('github-spa', 'github', 'spa', 'build', {
    es: 'Lint, formato, pruebas y build del frontend.',
    en: 'Frontend lint, format, tests and build.',
  }),
  edge('github-api', 'github', 'api', 'build', {
    es: 'Verificación del backend con Maven.',
    en: 'Backend verification with Maven.',
  }),

  // Componentes
  edge(
    'visitor-router',
    'visitor',
    'spa-router',
    'http',
    { es: 'Abre una ruta del sitio.', en: 'Opens a site route.' },
    'implemented',
    'HTTPS',
  ),
  edge(
    'router-features',
    'spa-router',
    'spa-features',
    'internal',
    { es: 'Monta la página de la ruta (carga diferida).', en: 'Mounts the route page (lazy loaded).' },
    'tested',
  ),
  edge('features-design', 'spa-features', 'spa-design-system', 'dependency', {
    es: 'Usa tokens y componentes base.',
    en: 'Uses tokens and base components.',
  }),
  edge(
    'features-i18n',
    'spa-features',
    'spa-i18n',
    'dependency',
    { es: 'Textos en el idioma activo.', en: 'Text in the active language.' },
    'tested',
  ),
  edge(
    'features-content',
    'spa-features',
    'spa-content',
    'internal',
    { es: 'Pide el contenido de la página.', en: 'Requests the page content.' },
    'tested',
  ),
  edge(
    'content-catalogs',
    'spa-content',
    'spa-catalogs',
    'dataAccess',
    {
      es: 'Lee los catálogos y aplica la política de publicación.',
      en: 'Reads catalogs and applies the publication policy.',
    },
    'tested',
  ),
  edge(
    'content-http',
    'spa-content',
    'spa-http',
    'internal',
    { es: 'Origen API (configuración pública).', en: 'API source (public settings).' },
    'tested',
  ),
  edge(
    'http-security',
    'spa-http',
    'api-security',
    'rest',
    { es: 'GET de la configuración pública.', en: 'Public settings GET.' },
    'tested',
    'REST · JSON',
  ),
  edge(
    'security-controller',
    'api-security',
    'api-controller',
    'internal',
    { es: 'Solo lecturas de la lista blanca.', en: 'Only allow-listed reads.' },
    'tested',
  ),
  edge(
    'controller-usecase',
    'api-controller',
    'api-usecase',
    'internal',
    { es: 'Invoca el caso de uso.', en: 'Invokes the use case.' },
    'tested',
  ),
  edge(
    'usecase-domain',
    'api-usecase',
    'api-domain',
    'dependency',
    { es: 'Construye y valida el modelo.', en: 'Builds and validates the model.' },
    'tested',
  ),
  edge('usecase-port', 'api-usecase', 'api-port', 'dependency', {
    es: 'Depende del contrato, no del adaptador.',
    en: 'Depends on the contract, not the adapter.',
  }),
  edge(
    'adapter-port',
    'api-config-adapter',
    'api-port',
    'implements',
    { es: 'Implementa el puerto.', en: 'Implements the port.' },
    'tested',
  ),
  edge(
    'security-errors',
    'api-security',
    'api-errors',
    'internal',
    { es: 'Rechazos como Problem Details.', en: 'Rejections as Problem Details.' },
    'tested',
  ),
  edge(
    'controller-errors',
    'api-controller',
    'api-errors',
    'internal',
    { es: 'Errores homogéneos.', en: 'Uniform errors.' },
    'tested',
  ),
  edge(
    'persistence-port',
    'api-persistence',
    'api-port',
    'implements',
    {
      es: 'Implementará los puertos sobre la base de datos.',
      en: 'Will implement the ports on the database.',
    },
    'planned',
  ),
  edge(
    'persistence-database',
    'api-persistence',
    'database',
    'dataAccess',
    { es: 'Acceso a datos.', en: 'Data access.' },
    'planned',
    'SQL',
  ),
];

/* ── Caso de estudio ────────────────────────────────────────────────────────────────── */

export const CASE_STUDY: ProjectCaseStudy = {
  id: 'cs-ronp-dev-studio',
  projectId: 'ronp-dev-studio',
  slug: 'ronp-dev-studio',
  publicationStatus: 'inReview',
  visibility: 'public',
  ...p,
  overview: {
    ownership: 'own',
    purpose: {
      es: 'Presentar el perfil, las tecnologías y los proyectos de Ronald Peña como una plataforma de ingeniería, no como una página estática.',
      en: "Present Ronald Peña's profile, technologies and projects as an engineering platform, not as a static page.",
    },
    audience: [
      { es: 'Reclutadores y empresas', en: 'Recruiters and companies' },
      { es: 'Clientes con un desafío tecnológico', en: 'Clients with a technology challenge' },
      { es: 'Equipos técnicos que evalúan arquitectura', en: 'Technical teams assessing architecture' },
    ],
    scope: {
      es: 'Portafolio bilingüe con portada, perfil, Technology Universe, galería de proyectos y casos de estudio; API propia y, más adelante, persistencia y panel administrativo.',
      en: 'Bilingual portfolio with home, profile, Technology Universe, project gallery and case studies; its own API and, later, persistence and an admin panel.',
    },
    authorRole: {
      es: 'Autor y propietario: define el alcance, revisa y aprueba cada etapa. La implementación se apoya en Claude Code y la auditoría independiente en Codex.',
      en: 'Author and owner: defines scope, reviews and approves each stage. Implementation is supported by Claude Code and independent auditing by Codex.',
    },
    developmentType: {
      es: 'Producto propio desarrollado por etapas (P000–P008)',
      en: 'Own product built in stages (P000–P008)',
    },
    platforms: [
      { es: 'Navegadores de escritorio (Chromium, verificado)', en: 'Desktop browsers (Chromium, verified)' },
      {
        es: 'Navegadores móviles, anchos de 320 a 430 px (verificado en Chromium)',
        en: 'Mobile browsers, 320–430 px widths (verified in Chromium)',
      },
    ],
    startedAt: '2026-12-14',
    lastVerifiedAt: '2026-12-16',
  },
  problemSolution: {
    problem: {
      context: {
        es: 'Un portafolio convencional muestra capturas y listas de tecnologías, pero no permite comprobar cómo se diseña y construye el software.',
        en: 'A conventional portfolio shows screenshots and technology lists, but does not let anyone check how the software is designed and built.',
      },
      need: {
        es: 'Una presentación profesional que haga visible la ingeniería: arquitectura, decisiones, calidad y estado real de cada proyecto.',
        en: 'A professional presence that makes engineering visible: architecture, decisions, quality and the real status of each project.',
      },
      limitations: [
        {
          es: 'El contenido de otros proyectos requiere autorización antes de publicarse.',
          en: 'Other projects’ content requires authorisation before publication.',
        },
        {
          es: 'Sin base de datos hasta P012: el contenido vive en el repositorio.',
          en: 'No database until P012: content lives in the repository.',
        },
        {
          es: 'Servidor propio sin GPU como entorno de verificación.',
          en: 'An own server without a GPU as the verification environment.',
        },
      ],
      requirements: [
        {
          es: 'Bilingüe (español e inglés) y con temas claro y oscuro equivalentes.',
          en: 'Bilingual (Spanish and English) with equivalent light and dark themes.',
        },
        {
          es: 'Accesible (objetivo WCAG 2.2 AA) y respetuoso del movimiento reducido.',
          en: 'Accessible (WCAG 2.2 AA target) and respectful of reduced motion.',
        },
        {
          es: 'Nada pendiente de aprobación en una publicación pública.',
          en: 'Nothing pending approval in a public release.',
        },
      ],
      objectives: [
        {
          es: 'Mostrar el estado real de cada proyecto, sin cifras inventadas.',
          en: 'Show the real status of each project, with no invented figures.',
        },
        {
          es: 'Pasar de contenido local a una API sin reescribir pantallas.',
          en: 'Move from local content to an API without rewriting screens.',
        },
      ],
    },
    solution: {
      approach: {
        es: 'Construir el portafolio como un producto: sistema de diseño propio, contenido estructurado con estados de verificación y etapas pequeñas con pruebas y evidencias.',
        en: 'Build the portfolio as a product: its own design system, structured content with verification states and small stages with tests and evidence.',
      },
      architecture: {
        es: 'SPA en React + TypeScript + Vite y API en Spring Boot con arquitectura hexagonal pragmática, en un monorepo con integración continua.',
        en: 'A React + TypeScript + Vite SPA and a Spring Boot API with pragmatic hexagonal architecture, in a monorepo with continuous integration.',
      },
      highlights: [
        {
          es: 'Technology Universe, galería de proyectos y este explorador de arquitectura, sobre datos y no sobre dibujos.',
          en: 'Technology Universe, project gallery and this architecture explorer, built on data rather than drawings.',
        },
        {
          es: 'Política de publicación común: pendiente, verificado, solo desarrollo, no publicable.',
          en: 'A shared publication policy: pending, verified, development only, unpublishable.',
        },
      ],
      expectedBenefits: [
        {
          es: 'Que un visitante técnico pueda evaluar la arquitectura sin pedir acceso al código.',
          en: 'A technical visitor can assess the architecture without requesting code access.',
        },
        {
          es: 'Agregar proyectos y casos de estudio sin escribir páginas nuevas.',
          en: 'Add projects and case studies without writing new pages.',
        },
      ],
      differentiators: [
        {
          es: 'Contenido privado excluido del paquete al compilar, no oculto con CSS.',
          en: 'Private content excluded from the bundle at build time, not hidden with CSS.',
        },
        {
          es: 'Reglas de arquitectura comprobadas en cada build del backend.',
          en: 'Architecture rules checked on every backend build.',
        },
      ],
    },
  },
  featureCategories: [
    { id: 'experience', name: { es: 'Experiencia', en: 'Experience' }, ...p },
    { id: 'exploration', name: { es: 'Exploración técnica', en: 'Technical exploration' }, ...p },
    { id: 'platform', name: { es: 'Plataforma', en: 'Platform' }, ...p },
    { id: 'backend', name: { es: 'API y seguridad', en: 'API and security' }, ...p },
    { id: 'roadmap', name: { es: 'Próximas etapas', en: 'Next stages' }, ...p },
  ],
  features: [
    {
      id: 'home',
      categoryId: 'experience',
      name: { es: 'Portada y presentación profesional', en: 'Home and professional presentation' },
      description: {
        es: 'Hero con identidad de marca, presentación, principios de ingeniería y proyectos destacados.',
        en: 'Brand-identity hero, introduction, engineering principles and featured projects.',
      },
      module: 'features/home',
      icon: 'layout',
      status: 'tested',
      dependsOn: ['design-system', 'i18n'],
      mediaIds: ['rds-home-dark', 'rds-home-light'],
      expectedBenefit: {
        es: 'Primera impresión clara de quién es el autor y qué construye.',
        en: 'A clear first impression of who the author is and what they build.',
      },
      evidence: fromTests('Pruebas de la portada y capturas de P004.', 'Home tests and P004 captures.'),
      ...p,
    },
    {
      id: 'about',
      categoryId: 'experience',
      name: { es: 'Sobre mí y Professional DNA', en: 'About and Professional DNA' },
      description: {
        es: 'Perfil, trayectoria y enfoque profesional con contenido verificable.',
        en: 'Profile, path and professional approach with verifiable content.',
      },
      module: 'features/about',
      icon: 'user',
      status: 'tested',
      dependsOn: ['design-system', 'i18n'],
      mediaIds: ['rds-about'],
      expectedBenefit: {
        es: 'Contexto profesional sin afirmaciones sin respaldo.',
        en: 'Professional context without unsupported claims.',
      },
      evidence: fromTests('Pruebas de P005.', 'P005 tests.'),
      ...p,
    },
    {
      id: 'technology-universe',
      categoryId: 'exploration',
      name: same('RONP Technology Universe'),
      description: {
        es: 'Mapa interactivo de tecnologías con su estado real de conocimiento y su uso por proyecto.',
        en: 'Interactive technology map with real knowledge status and per-project usage.',
      },
      module: 'features/skills',
      icon: 'orbit',
      status: 'tested',
      dependsOn: ['design-system', 'i18n'],
      mediaIds: ['rds-skills-universe'],
      expectedBenefit: {
        es: 'Ver qué tecnologías se usan y dónde, sin niveles inventados.',
        en: 'See which technologies are used and where, with no invented levels.',
      },
      evidence: fromTests(
        'Pruebas y verificación en navegador de P006.',
        'P006 tests and browser verification.',
      ),
      ...p,
    },
    {
      id: 'showcase',
      categoryId: 'exploration',
      name: same('RONP Project Showcase'),
      description: {
        es: 'Galería con buscador, filtros combinados, vista Ecosystem, matriz de tecnologías y vista previa.',
        en: 'Gallery with search, combined filters, Ecosystem view, technology matrix and preview.',
      },
      module: 'features/projects',
      icon: 'grid',
      status: 'tested',
      dependsOn: ['technology-universe'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Encontrar proyectos por tecnología, categoría o estado.',
        en: 'Find projects by technology, category or status.',
      },
      evidence: fromTests(
        '33 pruebas y 35 comprobaciones en navegador de P007.',
        '33 tests and 35 browser checks from P007.',
      ),
      ...p,
    },
    {
      id: 'case-studies',
      categoryId: 'exploration',
      name: same('RONP Project Intelligence'),
      description: {
        es: 'Casos de estudio con explorador de arquitectura, flujos, decisiones y evidencias.',
        en: 'Case studies with architecture explorer, flows, decisions and evidence.',
      },
      module: 'features/projects/detail',
      icon: 'network',
      status: 'pendingValidation',
      dependsOn: ['showcase'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Comprender la ingeniería detrás de cada solución.',
        en: 'Understand the engineering behind each solution.',
      },
      evidence: fromTests(
        'Pruebas de P008; pendiente de aprobación del propietario.',
        'P008 tests; pending owner approval.',
      ),
      ...p,
    },
    {
      id: 'i18n',
      categoryId: 'platform',
      name: { es: 'Español e inglés', en: 'Spanish and English' },
      description: {
        es: 'Idioma en la URL, diccionarios tipados y preferencia persistente.',
        en: 'Language in the URL, typed dictionaries and persistent preference.',
      },
      module: 'i18n',
      icon: 'languages',
      status: 'tested',
      dependsOn: [],
      mediaIds: [],
      expectedBenefit: {
        es: 'Alcance para visitantes de habla hispana e inglesa.',
        en: 'Reach for Spanish- and English-speaking visitors.',
      },
      ...p,
    },
    {
      id: 'design-system',
      categoryId: 'platform',
      name: { es: 'Sistema de diseño Deep Ocean', en: 'Deep Ocean design system' },
      description: {
        es: 'Tokens de tres niveles, temas claro y oscuro sin destello y componentes base.',
        en: 'Three-tier tokens, flash-free light and dark themes and base components.',
      },
      module: 'styles · components/ui',
      icon: 'palette',
      status: 'tested',
      dependsOn: [],
      mediaIds: [],
      expectedBenefit: {
        es: 'Coherencia visual y contraste verificado.',
        en: 'Visual consistency and verified contrast.',
      },
      ...p,
    },
    {
      id: 'accessibility',
      categoryId: 'platform',
      name: { es: 'Accesibilidad', en: 'Accessibility' },
      description: {
        es: 'Navegación por teclado, foco visible, análisis axe en las pruebas y movimiento reducido.',
        en: 'Keyboard navigation, visible focus, axe analysis in tests and reduced motion.',
      },
      module: 'transversal',
      icon: 'accessibility',
      status: 'tested',
      dependsOn: ['design-system'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Uso sin barreras (objetivo WCAG 2.2 AA; sin declarar conformidad total).',
        en: 'Barrier-free use (WCAG 2.2 AA target; full conformance not claimed).',
      },
      ...p,
    },
    {
      id: 'ci',
      categoryId: 'platform',
      name: { es: 'Integración continua', en: 'Continuous integration' },
      description: {
        es: 'Auditoría de dependencias, lint, formato, pruebas y build del frontend; verificación Maven del backend.',
        en: 'Dependency audit, lint, format, tests and frontend build; Maven verification of the backend.',
      },
      module: '.github/workflows',
      icon: 'workflow',
      status: 'implemented',
      dependsOn: [],
      mediaIds: [],
      expectedBenefit: {
        es: 'Cada cambio se comprueba igual, sin depender de una máquina.',
        en: 'Every change is checked the same way, independently of any machine.',
      },
      ...p,
    },
    {
      id: 'public-settings',
      categoryId: 'backend',
      name: { es: 'API de configuración pública', en: 'Public settings API' },
      description: {
        es: 'Primer módulo hexagonal de la API, con contrato JSON y caché verificados.',
        en: 'First hexagonal API module, with verified JSON contract and caching.',
      },
      module: 'backend · modules/settings',
      icon: 'server',
      status: 'tested',
      dependsOn: [],
      mediaIds: [],
      expectedBenefit: {
        es: 'Base para los módulos de contenido de P012.',
        en: 'Foundation for the P012 content modules.',
      },
      ...p,
    },
    {
      id: 'closed-security',
      categoryId: 'backend',
      name: { es: 'Seguridad cerrada por defecto', en: 'Closed-by-default security' },
      description: {
        es: 'Lista blanca de lecturas públicas, administración autenticada, CSRF y cabeceras de seguridad.',
        en: 'Public-read allow-list, authenticated administration, CSRF and security headers.',
      },
      module: 'backend · shared/security',
      icon: 'shield',
      status: 'tested',
      dependsOn: ['public-settings'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Ningún endpoint nuevo queda expuesto por accidente.',
        en: 'No new endpoint is exposed by accident.',
      },
      ...p,
    },
    {
      id: 'cv',
      categoryId: 'roadmap',
      name: { es: 'Experiencia y currículum descargable', en: 'Experience and downloadable CV' },
      description: {
        es: 'Trayectoria profesional, formación y currículum.',
        en: 'Professional path, education and CV.',
      },
      module: 'P009',
      icon: 'file',
      status: 'planned',
      dependsOn: [],
      mediaIds: [],
      expectedBenefit: {
        es: 'Información profesional completa en un solo lugar.',
        en: 'Complete professional information in one place.',
      },
      ...p,
    },
    {
      id: 'contact',
      categoryId: 'roadmap',
      name: { es: 'Formulario de contacto', en: 'Contact form' },
      description: { es: 'Envío real de mensajes.', en: 'Real message delivery.' },
      module: 'P011',
      icon: 'mail',
      status: 'planned',
      dependsOn: [],
      mediaIds: [],
      expectedBenefit: { es: 'Contacto directo desde el sitio.', en: 'Direct contact from the site.' },
      ...p,
    },
    {
      id: 'persistence',
      categoryId: 'roadmap',
      name: { es: 'Persistencia en PostgreSQL', en: 'PostgreSQL persistence' },
      description: {
        es: 'Contenido servido por la API desde la base de datos.',
        en: 'Content served by the API from the database.',
      },
      module: 'P012',
      icon: 'database',
      status: 'planned',
      dependsOn: ['public-settings'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Actualizar contenido sin desplegar código.',
        en: 'Update content without deploying code.',
      },
      ...p,
    },
    {
      id: 'admin',
      categoryId: 'roadmap',
      name: { es: 'Panel administrativo', en: 'Admin panel' },
      description: {
        es: 'Gestión de contenido con sesión segura y segundo factor.',
        en: 'Content management with a secure session and second factor.',
      },
      module: 'P013–P015',
      icon: 'settings',
      status: 'planned',
      dependsOn: ['persistence'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Autonomía para mantener el portafolio.',
        en: 'Autonomy to maintain the portfolio.',
      },
      ...p,
    },
    {
      id: 'deployment',
      categoryId: 'roadmap',
      name: { es: 'Publicación y SEO', en: 'Publication and SEO' },
      description: {
        es: 'Despliegue público con HTTPS y prerender para indexación.',
        en: 'Public deployment with HTTPS and prerendering for indexing.',
      },
      module: 'P017',
      icon: 'rocket',
      status: 'planned',
      dependsOn: ['persistence'],
      mediaIds: [],
      expectedBenefit: {
        es: 'Sitio público indexable y más rápido en equipos lentos.',
        en: 'A public, indexable site that is faster on slow devices.',
      },
      ...p,
    },
  ],
  architectures: [
    {
      id: 'arch-current',
      name: { es: 'Arquitectura actual', en: 'Current architecture' },
      stage: 'implemented',
      asOf: '2026-12-16',
      summary: {
        es: 'Lo implementado hasta P008 y lo ya decidido para las próximas etapas, cada elemento con su estado. Nada está desplegado públicamente.',
        en: 'What is implemented up to P008 and what is already decided for the next stages, each element with its status. Nothing is publicly deployed.',
      },
      nodes: NODES,
      edges: EDGES,
      flows: [
        {
          id: 'flow-page',
          name: { es: 'Carga de una página del portafolio', en: 'Loading a portfolio page' },
          description: {
            es: 'Del clic del visitante al contenido resuelto en su idioma. Sin llamadas de red para el contenido: hoy es local.',
            en: 'From the visitor’s click to content resolved in their language. No network calls for content: it is local today.',
          },
          level: 'components',
          kind: 'verified',
          evidence: fromTests('Pruebas de rutas y páginas (Vitest).', 'Route and page tests (Vitest).'),
          implementationStatus: 'tested',
          steps: [
            {
              nodeId: 'visitor',
              text: { es: 'El visitante abre una sección.', en: 'The visitor opens a section.' },
            },
            {
              nodeId: 'spa-router',
              edgeId: 'visitor-router',
              text: {
                es: 'El enrutador resuelve el idioma y descarga solo esa página.',
                en: 'The router resolves the language and downloads only that page.',
              },
            },
            {
              nodeId: 'spa-features',
              edgeId: 'router-features',
              text: { es: 'La página se monta con su diseño.', en: 'The page mounts with its layout.' },
            },
            {
              nodeId: 'spa-content',
              edgeId: 'features-content',
              text: {
                es: 'Pide su contenido al proveedor.',
                en: 'It requests its content from the provider.',
              },
            },
            {
              nodeId: 'spa-catalogs',
              edgeId: 'content-catalogs',
              text: {
                es: 'El proveedor lee los catálogos y aplica la política de publicación.',
                en: 'The provider reads the catalogs and applies the publication policy.',
              },
            },
          ],
          ...p,
        },
        {
          id: 'flow-settings',
          name: { es: 'Consulta de la configuración pública', en: 'Public settings query' },
          description: {
            es: 'Primer recorrido completo frontend → API hexagonal, usado por la página de estado técnico.',
            en: 'First complete frontend → hexagonal API path, used by the technical status page.',
          },
          level: 'components',
          kind: 'verified',
          evidence: fromTests(
            'Prueba de contrato de la API y pruebas del cliente HTTP.',
            'API contract test and HTTP client tests.',
          ),
          implementationStatus: 'tested',
          steps: [
            {
              nodeId: 'spa-content',
              text: {
                es: 'La aplicación pide la configuración pública.',
                en: 'The application asks for the public settings.',
              },
            },
            {
              nodeId: 'spa-http',
              edgeId: 'content-http',
              text: {
                es: 'El cliente HTTP hace un GET de mismo origen.',
                en: 'The HTTP client issues a same-origin GET.',
              },
            },
            {
              nodeId: 'api-security',
              edgeId: 'http-security',
              text: {
                es: 'La seguridad comprueba que la ruta está en la lista blanca.',
                en: 'Security checks that the route is allow-listed.',
              },
            },
            {
              nodeId: 'api-controller',
              edgeId: 'security-controller',
              text: {
                es: 'El controlador traduce la petición.',
                en: 'The controller translates the request.',
              },
            },
            {
              nodeId: 'api-usecase',
              edgeId: 'controller-usecase',
              text: {
                es: 'El caso de uso orquesta la consulta.',
                en: 'The use case orchestrates the query.',
              },
            },
            {
              nodeId: 'api-port',
              edgeId: 'usecase-port',
              text: {
                es: 'Usa el puerto de salida, sin conocer el adaptador.',
                en: 'It uses the output port, unaware of the adapter.',
              },
            },
            {
              nodeId: 'api-config-adapter',
              edgeId: 'adapter-port',
              text: {
                es: 'El adaptador lee la configuración externalizada y la respuesta vuelve como JSON.',
                en: 'The adapter reads externalised configuration and the response returns as JSON.',
              },
            },
          ],
          ...p,
        },
        {
          id: 'flow-denied',
          name: { es: 'Ruta no autorizada', en: 'Unauthorised route' },
          description: {
            es: 'Qué ocurre con una ruta que nadie declaró pública.',
            en: 'What happens to a route nobody declared public.',
          },
          level: 'components',
          kind: 'verified',
          evidence: fromTests(
            'Pruebas «rutas no declaradas» y «API administrativa».',
            '“Undeclared routes” and “admin API” tests.',
          ),
          implementationStatus: 'tested',
          steps: [
            {
              nodeId: 'spa-http',
              text: {
                es: 'Llega una petición a una ruta no declarada.',
                en: 'A request reaches an undeclared route.',
              },
            },
            {
              nodeId: 'api-security',
              edgeId: 'http-security',
              text: {
                es: 'La seguridad la deniega antes de llegar a un controlador.',
                en: 'Security denies it before it reaches any controller.',
              },
            },
            {
              nodeId: 'api-errors',
              edgeId: 'security-errors',
              text: {
                es: 'Responde un error Problem Details, sin revelar qué rutas existen.',
                en: 'It returns a Problem Details error, without revealing which routes exist.',
              },
            },
          ],
          ...p,
        },
        {
          id: 'flow-ci',
          name: { es: 'Integración continua', en: 'Continuous integration' },
          description: {
            es: 'Cómo se comprueba cada cambio antes de integrarlo.',
            en: 'How each change is checked before being merged.',
          },
          level: 'context',
          kind: 'verified',
          evidence: fromRepo(
            'Flujo de trabajo de GitHub Actions del repositorio.',
            'The repository’s GitHub Actions workflow.',
          ),
          implementationStatus: 'implemented',
          steps: [
            {
              nodeId: 'author',
              text: { es: 'El autor publica una rama.', en: 'The author pushes a branch.' },
            },
            {
              nodeId: 'github',
              edgeId: 'author-github',
              text: {
                es: 'GitHub Actions audita dependencias, analiza, prueba y compila.',
                en: 'GitHub Actions audits dependencies, lints, tests and builds.',
              },
            },
            {
              nodeId: 'system',
              edgeId: 'github-system',
              text: {
                es: 'El resultado queda asociado al cambio; no hay despliegue automático.',
                en: 'The result is attached to the change; there is no automatic deployment.',
              },
            },
          ],
          ...p,
        },
      ],
      ...p,
    },
  ],
  technicalDecisions: [
    {
      id: 'd-02',
      reference: 'D-02',
      title: { es: 'React + Vite sin Next.js', en: 'React + Vite without Next.js' },
      context: {
        es: 'El portafolio debía ser una SPA servida como archivos estáticos.',
        en: 'The portfolio had to be an SPA served as static files.',
      },
      problem: {
        es: 'Conseguir HTML indexable sin mantener un servidor Node en producción.',
        en: 'Get indexable HTML without running a Node server in production.',
      },
      alternatives: [
        { es: 'SPA pura', en: 'Plain SPA' },
        { es: 'Renderizado en servidor propio', en: 'Own server-side rendering' },
      ],
      decision: {
        es: 'React + Vite sin Next.js; SEO mediante prerender en el build.',
        en: 'React + Vite without Next.js; SEO through build-time prerendering.',
      },
      rationale: {
        es: 'Requisito explícito del proyecto; el prerender da HTML indexable sin servidor Node.',
        en: 'Explicit project requirement; prerendering yields indexable HTML without a Node server.',
      },
      consequences: [
        {
          es: 'El LCP en equipos lentos depende del JavaScript hasta que llegue el prerender (P017).',
          en: 'LCP on slow devices depends on JavaScript until prerendering arrives (P017).',
        },
      ],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
    {
      id: 'adr-0001',
      reference: 'ADR-0001',
      title: {
        es: 'Monorepo frontend + backend + infraestructura',
        en: 'Frontend + backend + infrastructure monorepo',
      },
      context: {
        es: 'Frontend, API e infraestructura evolucionan juntos en cada etapa.',
        en: 'Frontend, API and infrastructure evolve together in each stage.',
      },
      problem: {
        es: 'Mantener versiones coherentes entre la interfaz y la API.',
        en: 'Keep the interface and the API versions consistent.',
      },
      alternatives: [{ es: 'Repositorios separados', en: 'Separate repositories' }],
      decision: {
        es: 'Un único repositorio con frontend/, backend/ e infrastructure/.',
        en: 'A single repository with frontend/, backend/ and infrastructure/.',
      },
      rationale: {
        es: 'Un cambio de contrato se revisa y se prueba en una sola rama.',
        en: 'A contract change is reviewed and tested in a single branch.',
      },
      consequences: [{ es: 'Una sola CI verifica ambos lados.', en: 'One CI verifies both sides.' }],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
    {
      id: 'adr-0003',
      reference: 'ADR-0003',
      title: { es: 'Arquitectura hexagonal pragmática', en: 'Pragmatic hexagonal architecture' },
      context: {
        es: 'Se pidió arquitectura hexagonal sin abstracciones vacías.',
        en: 'Hexagonal architecture was required without empty abstractions.',
      },
      problem: {
        es: 'Aislar el dominio sin llenar el código de interfaces de una sola implementación.',
        en: 'Isolate the domain without filling the code with single-implementation interfaces.',
      },
      alternatives: [
        { es: 'Capas tradicionales', en: 'Traditional layers' },
        { es: 'Hexagonal estricta con puertos de entrada', en: 'Strict hexagonal with input ports' },
      ],
      decision: {
        es: 'Dominio y aplicación en Java puro; Spring solo en infraestructura; puertos de salida solo para adaptadores reemplazables.',
        en: 'Domain and application in plain Java; Spring only in infrastructure; output ports only for replaceable adapters.',
      },
      rationale: {
        es: 'Menos código ceremonial y reglas automáticas que evitan la erosión.',
        en: 'Less ceremonial code and automated rules that prevent erosion.',
      },
      consequences: [
        { es: '7 reglas ArchUnit en cada build.', en: '7 ArchUnit rules on every build.' },
        {
          es: 'Spring Modulith se difiere hasta que haya eventos entre módulos.',
          en: 'Spring Modulith is deferred until there are inter-module events.',
        },
      ],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
    {
      id: 'adr-0004',
      reference: 'ADR-0004',
      title: { es: 'Persistencia a partir de P012', en: 'Persistence from P012 on' },
      context: {
        es: 'La API debía arrancar sin base de producción.',
        en: 'The API had to start without a production database.',
      },
      problem: {
        es: 'Evitar dependencias de persistencia antes de definir el esquema.',
        en: 'Avoid persistence dependencies before the schema is defined.',
      },
      alternatives: [
        { es: 'Incluir JPA y PostgreSQL desde el inicio', en: 'Include JPA and PostgreSQL from the start' },
      ],
      decision: {
        es: 'La configuración pública se lee de configuración externalizada a través de un puerto; PostgreSQL y Flyway entran en P012.',
        en: 'Public settings are read from externalised configuration through a port; PostgreSQL and Flyway arrive in P012.',
      },
      rationale: {
        es: 'YAGNI: el cambio quedará acotado a un nuevo adaptador de salida.',
        en: 'YAGNI: the change will be limited to a new output adapter.',
      },
      consequences: [
        {
          es: 'Las pruebas actuales no dependen de servicios externos.',
          en: 'Current tests do not depend on external services.',
        },
      ],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
    {
      id: 'adr-0005',
      reference: 'ADR-0005',
      title: { es: 'Rutas de la API y lista blanca', en: 'API routes and allow-list' },
      context: {
        es: 'La API crecerá con módulos públicos y administrativos.',
        en: 'The API will grow with public and administrative modules.',
      },
      problem: {
        es: 'Que un endpoint nuevo no quede público por accidente.',
        en: 'Prevent a new endpoint from becoming public by accident.',
      },
      alternatives: [{ es: 'Prefijo /public para lo abierto', en: 'A /public prefix for open routes' }],
      decision: {
        es: 'Lista blanca explícita de lecturas públicas; todo lo demás, denegado; administración siempre autenticada.',
        en: 'Explicit allow-list of public reads; everything else denied; administration always authenticated.',
      },
      rationale: {
        es: 'Exponer una ruta es un cambio visible y revisable.',
        en: 'Exposing a route is a visible, reviewable change.',
      },
      consequences: [
        {
          es: 'Una ruta inexistente no revela si existe.',
          en: 'A non-existent route does not reveal whether it exists.',
        },
      ],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
    {
      id: 'adr-0006',
      reference: 'ADR-0006',
      title: {
        es: 'Sesión del mismo origen para la administración',
        en: 'Same-origin session for administration',
      },
      context: {
        es: 'El panel vivirá en el mismo origen que la API.',
        en: 'The panel will live on the same origin as the API.',
      },
      problem: {
        es: 'Autenticar sin gestionar tokens en el navegador.',
        en: 'Authenticate without managing tokens in the browser.',
      },
      alternatives: [{ es: 'JWT en el navegador', en: 'JWT in the browser' }],
      decision: {
        es: 'Sesión de servidor con cookie protegida, CSRF y segundo factor; contraseñas con Argon2id.',
        en: 'Server session with a protected cookie, CSRF and a second factor; passwords with Argon2id.',
      },
      rationale: {
        es: 'Revocación inmediata y menos superficie de ataque.',
        en: 'Immediate revocation and a smaller attack surface.',
      },
      consequences: [
        {
          es: 'Se implementará con el panel (P013–P015).',
          en: 'To be implemented with the panel (P013–P015).',
        },
      ],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
    {
      id: 'adr-0007',
      reference: 'ADR-0007',
      title: { es: 'Frontend mínimo y explícito', en: 'Minimal, explicit frontend' },
      context: {
        es: 'Había muchas librerías candidatas (estado, formularios, animación, i18n).',
        en: 'There were many candidate libraries (state, forms, animation, i18n).',
      },
      problem: {
        es: 'No cargar dependencias antes de necesitarlas.',
        en: 'Avoid dependencies before they are needed.',
      },
      alternatives: [
        { es: 'Adoptar todo el conjunto desde el inicio', en: 'Adopt the whole set from the start' },
      ],
      decision: {
        es: 'Solo React, React Router, Lucide y fuentes; i18n propio con el idioma en la URL.',
        en: 'Only React, React Router, Lucide and fonts; own i18n with the language in the URL.',
      },
      rationale: {
        es: 'Paquete y superficie de dependencias mínimos.',
        en: 'Minimal bundle and dependency surface.',
      },
      consequences: [
        {
          es: 'Las visualizaciones (Technology Universe, este explorador) son React + SVG propios.',
          en: 'Visualisations (Technology Universe, this explorer) are own React + SVG.',
        },
      ],
      status: 'accepted',
      decidedAt: '2026-12-14',
      ...p,
    },
  ],
  engineeringChallenges: [
    {
      id: 'ch-private-bundle',
      title: {
        es: 'Contenido pendiente fuera del paquete público',
        en: 'Pending content out of the public bundle',
      },
      context: {
        es: 'El contenido local viaja en el JavaScript: ocultarlo con CSS o filtros no lo protege.',
        en: 'Local content travels in the JavaScript: hiding it with CSS or filters does not protect it.',
      },
      constraints: [{ es: 'Sin base de datos hasta P012.', en: 'No database until P012.' }],
      alternatives: [
        { es: 'Filtrar en tiempo de ejecución', en: 'Filter at runtime' },
        { es: 'Repositorio de contenido separado', en: 'Separate content repository' },
      ],
      solution: {
        es: 'Constante de compilación que elimina las ramas pendientes y un complemento de Vite que reemplaza el módulo de capturas por una lista vacía.',
        en: 'A build-time constant that removes pending branches and a Vite plugin that replaces the captures module with an empty list.',
      },
      stage: 'validated',
      evidence: fromTests(
        'Build pública verificada: 0 imágenes y 0 prototipos.',
        'Public build verified: 0 images and 0 prototypes.',
      ),
      learning: {
        es: 'La privacidad se decide al compilar, no al pintar.',
        en: 'Privacy is decided at build time, not at paint time.',
      },
      ...p,
    },
    {
      id: 'ch-ecosystem-labels',
      title: { es: 'Etiquetas superpuestas en el ecosistema', en: 'Overlapping labels in the ecosystem' },
      context: {
        es: 'Con cinco proyectos, las tecnologías compartidas se montaban unas sobre otras.',
        en: 'With five projects, shared technologies overlapped each other.',
      },
      constraints: [{ es: 'Sin librerías de grafos (ADR-0007).', en: 'No graph libraries (ADR-0007).' }],
      alternatives: [{ es: 'Reducir el texto', en: 'Shrink the text' }],
      solution: {
        es: 'Distribución por capacidad: cuántas caben según el ancho real (ResizeObserver) y el resto en la versión en texto.',
        en: 'Capacity-based layout: how many fit at the real width (ResizeObserver), the rest in the text version.',
      },
      stage: 'validated',
      evidence: fromTests(
        'Verificación en Chromium sin superposiciones.',
        'Chromium verification with no overlaps.',
      ),
      learning: {
        es: 'Un grafo legible muestra menos y ofrece el resto en texto.',
        en: 'A readable graph shows less and offers the rest as text.',
      },
      ...p,
    },
    {
      id: 'ch-lcp-sheen',
      title: { es: 'Un efecto de luz que retrasaba el LCP', en: 'A light effect that delayed LCP' },
      context: {
        es: 'Animar el fondo del texto del h1 lo convertía en un nuevo candidato LCP a unos 2,4 s.',
        en: 'Animating the h1 text background made it a new LCP candidate at about 2.4 s.',
      },
      constraints: [
        {
          es: 'Mantener el efecto y el nombre accesible del h1.',
          en: 'Keep the effect and the h1 accessible name.',
        },
      ],
      alternatives: [{ es: 'Eliminar el efecto', en: 'Remove the effect' }],
      solution: {
        es: 'Mover el barrido a una capa superpuesta con texto alternativo vacío: el texto real no se repinta.',
        en: 'Move the sweep to an overlay layer with empty alternative text: the real text is not repainted.',
      },
      stage: 'validated',
      evidence: {
        kind: 'measurement',
        text: {
          es: 'LCP mediano 1588 ms frente a 1448 ms antes del efecto (5 corridas, 16 dic 2026).',
          en: 'Median LCP 1588 ms versus 1448 ms before the effect (5 runs, 16 Dec 2026).',
        },
      },
      learning: {
        es: 'Medir antes y después de cada efecto visual.',
        en: 'Measure before and after every visual effect.',
      },
      ...p,
    },
    {
      id: 'ch-architecture-erosion',
      title: { es: 'Erosión de la arquitectura', en: 'Architecture erosion' },
      context: {
        es: 'Las reglas hexagonales se rompen con el tiempo si solo están en un documento.',
        en: 'Hexagonal rules break over time if they only live in a document.',
      },
      constraints: [{ es: 'Sin herramientas de pago.', en: 'No paid tools.' }],
      alternatives: [{ es: 'Revisión manual', en: 'Manual review' }],
      solution: {
        es: 'Reglas ArchUnit ejecutadas en cada build del backend.',
        en: 'ArchUnit rules executed on every backend build.',
      },
      stage: 'validated',
      evidence: fromTests('7 reglas de arquitectura en la suite.', '7 architecture rules in the suite.'),
      learning: {
        es: 'Una regla que no se ejecuta es una sugerencia.',
        en: 'A rule that is not executed is a suggestion.',
      },
      ...p,
    },
  ],
  securityControls: [
    {
      id: 'sec-allowlist',
      area: 'accessControl',
      title: { es: 'Lista blanca de lecturas públicas', en: 'Public-read allow-list' },
      description: { es: 'Toda ruta no declarada queda denegada.', en: 'Every undeclared route is denied.' },
      status: 'tested',
      evidence: fromTests('Prueba «rutas no declaradas».', '“Undeclared routes” test.'),
      ...p,
    },
    {
      id: 'sec-admin',
      area: 'authorization',
      title: { es: 'Administración autenticada', en: 'Authenticated administration' },
      description: {
        es: 'Las rutas administrativas exigen autenticación (hoy no hay usuarios).',
        en: 'Administrative routes require authentication (there are no users today).',
      },
      status: 'tested',
      evidence: fromTests('Prueba de la API administrativa.', 'Admin API test.'),
      ...p,
    },
    {
      id: 'sec-csrf',
      area: 'sessions',
      title: { es: 'Protección CSRF', en: 'CSRF protection' },
      description: {
        es: 'Las escrituras sin token CSRF se rechazan (patrón SPA de mismo origen).',
        en: 'Writes without a CSRF token are rejected (same-origin SPA pattern).',
      },
      status: 'tested',
      evidence: fromTests('Prueba de escrituras sin token.', 'Writes-without-token test.'),
      ...p,
    },
    {
      id: 'sec-headers',
      area: 'headers',
      title: { es: 'Cabeceras de seguridad de la API', en: 'API security headers' },
      description: {
        es: 'Política de contenido restrictiva, sin referer y sin incrustación.',
        en: 'Restrictive content policy, no referrer and no framing.',
      },
      status: 'tested',
      evidence: fromTests('Prueba de cabeceras.', 'Headers test.'),
      ...p,
    },
    {
      id: 'sec-errors',
      area: 'dataProtection',
      title: { es: 'Errores sin detalles internos', en: 'Errors without internal details' },
      description: {
        es: 'Problem Details homogéneos con identificador de solicitud validado.',
        en: 'Uniform Problem Details with a validated request id.',
      },
      status: 'tested',
      evidence: fromTests('Prueba del identificador de solicitud.', 'Request id test.'),
      ...p,
    },
    {
      id: 'sec-bundle',
      area: 'dataProtection',
      title: { es: 'Contenido privado fuera del paquete', en: 'Private content out of the bundle' },
      description: {
        es: 'Lo pendiente o privado no se compila en una publicación pública.',
        en: 'Pending or private content is not compiled into a public release.',
      },
      status: 'tested',
      ...p,
    },
    {
      id: 'sec-links',
      area: 'validation',
      title: { es: 'Enlaces públicos validados', en: 'Validated public links' },
      description: {
        es: 'Solo https, sin credenciales, puertos ni direcciones internas.',
        en: 'Only https, no credentials, ports or internal addresses.',
      },
      status: 'tested',
      ...p,
    },
    {
      id: 'sec-deps',
      area: 'dependencies',
      title: { es: 'Dependencias controladas', en: 'Controlled dependencies' },
      description: {
        es: 'Versiones exactas, auditoría en CI y actualizaciones propuestas por Dependabot.',
        en: 'Exact versions, CI audit and updates proposed by Dependabot.',
      },
      status: 'implemented',
      ...p,
    },
    {
      id: 'sec-session',
      area: 'authentication',
      title: { es: 'Sesión segura con segundo factor', en: 'Secure session with a second factor' },
      description: {
        es: 'Cookie protegida, CSRF, TOTP y Argon2id para el administrador.',
        en: 'Protected cookie, CSRF, TOTP and Argon2id for the administrator.',
      },
      status: 'planned',
      ...p,
    },
    {
      id: 'sec-https',
      area: 'transport',
      title: { es: 'HTTPS en la publicación', en: 'HTTPS on publication' },
      description: {
        es: 'Se activará con el despliegue público.',
        en: 'Will be enabled with public deployment.',
      },
      status: 'planned',
      ...p,
    },
  ],
  performanceMetrics: [
    {
      id: 'perf-lcp-home',
      kind: 'measurement',
      name: { es: 'LCP de la portada', en: 'Home LCP' },
      value: '1588',
      unit: 'ms',
      measuredAt: '2026-12-16',
      environment: {
        es: 'Servidor propio sin GPU, Chromium sin interfaz, build de producción en vista previa privada.',
        en: 'Own server without GPU, headless Chromium, production build in private preview.',
      },
      methodology: {
        es: 'Mediana de 5 cargas, PerformanceObserver.',
        en: 'Median of 5 loads, PerformanceObserver.',
      },
      conditions: { es: 'Sin limitación de CPU ni de red.', en: 'No CPU or network throttling.' },
      evidenceId: 'ev-motion',
      ...p,
    },
    {
      id: 'perf-lcp-throttled',
      kind: 'measurement',
      name: {
        es: 'LCP de la portada con red y CPU limitadas',
        en: 'Home LCP with throttled network and CPU',
      },
      value: '3,1 – 5,0',
      unit: 's',
      measuredAt: '2026-12-14',
      environment: { es: 'Mismo servidor sin GPU y Chromium.', en: 'Same GPU-less server and Chromium.' },
      methodology: {
        es: 'Vista previa de producción con caché deshabilitada.',
        en: 'Production preview with cache disabled.',
      },
      conditions: {
        es: 'CPU ×2 y ×4, red de 1,6 Mb/s con 150 ms. No cumple aún el objetivo: el renderizado es en el cliente.',
        en: 'CPU ×2 and ×4, 1.6 Mb/s network with 150 ms. Does not meet the objective yet: rendering is client-side.',
      },
      evidenceId: 'ev-p004',
      ...p,
    },
    {
      id: 'perf-filter',
      kind: 'measurement',
      name: {
        es: 'Filtrar la galería (clic → cuadro pintado)',
        en: 'Filtering the gallery (click → painted frame)',
      },
      value: '152 – 342',
      unit: 'ms',
      measuredAt: '2026-12-15',
      environment: {
        es: 'Servidor propio sin GPU, Chromium sin interfaz.',
        en: 'Own server without GPU, headless Chromium.',
      },
      methodology: { es: '6 repeticiones por corrida, 2 corridas.', en: '6 repetitions per run, 2 runs.' },
      conditions: { es: 'Sin limitación de CPU.', en: 'No CPU throttling.' },
      evidenceId: 'ev-p007',
      ...p,
    },
    {
      id: 'perf-objective-lcp',
      kind: 'objective',
      name: { es: 'Objetivo de LCP', en: 'LCP objective' },
      value: '< 2,5',
      unit: 's',
      conditions: {
        es: 'Objetivo técnico (umbral «bueno» de Core Web Vitals), no un resultado.',
        en: 'Technical objective (Core Web Vitals “good” threshold), not a result.',
      },
      ...p,
    },
  ],
  performanceNotes: [
    {
      id: 'pn-splitting',
      title: { es: 'Carga diferida por sección', en: 'Per-section lazy loading' },
      description: {
        es: 'Cada página, la vista Ecosystem y este explorador se descargan solo al usarse.',
        en: 'Each page, the Ecosystem view and this explorer download only when used.',
      },
      status: 'implemented',
      ...p,
    },
    {
      id: 'pn-images',
      title: { es: 'Imágenes responsive', en: 'Responsive images' },
      description: {
        es: 'WebP con miniatura y tamaño completo, dimensiones explícitas y carga diferida.',
        en: 'WebP with thumbnail and full size, explicit dimensions and lazy loading.',
      },
      status: 'implemented',
      ...p,
    },
    {
      id: 'pn-progressive',
      title: { es: 'Carga progresiva de la galería', en: 'Progressive gallery loading' },
      description: {
        es: 'Se agregó tras medir catálogos sintéticos de 100 y 500 proyectos.',
        en: 'Added after measuring synthetic catalogs of 100 and 500 projects.',
      },
      status: 'tested',
      ...p,
    },
    {
      id: 'pn-prerender',
      title: { es: 'Prerender en el build', en: 'Build-time prerendering' },
      description: { es: 'Para el LCP en equipos lentos (P017).', en: 'For LCP on slow devices (P017).' },
      status: 'planned',
      ...p,
    },
  ],
  milestones: [
    {
      id: 'm-p000',
      stage: 'P000',
      title: { es: 'Planificación maestra', en: 'Master planning' },
      description: {
        es: 'Alcance, arquitectura y criterios de aceptación.',
        en: 'Scope, architecture and acceptance criteria.',
      },
      status: 'pendingValidation',
      date: '2026-12-14',
      ...p,
    },
    {
      id: 'm-p001',
      stage: 'P001',
      title: { es: 'Identidad visual y sistema de diseño', en: 'Visual identity and design system' },
      description: {
        es: 'Isotipo re-vectorizado, tokens y temas.',
        en: 'Re-vectorised isotype, tokens and themes.',
      },
      status: 'pendingValidation',
      date: '2026-12-14',
      ...p,
    },
    {
      id: 'm-p002',
      stage: 'P002',
      title: { es: 'Arquitectura base', en: 'Base architecture' },
      description: {
        es: 'Monorepo, API hexagonal, seguridad, CI y ADR.',
        en: 'Monorepo, hexagonal API, security, CI and ADRs.',
      },
      status: 'pendingValidation',
      date: '2026-12-14',
      ...p,
    },
    {
      id: 'm-p003',
      stage: 'P003',
      title: { es: 'Layout y navegación', en: 'Layout and navigation' },
      description: {
        es: 'Estructura pública, temas e idiomas.',
        en: 'Public structure, themes and languages.',
      },
      status: 'pendingValidation',
      date: '2026-12-14',
      ...p,
    },
    {
      id: 'm-p004',
      stage: 'P004',
      title: { es: 'Portada', en: 'Home' },
      description: { es: 'Hero y presentación profesional.', en: 'Hero and professional presentation.' },
      status: 'pendingValidation',
      date: '2026-12-14',
      ...p,
    },
    {
      id: 'm-p005',
      stage: 'P005',
      title: { es: 'Sobre mí', en: 'About' },
      description: { es: 'Perfil y trayectoria.', en: 'Profile and path.' },
      status: 'pendingValidation',
      date: '2026-12-15',
      ...p,
    },
    {
      id: 'm-p006',
      stage: 'P006',
      title: { es: 'Technology Universe', en: 'Technology Universe' },
      description: { es: 'Catálogo y mapa de tecnologías.', en: 'Technology catalog and map.' },
      status: 'pendingValidation',
      date: '2026-12-15',
      ...p,
    },
    {
      id: 'm-p007',
      stage: 'P007',
      title: { es: 'Project Showcase', en: 'Project Showcase' },
      description: { es: 'Galería, filtros y ecosistema.', en: 'Gallery, filters and ecosystem.' },
      status: 'pendingValidation',
      date: '2026-12-15',
      ...p,
    },
    {
      id: 'm-p008',
      stage: 'P008',
      title: { es: 'Project Intelligence', en: 'Project Intelligence' },
      description: {
        es: 'Casos de estudio y explorador de arquitectura.',
        en: 'Case studies and architecture explorer.',
      },
      status: 'inProgress',
      dependsOn: ['m-p007'],
      ...p,
    },
    {
      id: 'm-p009',
      stage: 'P009',
      title: { es: 'Experiencia y currículum', en: 'Experience and CV' },
      description: {
        es: 'Trayectoria, formación y currículum descargable.',
        en: 'Path, education and downloadable CV.',
      },
      status: 'planned',
      ...p,
    },
    {
      id: 'm-p011',
      stage: 'P011',
      title: { es: 'Contacto', en: 'Contact' },
      description: { es: 'Formulario con envío real.', en: 'Form with real delivery.' },
      status: 'planned',
      ...p,
    },
    {
      id: 'm-p012',
      stage: 'P012',
      title: { es: 'Persistencia', en: 'Persistence' },
      description: { es: 'PostgreSQL y contenido desde la API.', en: 'PostgreSQL and content from the API.' },
      status: 'planned',
      ...p,
    },
    {
      id: 'm-p013',
      stage: 'P013–P015',
      title: { es: 'Panel administrativo', en: 'Admin panel' },
      description: { es: 'Gestión de contenido.', en: 'Content management.' },
      status: 'planned',
      dependsOn: ['m-p012'],
      ...p,
    },
    {
      id: 'm-p017',
      stage: 'P017',
      title: { es: 'Publicación', en: 'Publication' },
      description: {
        es: 'Despliegue público, HTTPS y prerender.',
        en: 'Public deployment, HTTPS and prerendering.',
      },
      status: 'planned',
      ...p,
    },
  ],
  evidence: [
    {
      id: 'ev-tests',
      type: 'testResults',
      title: { es: 'Suite de verificación completa', en: 'Full verification suite' },
      description: {
        es: 'Frontend 154/154 pruebas (Vitest + axe) y backend 20/20 (incluidas 7 reglas ArchUnit).',
        en: 'Frontend 154/154 tests (Vitest + axe) and backend 20/20 (including 7 ArchUnit rules).',
      },
      source: { es: 'scripts/verificar.sh', en: 'scripts/verificar.sh' },
      date: '2026-12-16',
      scope: { es: 'Repositorio completo antes de P008.', en: 'Whole repository before P008.' },
      verificationStatus: 'verified',
      publicationAuthorized: false,
      ...p,
    },
    {
      id: 'ev-ci',
      type: 'pipeline',
      title: { es: 'Integración continua', en: 'Continuous integration' },
      description: {
        es: 'GitHub Actions ejecuta auditoría, lint, formato, pruebas y build en cada rama publicada.',
        en: 'GitHub Actions runs audit, lint, format, tests and build on every pushed branch.',
      },
      source: { es: 'Flujo de trabajo del repositorio', en: 'Repository workflow' },
      scope: { es: 'Frontend y backend.', en: 'Frontend and backend.' },
      verificationStatus: 'verified',
      publicationAuthorized: false,
      ...p,
    },
    {
      id: 'ev-p007',
      type: 'report',
      title: { es: 'Verificación en navegador de P007', en: 'P007 browser verification' },
      description: {
        es: '35 comprobaciones en Chromium, análisis axe sin infracciones y 72 combinaciones sin desborde.',
        en: '35 Chromium checks, axe analysis with no violations and 72 combinations without overflow.',
      },
      source: { es: 'Informe P007', en: 'P007 report' },
      date: '2026-12-15',
      scope: { es: 'Galería de proyectos.', en: 'Project gallery.' },
      verificationStatus: 'selfReported',
      publicationAuthorized: false,
      ...p,
    },
    {
      id: 'ev-p004',
      type: 'metric',
      title: { es: 'Mediciones de la portada', en: 'Home measurements' },
      description: {
        es: 'LCP y CLS con y sin limitación, incluidas las condiciones que no cumplen el objetivo.',
        en: 'LCP and CLS with and without throttling, including the conditions that miss the objective.',
      },
      source: { es: 'Informe P004', en: 'P004 report' },
      date: '2026-12-14',
      scope: { es: 'Portada.', en: 'Home.' },
      verificationStatus: 'selfReported',
      publicationAuthorized: false,
      ...p,
    },
    {
      id: 'ev-motion',
      type: 'metric',
      title: { es: 'Medición de animaciones', en: 'Animation measurement' },
      description: {
        es: 'LCP antes y después de los efectos de luz, 5 corridas por condición.',
        en: 'LCP before and after the light effects, 5 runs per condition.',
      },
      source: {
        es: 'docs/design/animaciones-interactivas.md',
        en: 'docs/design/animaciones-interactivas.md',
      },
      date: '2026-12-16',
      scope: { es: 'Portada.', en: 'Home.' },
      verificationStatus: 'selfReported',
      publicationAuthorized: false,
      ...p,
    },
  ],
  demos: [],
};
