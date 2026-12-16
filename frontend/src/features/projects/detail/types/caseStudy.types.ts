import type { CatalogRecord, Localized } from '../../../technology/types/technology.types';

/**
 * Contratos de RONP Project Intelligence (P008): el caso de estudio de un proyecto.
 *
 * Reglas del modelo:
 * - Se cuelga del catálogo compartido (P007) por `projectId`; nunca repite nombre, estado ni
 *   multimedia del proyecto: los referencia.
 * - Tecnologías: ids del catálogo tecnológico (P006); nunca se copian registros.
 * - Cada registro lleva `verification` + `visible` (misma política de publicación del sitio).
 * - La arquitectura es información, no dibujo: sin coordenadas. La posición la calcula el
 *   visualizador a partir de las relaciones.
 * - Hoy el contenido es local; en P012 llegará por `GET /api/v1/projects/{slug}` con este contrato.
 */

/** Estado de implementación (funcionalidades, componentes, conexiones, controles). */
export type ImplementationStatus =
  | 'planned'
  | 'inDesign'
  | 'inDevelopment'
  | 'implemented'
  | 'tested'
  | 'inProduction'
  | 'disabled'
  | 'pendingValidation';

/** De dónde sale una afirmación: el visitante distingue lo comprobado de lo conceptual. */
export type EvidenceKind = 'tests' | 'repository' | 'documentation' | 'measurement' | 'concept';

export interface EvidenceNote {
  readonly kind: EvidenceKind;
  readonly text: Localized;
}

/** Tipo de proyecto según la participación real del autor (§10). */
export type ProjectOwnership = 'own' | 'collaborative' | 'professional' | 'thirdParty' | 'experimental';

export interface CaseStudyOverview {
  readonly ownership: ProjectOwnership;
  readonly purpose: Localized;
  readonly audience: readonly Localized[];
  readonly scope: Localized;
  /** Rol del autor tal como fue confirmado; nunca se deduce. */
  readonly authorRole: Localized;
  readonly developmentType: Localized;
  /** Plataformas comprobadas (no las previstas). */
  readonly platforms: readonly Localized[];
  /** Fechas ISO verificadas (por ejemplo, el primer commit). */
  readonly startedAt?: string;
  readonly lastVerifiedAt?: string;
}

export interface ProblemSolution {
  readonly problem: {
    readonly context: Localized;
    readonly need: Localized;
    readonly limitations: readonly Localized[];
    readonly requirements: readonly Localized[];
    readonly objectives: readonly Localized[];
  };
  readonly solution: {
    readonly approach: Localized;
    readonly architecture: Localized;
    readonly highlights: readonly Localized[];
    /** Beneficios ESPERADOS: nunca se presentan como resultados. */
    readonly expectedBenefits: readonly Localized[];
    readonly differentiators: readonly Localized[];
  };
}

export type FeatureIcon =
  | 'layout'
  | 'user'
  | 'orbit'
  | 'grid'
  | 'network'
  | 'languages'
  | 'palette'
  | 'accessibility'
  | 'test'
  | 'workflow'
  | 'server'
  | 'shield'
  | 'database'
  | 'settings'
  | 'mail'
  | 'file'
  | 'rocket'
  | 'blueprint';

export interface FeatureCategory extends CatalogRecord {
  readonly id: string;
  readonly name: Localized;
}

export interface ProjectFeature extends CatalogRecord {
  readonly id: string;
  readonly categoryId: string;
  readonly name: Localized;
  readonly description: Localized;
  /** Módulo o área del código donde vive. */
  readonly module: string;
  readonly icon: FeatureIcon;
  readonly status: ImplementationStatus;
  readonly dependsOn: readonly string[];
  /** Multimedia del catálogo P007 (ids). */
  readonly mediaIds: readonly string[];
  readonly expectedBenefit: Localized;
  readonly evidence?: EvidenceNote;
}

/* ── Arquitectura ───────────────────────────────────────────────────────────────────── */

/** Etapa de una versión arquitectónica: propuesta, aprobada, implementada, desplegada, histórica. */
export type ArchitectureStage = 'proposed' | 'approved' | 'implemented' | 'deployed' | 'historical';

/** Niveles inspirados en C4. Solo se ofrecen los que tienen datos. */
export type ArchitectureLevel = 'context' | 'containers' | 'components';
export const ARCHITECTURE_LEVELS: readonly ArchitectureLevel[] = ['context', 'containers', 'components'];

export type ArchitectureNodeType =
  | 'person'
  | 'system'
  | 'externalSystem'
  | 'webApp'
  | 'mobileApp'
  | 'api'
  | 'module'
  | 'useCase'
  | 'port'
  | 'adapter'
  | 'domain'
  | 'database'
  | 'messaging'
  | 'proxy'
  | 'infrastructure'
  | 'security'
  | 'aiAgent'
  | 'automation'
  | 'library';

export type RelationshipType =
  | 'http'
  | 'rest'
  | 'internal'
  | 'dataAccess'
  | 'event'
  | 'external'
  | 'dependency'
  | 'implements'
  | 'authentication'
  | 'orchestration'
  | 'agentCommunication'
  | 'build';

export interface ArchitectureNode extends CatalogRecord {
  readonly id: string;
  /** Contenedor al que pertenece (un componente dentro de una aplicación). */
  readonly parentId?: string;
  /** Nombre propio (tecnologías y productos no se traducen) o traducido. */
  readonly name: Localized;
  readonly nodeType: ArchitectureNodeType;
  /** Niveles en los que aparece (una persona aparece en contexto y en contenedores). */
  readonly levels: readonly ArchitectureLevel[];
  readonly description: Localized;
  readonly responsibility: Localized;
  readonly pattern?: Localized;
  readonly technologyIds: readonly string[];
  readonly inputs?: readonly Localized[];
  readonly outputs?: readonly Localized[];
  /** Controles PÚBLICOS (nunca configuración interna). */
  readonly securityNotes?: readonly Localized[];
  readonly decisionIds?: readonly string[];
  readonly implementationStatus: ImplementationStatus;
  readonly evidence: EvidenceNote;
}

export interface ArchitectureEdge extends CatalogRecord {
  readonly id: string;
  readonly sourceId: string;
  readonly targetId: string;
  readonly relationship: RelationshipType;
  readonly direction: 'oneWay' | 'twoWay';
  /** Protocolo conceptual (HTTPS, REST/JSON…), nunca puertos ni direcciones. */
  readonly protocol?: string;
  readonly description: Localized;
  readonly implementationStatus: ImplementationStatus;
}

export interface ArchitectureFlowStep {
  readonly nodeId: string;
  /** Conexión recorrida para llegar a este paso (no en el primero). */
  readonly edgeId?: string;
  readonly text: Localized;
}

export interface ArchitectureFlow extends CatalogRecord {
  readonly id: string;
  readonly name: Localized;
  readonly description: Localized;
  /** Nivel en el que se recorre. */
  readonly level: ArchitectureLevel;
  /** conceptual = explicación; verified = comprobado por pruebas o documentación (ver `evidence`). */
  readonly kind: 'conceptual' | 'verified';
  readonly evidence: EvidenceNote;
  readonly implementationStatus: ImplementationStatus;
  readonly steps: readonly ArchitectureFlowStep[];
}

export interface ArchitectureModel extends CatalogRecord {
  readonly id: string;
  readonly name: Localized;
  readonly stage: ArchitectureStage;
  readonly summary: Localized;
  /** Fecha ISO verificada de la versión (estado del repositorio que describe). */
  readonly asOf?: string;
  readonly nodes: readonly ArchitectureNode[];
  readonly edges: readonly ArchitectureEdge[];
  readonly flows: readonly ArchitectureFlow[];
}

/* ── Decisiones, retos, seguridad, rendimiento, evolución, evidencias, demos ─────────── */

export type DecisionStatus = 'proposed' | 'accepted' | 'superseded' | 'deprecated';

export interface TechnicalDecision extends CatalogRecord {
  readonly id: string;
  /** Referencia del registro de decisión (por ejemplo, ADR-0003). */
  readonly reference?: string;
  readonly title: Localized;
  readonly context: Localized;
  readonly problem: Localized;
  readonly alternatives: readonly Localized[];
  readonly decision: Localized;
  readonly rationale: Localized;
  readonly consequences: readonly Localized[];
  readonly status: DecisionStatus;
  readonly decidedAt?: string;
}

/** Etapa real de una solución: identificada, propuesta, implementada, validada. */
export type ChallengeStage = 'identified' | 'proposed' | 'implemented' | 'validated';

export interface EngineeringChallenge extends CatalogRecord {
  readonly id: string;
  readonly title: Localized;
  readonly context: Localized;
  readonly constraints: readonly Localized[];
  readonly alternatives: readonly Localized[];
  readonly solution: Localized;
  readonly stage: ChallengeStage;
  readonly evidence?: EvidenceNote;
  readonly learning: Localized;
}

export type SecurityArea =
  | 'authentication'
  | 'authorization'
  | 'accessControl'
  | 'validation'
  | 'dataProtection'
  | 'sessions'
  | 'transport'
  | 'audit'
  | 'secrets'
  | 'backups'
  | 'dependencies'
  | 'headers';

export interface SecurityControl extends CatalogRecord {
  readonly id: string;
  readonly area: SecurityArea;
  readonly title: Localized;
  readonly description: Localized;
  readonly status: ImplementationStatus;
  readonly evidence?: EvidenceNote;
}

/** Una medición publicada SIEMPRE con su contexto; un objetivo nunca se presenta como resultado. */
export interface PerformanceMetric extends CatalogRecord {
  readonly id: string;
  readonly kind: 'measurement' | 'objective';
  readonly name: Localized;
  /** Valor textual exacto (un rango medido, «< 2,5»…), tal como consta en la evidencia. */
  readonly value: string;
  readonly unit: string;
  readonly measuredAt?: string;
  readonly environment?: Localized;
  readonly methodology?: Localized;
  readonly conditions?: Localized;
  readonly evidenceId?: string;
}

export interface PerformanceNote extends CatalogRecord {
  readonly id: string;
  readonly title: Localized;
  readonly description: Localized;
  readonly status: ImplementationStatus;
}

export type MilestoneStatus =
  'completed' | 'inProgress' | 'planned' | 'blocked' | 'cancelled' | 'pendingValidation';

export interface ProjectMilestone extends CatalogRecord {
  readonly id: string;
  /** Etapa (P004, v1.2…); sin fecha si no está verificada. */
  readonly stage: string;
  readonly title: Localized;
  readonly description: Localized;
  readonly status: MilestoneStatus;
  readonly date?: string;
  readonly dependsOn?: readonly string[];
}

export type ProjectEvidenceType =
  'testResults' | 'capture' | 'report' | 'milestone' | 'demo' | 'audit' | 'metric' | 'pipeline';

export interface ProjectEvidence extends CatalogRecord {
  readonly id: string;
  readonly type: ProjectEvidenceType;
  readonly title: Localized;
  readonly description: Localized;
  readonly source: Localized;
  readonly date?: string;
  readonly scope: Localized;
  readonly verificationStatus: 'verified' | 'selfReported' | 'pendingReview';
  /** El propietario autorizó publicar esta evidencia. */
  readonly publicationAuthorized: boolean;
}

export type ProjectDemoKind =
  'video' | 'interactiveGallery' | 'prototype' | 'localSimulator' | 'externalDemo' | 'guidedTour';

export interface ProjectDemo extends CatalogRecord {
  readonly id: string;
  readonly kind: ProjectDemoKind;
  readonly title: Localized;
  readonly description: Localized;
  /** Solo https a un origen autorizado (lo comprueba la validación). */
  readonly href?: string;
  readonly syntheticData: boolean;
}

/** Secciones del caso de estudio; la página muestra solo las que tienen contenido. */
export type CaseStudySectionId =
  | 'overview'
  | 'problem'
  | 'features'
  | 'architecture'
  | 'technologies'
  | 'interfaces'
  | 'decisions'
  | 'challenges'
  | 'security'
  | 'performance'
  | 'roadmap'
  | 'evidence'
  | 'demos'
  | 'related';

export interface ProjectCaseStudy extends CatalogRecord {
  readonly id: string;
  readonly projectId: string;
  readonly slug: string;
  readonly overview: CaseStudyOverview;
  readonly problemSolution?: ProblemSolution;
  readonly featureCategories: readonly FeatureCategory[];
  readonly features: readonly ProjectFeature[];
  readonly architectures: readonly ArchitectureModel[];
  readonly technicalDecisions: readonly TechnicalDecision[];
  readonly engineeringChallenges: readonly EngineeringChallenge[];
  readonly securityControls: readonly SecurityControl[];
  readonly performanceMetrics: readonly PerformanceMetric[];
  readonly performanceNotes: readonly PerformanceNote[];
  readonly milestones: readonly ProjectMilestone[];
  readonly evidence: readonly ProjectEvidence[];
  readonly demos: readonly ProjectDemo[];
  /** Orden editorial de secciones (las vacías se omiten igualmente). */
  readonly sectionOrder?: readonly CaseStudySectionId[];
  readonly publicationStatus: 'draft' | 'inReview' | 'published';
  readonly visibility: 'public' | 'private';
}
