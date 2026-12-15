import type {
  ProjectImplementationStatus,
  TechnologyProject,
  TechnologyProjectAssociation,
} from '../types/technology.types';

/**
 * Proyectos que pueden relacionarse con tecnologías (§21). Solo proyectos propios ya presentados en
 * P004 y este mismo portafolio. UNBROKEN QR Commerce (proyecto de cliente, sin permiso), RONP Smart
 * Key y RONP Ecosystem NO se incluyen ni siquiera como registros ocultos: el contenido local viaja en
 * el JavaScript publicado. Se agregarán cuando su publicación esté autorizada.
 */
export const TECHNOLOGY_PROJECTS: readonly TechnologyProject[] = [
  {
    id: 'ronp-dev-studio',
    slug: 'ronp-dev-studio',
    name: 'RONP Dev Studio',
    summary: {
      es: 'Este portafolio: React + TypeScript y API Spring Boot, con CI en GitHub Actions.',
      en: 'This portfolio: React + TypeScript and a Spring Boot API, with CI on GitHub Actions.',
    },
    displayOrder: 1,
    verification: 'pending',
    visible: true,
  },
  {
    id: 'ronp-agent-center',
    slug: 'ronp-agent-center',
    name: 'RONP Agent Center',
    summary: {
      es: 'Orquestador multiagente con IA para tareas de desarrollo.',
      en: 'AI multi-agent orchestrator for development tasks.',
    },
    displayOrder: 2,
    verification: 'pending',
    visible: true,
  },
  {
    id: 'ronp-gym',
    slug: 'ronp-gym',
    name: 'RONP Gym',
    summary: {
      es: 'SaaS multiempresa para la gestión de gimnasios.',
      en: 'Multi-tenant SaaS for gym management.',
    },
    displayOrder: 3,
    verification: 'pending',
    visible: true,
  },
];

const uses = (
  projectId: string,
  status: ProjectImplementationStatus,
  ids: readonly string[],
): TechnologyProjectAssociation[] =>
  ids.map((technologyId) => ({
    technologyId,
    projectId,
    implementationStatus: status,
    verification: 'pending',
    visible: true,
  }));

/**
 * Uso de cada tecnología por proyecto. Este portafolio: lo que está en el repositorio. RONP Agent
 * Center: lo que consta en sus registros. RONP Gym: todo «por confirmar» (sin registros a la vista).
 */
export const TECHNOLOGY_PROJECT_ASSOCIATIONS: readonly TechnologyProjectAssociation[] = [
  ...uses('ronp-dev-studio', 'implemented', [
    'react',
    'typescript',
    'vite',
    'react-router',
    'html',
    'css',
    'design-systems',
    'ui-design',
    'java',
    'spring-boot',
    'spring-security',
    'maven',
    'rest-apis',
    'api-design',
    'api-security',
    'hexagonal',
    'modular-monolith',
    'git',
    'github',
    'github-actions',
    'claude-code',
  ]),
  ...uses('ronp-dev-studio', 'planned', ['postgresql', 'flyway', 'nginx', 'systemd']),
  ...uses('ronp-dev-studio', 'pendingConfirmation', ['codex']),
  ...uses('ronp-agent-center', 'implemented', [
    'ai-agents',
    'multi-agent',
    'agent-skills',
    'claude-code',
    'codex',
    'task-automation',
    'raspberry-pi',
  ]),
  ...uses('ronp-agent-center', 'pendingConfirmation', ['linux', 'github', 'llm']),
  ...uses('ronp-gym', 'pendingConfirmation', ['java', 'spring-boot', 'react', 'hexagonal', 'postgresql']),
  ...uses('ronp-gym', 'planned', ['react-native']),
];
