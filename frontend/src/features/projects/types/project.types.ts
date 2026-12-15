import type { VerificationStatus } from '../../../services/content/publication';
import type {
  CatalogRecord,
  Localized,
  ProjectImplementationStatus,
  TechnologyGlyphId,
} from '../../technology/types/technology.types';

/**
 * Catálogo compartido de proyectos (P007): una sola fuente para la portada (proyectos destacados),
 * Skills (uso de tecnologías por proyecto), la galería, el ecosistema y los casos de estudio (P008).
 * Hoy local; en P012 llegará desde la API con este mismo contrato y en P013–P015 se administrará.
 *
 * Las tecnologías de cada proyecto NO se repiten aquí: viven en el catálogo tecnológico (P006) como
 * `TechnologyProjectAssociation` (= ProjectTechnology), con su estado de implementación.
 */

/** Clasificación abierta: un id estable (no una enumeración cerrada) para poder agregar otras. */
export type ProjectCategoryId = string;

export interface ProjectCategory extends CatalogRecord {
  readonly id: ProjectCategoryId;
  readonly slug: string;
  readonly name: Localized;
  readonly description: Localized;
  readonly glyph: TechnologyGlyphId;
  readonly displayOrder: number;
}

/** 1 · Estado de desarrollo del producto. `unconfirmed` = sin evidencia: nunca se adivina. */
export type ProjectDevelopmentStatus =
  | 'concept'
  | 'planning'
  | 'design'
  | 'prototype'
  | 'inDevelopment'
  | 'testing'
  | 'beta'
  | 'production'
  | 'maintenance'
  | 'completed'
  | 'archived'
  | 'unconfirmed';

/** 2 · Dónde está desplegado (independiente del desarrollo). */
export type ProjectDeploymentStatus =
  'notDeployed' | 'privatePreview' | 'internalUse' | 'staging' | 'production' | 'unconfirmed';

/** 3 · Estado de la ficha en el portafolio (no del producto). */
export type ProjectPublicationStatus = 'draft' | 'inReview' | 'published' | 'archived';

/**
 * Visibilidad del proyecto. Un proyecto privado NO se escribe en el catálogo local (viajaría en el
 * JavaScript publicado aunque se ocultara): la validación lo rechaza y la resolución lo descarta.
 */
export type ProjectVisibility = 'public' | 'private';

export type ProjectProductType =
  'webPlatform' | 'saas' | 'mobileApp' | 'aiSystem' | 'devTool' | 'iotSolution';

export type ProjectCaseStudyStatus = 'available' | 'inPreparation' | 'none';

/** Identidad propia del producto: sus colores, no los del portafolio. */
export interface ProjectBranding {
  /** Degradado de la composición de marca (de su identidad original). */
  readonly gradient: readonly [string, string];
  /** Acento para bordes y detalles. */
  readonly accent: string;
  /** Fondo profundo de la composición (texto claro encima). */
  readonly surface: string;
  /** Logotipo autorizado incorporado; si no hay, monograma tipográfico. */
  readonly logo: 'ronp-isotype' | null;
  readonly monogram: string;
}

export type ProjectLinkKind = 'website' | 'repository' | 'demo' | 'appStore' | 'documentation' | 'video';

export interface ProjectLink extends CatalogRecord {
  readonly kind: ProjectLinkKind;
  /** Solo https, sin credenciales ni direcciones internas (lo comprueba la validación). */
  readonly href: string;
  readonly label?: Localized;
}

/** Naturaleza del recurso: se muestra siempre que no sea una captura real. */
export type ProjectMediaType =
  | 'implementationCapture'
  | 'conceptDesign'
  | 'visualPrototype'
  | 'promotionalMockup'
  | 'technicalDiagram'
  | 'realDemo';

export interface MediaSource {
  readonly src: string;
  readonly width: number;
  readonly height: number;
}

export interface ProjectMedia extends CatalogRecord {
  readonly id: string;
  readonly projectId: string;
  readonly mediaType: ProjectMediaType;
  readonly format: 'image' | 'video';
  /** Imagen completa (o video). */
  readonly source: MediaSource;
  /** Miniatura liviana para tarjetas y miniaturas (nunca la imagen completa). */
  readonly thumbnail: MediaSource;
  /** Póster de un video (carga bajo demanda). */
  readonly poster?: MediaSource;
  readonly altText: Localized;
  readonly caption: Localized;
  readonly displayOrder: number;
  /** El propietario autorizó publicar este recurso (además de `verification`). */
  readonly publicationAuthorized: boolean;
}

export type ProjectRelationshipType =
  | 'belongsToEcosystem'
  | 'sharesPlatform'
  | 'sharesTechnology'
  | 'integratesService'
  | 'complements'
  | 'dependsOn'
  | 'familyMember'
  | 'independent';

export interface ProjectRelationship extends CatalogRecord {
  readonly id: string;
  readonly sourceProjectId: string;
  readonly targetProjectId: string;
  readonly relationshipType: ProjectRelationshipType;
  readonly description?: Localized;
  readonly implementationStatus: 'confirmed' | 'planned';
}

/** Agrupación editorial (no técnica) de proyectos para la vista Ecosystem. */
export interface ProjectFamily extends CatalogRecord {
  readonly id: string;
  readonly name: Localized;
  readonly description: Localized;
  readonly displayOrder: number;
}

export interface Project extends CatalogRecord {
  readonly id: string;
  readonly slug: string;
  /** Nombre comercial: no se traduce. */
  readonly name: string;
  readonly shortDescription: Localized;
  readonly description: Localized;
  readonly valueProposition: Localized;
  readonly categoryIds: readonly [ProjectCategoryId, ...ProjectCategoryId[]];
  readonly productType: ProjectProductType;
  readonly familyId: string;
  readonly developmentStatus: ProjectDevelopmentStatus;
  /** Detalle del estado (fase concreta), si se conoce. */
  readonly statusNote?: Localized;
  readonly deploymentStatus: ProjectDeploymentStatus;
  readonly publicationStatus: ProjectPublicationStatus;
  readonly visibility: ProjectVisibility;
  readonly branding: ProjectBranding;
  readonly mediaIds: readonly string[];
  /** Tecnologías a destacar (del catálogo P006); el resto se cuenta como «+N». */
  readonly highlightTechnologyIds: readonly string[];
  readonly featured: boolean;
  readonly featuredOrder?: number;
  readonly displayOrder: number;
  readonly links: readonly ProjectLink[];
  readonly caseStudy: ProjectCaseStudyStatus;
  readonly tags: readonly string[];
  /** Solo fechas verificadas (ISO). Sin fecha, el orden por actualización no se ofrece. */
  readonly createdAt?: string;
  readonly updatedAt?: string;
}

/** Catálogo crudo, tal como lo entregará la API. */
export interface ProjectCatalogSource {
  readonly categories: readonly ProjectCategory[];
  readonly families: readonly ProjectFamily[];
  readonly projects: readonly Project[];
  readonly media: readonly ProjectMedia[];
  readonly relationships: readonly ProjectRelationship[];
}

/* ── Vista resuelta: filtrada por la política de publicación, traducida y unida a P006 ───── */

export interface ProjectCategoryView {
  readonly id: ProjectCategoryId;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly glyph: TechnologyGlyphId;
}

export interface ProjectMediaView {
  readonly id: string;
  readonly mediaType: ProjectMediaType;
  readonly format: 'image' | 'video';
  readonly source: MediaSource;
  readonly thumbnail: MediaSource;
  readonly poster?: MediaSource;
  readonly alt: string;
  readonly caption: string;
}

/** Tecnología usada por un proyecto (= ProjectTechnology), resuelta desde el catálogo P006. */
export interface ProjectTechnologyView {
  readonly id: string;
  readonly name: string;
  readonly status: ProjectImplementationStatus;
  readonly highlighted: boolean;
}

export interface ProjectLinkView {
  readonly kind: ProjectLinkKind;
  readonly href: string;
  readonly label?: string;
}

export interface ProjectRelationshipView {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly type: ProjectRelationshipType;
  readonly status: 'confirmed' | 'planned';
  readonly description?: string;
}

export interface ProjectFamilyView {
  readonly id: string;
  readonly name: string;
  readonly description: string;
}

export interface ProjectView {
  readonly id: string;
  /** Para rotular lo pendiente de aprobación (la política ya excluyó lo no publicable). */
  readonly verification: VerificationStatus;
  readonly slug: string;
  readonly name: string;
  readonly shortDescription: string;
  readonly description: string;
  readonly valueProposition: string;
  readonly categoryIds: readonly ProjectCategoryId[];
  readonly productType: ProjectProductType;
  readonly familyId: string;
  readonly developmentStatus: ProjectDevelopmentStatus;
  readonly statusNote?: string;
  readonly deploymentStatus: ProjectDeploymentStatus;
  readonly branding: ProjectBranding;
  readonly media: readonly ProjectMediaView[];
  readonly technologies: readonly ProjectTechnologyView[];
  readonly featured: boolean;
  readonly featuredOrder?: number;
  readonly displayOrder: number;
  readonly links: readonly ProjectLinkView[];
  readonly caseStudy: ProjectCaseStudyStatus;
  readonly tags: readonly string[];
  readonly updatedAt?: string;
}

export interface ProjectCatalog {
  readonly categories: readonly ProjectCategoryView[];
  readonly families: readonly ProjectFamilyView[];
  readonly projects: readonly ProjectView[];
  readonly relationships: readonly ProjectRelationshipView[];
}

export type { Localized, VerificationStatus };
