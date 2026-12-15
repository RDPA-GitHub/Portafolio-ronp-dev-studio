import type { TechnologyKnowledgeStatus } from '../types/technology.types';

/**
 * Configuración de los estados de conocimiento (§10): orden de presentación y si pueden mostrarse
 * en una publicación pública. «Pendiente de validación» nunca se presenta como capacidad confirmada:
 * en publicación pública se oculta aunque el registro estuviera verificado.
 * El estado NO influye en la posición del nodo en el mapa.
 */
export interface KnowledgeStatusConfig {
  readonly id: TechnologyKnowledgeStatus;
  readonly order: number;
  readonly publicRelease: boolean;
}

export const KNOWLEDGE_STATUSES: readonly KnowledgeStatusConfig[] = [
  { id: 'professionalVerified', order: 1, publicRelease: true },
  { id: 'ownProjects', order: 2, publicRelease: true },
  { id: 'learning', order: 3, publicRelease: true },
  { id: 'research', order: 4, publicRelease: true },
  { id: 'planned', order: 5, publicRelease: true },
  { id: 'pendingValidation', order: 6, publicRelease: false },
];
