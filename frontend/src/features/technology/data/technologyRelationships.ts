import type {
  Localized,
  TechnologyRelationship,
  TechnologyRelationshipType,
} from '../types/technology.types';

/**
 * Relaciones técnicas justificadas (§11 nivel 3, §16). Ninguna es decorativa: cada una tiene un
 * tipo explícito. `general` = relación técnica conocida; `project` = verificada en un proyecto.
 * directed: el origen depende de / actúa sobre el destino (la flecha apunta al destino).
 */
const rel = (
  source: string,
  type: TechnologyRelationshipType,
  target: string,
  direction: 'directed' | 'undirected' = 'directed',
  description?: Localized,
  projectId?: string,
): TechnologyRelationship => ({
  id: `${source}--${type}--${target}`,
  sourceTechnologyId: source,
  targetTechnologyId: target,
  relationshipType: type,
  direction,
  scope: projectId ? { kind: 'project', projectId } : { kind: 'general' },
  verification: 'pending',
  visible: true,
  ...(description ? { description } : {}),
});

export const TECHNOLOGY_RELATIONSHIPS: readonly TechnologyRelationship[] = [
  // Ecosistema Java
  rel('spring-boot', 'dependsOn', 'java'),
  rel('spring-security', 'integratesWith', 'spring-boot'),
  rel('spring-data-jpa', 'integratesWith', 'spring-boot'),
  rel('hibernate', 'complements', 'spring-data-jpa', 'undirected'),
  rel('spring-data-jpa', 'integratesWith', 'postgresql'),
  rel('maven', 'automation', 'spring-boot', 'directed', {
    es: 'Construye y empaqueta la aplicación.',
    en: 'Builds and packages the application.',
  }),
  rel('spring-boot', 'partOfArchitecture', 'rest-apis', 'directed', {
    es: 'Expone la API REST.',
    en: 'Exposes the REST API.',
  }),
  rel('spring-security', 'security', 'api-security'),
  // Ecosistema PHP
  rel('laravel', 'dependsOn', 'php'),
  rel('livewire', 'dependsOn', 'laravel'),
  rel('composer', 'complements', 'php', 'undirected'),
  // Frontend
  rel('typescript', 'dependsOn', 'javascript', 'directed', {
    es: 'Se compila a JavaScript.',
    en: 'Compiles to JavaScript.',
  }),
  rel('react', 'integratesWith', 'typescript', 'undirected'),
  rel('vite', 'automation', 'react', 'directed', {
    es: 'Desarrollo y empaquetado de la aplicación React.',
    en: 'Development server and bundling for the React app.',
  }),
  rel('react-router', 'dependsOn', 'react'),
  rel('design-systems', 'complements', 'ui-design', 'undirected'),
  rel('design-systems', 'partOfArchitecture', 'css'),
  // Arquitectura de aplicación: React + TypeScript → API REST → Spring Boot → PostgreSQL
  rel('react', 'integratesWith', 'rest-apis', 'directed', {
    es: 'El frontend consume la API REST.',
    en: 'The frontend consumes the REST API.',
  }),
  rel('rest-apis', 'complements', 'api-design', 'undirected'),
  // Móvil
  rel('react-native', 'dependsOn', 'react'),
  rel('react-native-cli', 'complements', 'react-native', 'undirected'),
  rel('ios-native', 'dependsOn', 'swift'),
  rel('mobile-api-integration', 'integratesWith', 'rest-apis'),
  // Datos
  rel('postgresql', 'dependsOn', 'sql'),
  rel('mysql', 'dependsOn', 'sql'),
  rel('mariadb', 'complements', 'mysql', 'undirected'),
  rel('flyway', 'automation', 'postgresql', 'directed', {
    es: 'Aplica migraciones versionadas del esquema.',
    en: 'Applies versioned schema migrations.',
  }),
  rel('normalization', 'complements', 'relational-modeling', 'undirected'),
  rel('query-optimization', 'complements', 'sql', 'undirected'),
  // Principios
  rel('hexagonal', 'complements', 'modular-monolith', 'undirected'),
  rel('solid', 'complements', 'clean-code', 'undirected'),
  rel('event-driven', 'complements', 'system-design', 'undirected'),
  rel('api-design', 'partOfArchitecture', 'system-design'),
  // Infraestructura: Nginx → frontend y API
  rel('nginx', 'deployment', 'react', 'directed', {
    es: 'Sirve el frontend compilado.',
    en: 'Serves the built frontend.',
  }),
  rel('nginx', 'deployment', 'spring-boot', 'directed', {
    es: 'Proxy inverso hacia la API.',
    en: 'Reverse proxy to the API.',
  }),
  rel('systemd', 'deployment', 'spring-boot', 'directed', {
    es: 'Ejecuta el servicio y lo reinicia ante fallos.',
    en: 'Runs the service and restarts it on failure.',
  }),
  rel('docker', 'deployment', 'linux', 'directed', {
    es: 'Contenedores sobre servidores Linux.',
    en: 'Containers on Linux servers.',
  }),
  rel('ubuntu', 'dependsOn', 'linux'),
  rel('server-admin', 'complements', 'linux', 'undirected'),
  rel('github', 'complements', 'git', 'undirected'),
  rel('github-actions', 'testing', 'github', 'directed', {
    es: 'Pruebas y build en cada cambio.',
    en: 'Tests and build on every change.',
  }),
  rel('ssh', 'security', 'server-admin', 'directed', {
    es: 'Acceso remoto cifrado para administrar.',
    en: 'Encrypted remote access for administration.',
  }),
  rel('tailscale', 'security', 'private-networks', 'directed', {
    es: 'Administración privada sin exponer puertos.',
    en: 'Private administration without exposing ports.',
  }),
  rel('automation', 'automation', 'server-admin'),
  // Seguridad
  rel('authorization', 'dependsOn', 'authentication'),
  rel('session-management', 'complements', 'authentication', 'undirected'),
  rel('https-tls', 'security', 'api-security'),
  rel('secrets-management', 'security', 'spring-boot'),
  // IA
  rel('claude-code', 'automation', 'task-automation', 'directed', {
    es: 'Automatización del desarrollo.',
    en: 'Development automation.',
  }),
  rel('codex', 'testing', 'code-audit', 'directed', {
    es: 'Auditoría independiente del código.',
    en: 'Independent code audit.',
  }),
  rel('claude-code', 'dependsOn', 'llm'),
  rel('codex', 'dependsOn', 'llm'),
  rel('ai-agents', 'dependsOn', 'llm'),
  rel('multi-agent', 'dependsOn', 'ai-agents'),
  rel('agent-skills', 'complements', 'ai-agents', 'undirected'),
  rel('llm-integration', 'integratesWith', 'llm'),
  rel('python', 'automation', 'task-automation', 'undirected'),
  // Hardware
  rel('raspberry-pi', 'dependsOn', 'linux'),
  rel('embedded-systems', 'complements', 'electronics', 'undirected'),
  rel('raspberry-pi', 'complements', 'electronics', 'undirected'),
  rel('lab-infrastructure', 'dependsOn', 'raspberry-pi'),
  rel('networking', 'complements', 'private-networks', 'undirected'),
  rel('automation', 'automation', 'lab-infrastructure'),
  // Verificadas en un proyecto concreto (este portafolio).
  rel(
    'react',
    'integratesWith',
    'spring-boot',
    'directed',
    {
      es: 'En este portafolio, el frontend React consume la API Spring Boot.',
      en: 'In this portfolio, the React frontend consumes the Spring Boot API.',
    },
    'ronp-dev-studio',
  ),
  rel(
    'github-actions',
    'testing',
    'spring-boot',
    'directed',
    {
      es: 'En este portafolio, la CI ejecuta las pruebas del backend.',
      en: 'In this portfolio, CI runs the backend tests.',
    },
    'ronp-dev-studio',
  ),
  rel(
    'github-actions',
    'testing',
    'react',
    'directed',
    {
      es: 'En este portafolio, la CI ejecuta las pruebas del frontend.',
      en: 'In this portfolio, CI runs the frontend tests.',
    },
    'ronp-dev-studio',
  ),
  rel(
    'claude-code',
    'automation',
    'multi-agent',
    'directed',
    {
      es: 'En RONP Agent Center, agentes coordinados ejecutan tareas.',
      en: 'In RONP Agent Center, coordinated agents run tasks.',
    },
    'ronp-agent-center',
  ),
];
