import { PROJECTS } from '../../projects/data/projects';
import type {
  ProjectImplementationStatus,
  TechnologyProject,
  TechnologyProjectAssociation,
} from '../types/technology.types';

/**
 * Proyectos que pueden relacionarse con tecnologías (§21). NO es otro catálogo: se derivan del
 * catálogo compartido de proyectos (features/projects, P007), que decide qué proyectos existen y
 * cuáles se publican. Aquí solo se proyectan los campos que necesita el catálogo tecnológico.
 */
export const TECHNOLOGY_PROJECTS: readonly TechnologyProject[] = PROJECTS.filter(
  (p) => p.visibility === 'public',
).map((p) => ({
  id: p.id,
  slug: p.slug,
  name: p.name,
  summary: p.shortDescription,
  displayOrder: p.displayOrder,
  verification: p.verification,
  visible: p.visible,
}));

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
 * Center: lo que consta en sus registros. RONP Gym: lo que consta en su repositorio (P007): API Java +
 * Spring Boot con Maven y Spring Modulith, SPA React + TypeScript + Vite; móvil y bases de datos
 * relacionales planificadas (el piloto usa repositorios en memoria).
 */
export const TECHNOLOGY_PROJECT_ASSOCIATIONS: readonly TechnologyProjectAssociation[] =
  // Todos pendientes: en una publicación pública (constante de compilación) no entran al bundle.
  import.meta.env.VITE_PUBLIC_RELEASE === 'true'
    ? []
    : [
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
        ...uses('ronp-gym', 'implemented', [
          'java',
          'spring-boot',
          'maven',
          'modular-monolith',
          'react',
          'typescript',
          'vite',
          'git',
        ]),
        ...uses('ronp-gym', 'pendingConfirmation', ['hexagonal', 'rest-apis']),
        ...uses('ronp-gym', 'planned', ['react-native', 'react-native-cli', 'postgresql', 'mariadb']),
        // RONP Digital Task App: lo que consta en su repositorio (README, pom y package.json).
        ...uses('ronp-digital-task-app', 'implemented', [
          'java',
          'spring-boot',
          'spring-security',
          'spring-data-jpa',
          'hibernate',
          'maven',
          'rest-apis',
          'flyway',
          'mariadb',
          'react-native',
          'typescript',
          'mobile-api-integration',
          'authentication',
          'authorization',
          'api-security',
          'git',
          'github',
        ]),
        // UNBROKEN QR Commerce: lo que consta en su repositorio (package.json, pom.xml, README).
        ...uses('unbroken-qr-commerce', 'implemented', [
          'react',
          'typescript',
          'vite',
          'java',
          'spring-boot',
          'spring-security',
          'spring-data-jpa',
          'maven',
          'rest-apis',
          'postgresql',
          'flyway',
          'hexagonal',
          'modular-monolith',
          'nginx',
          'authentication',
          'authorization',
          'api-security',
          'git',
          'github',
        ]),
      ];
