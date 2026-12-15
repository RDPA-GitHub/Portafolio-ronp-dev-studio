import type { Locale } from '../../../i18n/config';
import type { VerificationStatus } from '../../../services/content/publication';
import type { TechIconId } from '../data/techIcons';

/**
 * Catálogo tecnológico compartido (P006): una sola fuente de tecnologías, especialidades, relaciones
 * y uso en proyectos para la portada, Sobre mí, Skills, Proyectos, casos de estudio, Tech Lab y el
 * futuro panel administrativo. Hoy local; en P012 llegará desde la API con este mismo contrato.
 *
 * Aquí solo hay datos profesionales. Las coordenadas, el zoom y los estados visuales del grafo
 * viven aparte (features/skills/lib) y nunca se guardan en estos registros.
 */

/** Texto en ambos idiomas: los nombres oficiales de tecnologías NO se traducen (van en `name`). */
export type Localized = Readonly<Record<Locale, string>>;

/** Metadatos comunes de todo registro publicable. */
export interface CatalogRecord {
  readonly verification: VerificationStatus;
  readonly visible: boolean;
}

export type TechnologyCategoryId =
  | 'backend'
  | 'frontend'
  | 'mobile'
  | 'databases'
  | 'architecture'
  | 'devops'
  | 'security'
  | 'ai'
  | 'hardware';

/** Ícono genérico (lucide) para especialidades y tecnologías sin logotipo incorporado. */
export type TechnologyGlyphId =
  | 'server'
  | 'layout'
  | 'smartphone'
  | 'database'
  | 'layers'
  | 'container'
  | 'shield'
  | 'brain'
  | 'cpu'
  | 'network'
  | 'workflow'
  | 'key'
  | 'lock'
  | 'palette'
  | 'git'
  | 'terminal'
  | 'bot'
  | 'sparkles'
  | 'route'
  | 'search'
  | 'box'
  | 'globe'
  | 'cable'
  | 'flask'
  | 'blocks'
  | 'code';

export interface TechnologyCategory extends CatalogRecord {
  readonly id: TechnologyCategoryId;
  readonly name: Localized;
  readonly short: Localized;
  readonly description: Localized;
  readonly glyph: TechnologyGlyphId;
  readonly displayOrder: number;
}

/**
 * Estado de conocimiento cualitativo (§10). Sin porcentajes ni niveles: describe el CONTEXTO en que
 * se aplica la tecnología. Configurable en data/knowledgeStatuses.ts (orden, ícono, publicación).
 */
export type TechnologyKnowledgeStatus =
  'professionalVerified' | 'ownProjects' | 'learning' | 'research' | 'planned' | 'pendingValidation';

export type TechnologyType =
  | 'language'
  | 'framework'
  | 'library'
  | 'tool'
  | 'platform'
  | 'database'
  | 'practice'
  | 'concept'
  | 'hardware'
  | 'aiTool';

/** Cómo se dibuja la tecnología: logotipo incorporado, monograma tipográfico o ícono genérico. */
export type TechnologyIcon =
  | { readonly kind: 'brand'; readonly id: TechIconId }
  | { readonly kind: 'monogram'; readonly text: string }
  | { readonly kind: 'glyph'; readonly id: TechnologyGlyphId };

export interface Technology extends CatalogRecord {
  /** Identificador estable (también es el slug público). */
  readonly id: string;
  readonly slug: string;
  /** Nombre oficial: igual en ambos idiomas, salvo conceptos (`localizedName`). */
  readonly name: string;
  readonly localizedName?: Localized;
  readonly description: Localized;
  /** La primera es la especialidad principal (define su lugar en el mapa). */
  readonly categoryIds: readonly [TechnologyCategoryId, ...TechnologyCategoryId[]];
  readonly aliases: readonly string[];
  readonly icon: TechnologyIcon;
  readonly type: TechnologyType;
  /** Uno o más contextos; el primero es el principal. */
  readonly knowledge: readonly [TechnologyKnowledgeStatus, ...TechnologyKnowledgeStatus[]];
  readonly applicationContext?: Localized;
  /** Solo documentación oficial, https y del propio proyecto. */
  readonly documentationUrl?: string;
  readonly tags: readonly string[];
  readonly displayOrder: number;
}

export type TechnologyRelationshipType =
  | 'dependsOn'
  | 'integratesWith'
  | 'complements'
  | 'partOfArchitecture'
  | 'testing'
  | 'deployment'
  | 'security'
  | 'automation';

export interface TechnologyRelationship extends CatalogRecord {
  readonly id: string;
  readonly sourceTechnologyId: string;
  readonly targetTechnologyId: string;
  readonly relationshipType: TechnologyRelationshipType;
  /** directed: de origen a destino (p. ej. «Spring Boot depende de Java»). */
  readonly direction: 'directed' | 'undirected';
  /** general: relación técnica conocida; project: verificada dentro de un proyecto concreto. */
  readonly scope: { readonly kind: 'general' } | { readonly kind: 'project'; readonly projectId: string };
  readonly description?: Localized;
}

export type ProjectImplementationStatus =
  'implemented' | 'planned' | 'evaluated' | 'discarded' | 'pendingConfirmation';

export interface TechnologyProject extends CatalogRecord {
  readonly id: string;
  /** Ficha del proyecto (P007); se enlaza solo cuando la ficha existe. */
  readonly slug: string;
  readonly name: string;
  readonly summary: Localized;
  readonly displayOrder: number;
}

export interface TechnologyProjectAssociation extends CatalogRecord {
  readonly technologyId: string;
  readonly projectId: string;
  readonly implementationStatus: ProjectImplementationStatus;
  readonly usageDescription?: Localized;
}

/** Catálogo crudo tal como lo entregará la API (sin filtrar ni traducir). */
export interface TechnologyCatalogSource {
  readonly categories: readonly TechnologyCategory[];
  readonly technologies: readonly Technology[];
  readonly relationships: readonly TechnologyRelationship[];
  readonly projects: readonly TechnologyProject[];
  readonly associations: readonly TechnologyProjectAssociation[];
}

/* ── Vista resuelta: ya filtrada por la política de publicación y traducida ─────────────── */

export interface CategoryView {
  readonly id: TechnologyCategoryId;
  readonly name: string;
  readonly short: string;
  readonly description: string;
  readonly glyph: TechnologyGlyphId;
}

export interface ProjectUseView {
  readonly projectId: string;
  readonly projectName: string;
  readonly projectSlug: string;
  readonly status: ProjectImplementationStatus;
  readonly usage?: string;
}

export interface TechnologyView {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly description: string;
  readonly categoryIds: readonly TechnologyCategoryId[];
  readonly aliases: readonly string[];
  readonly icon: TechnologyIcon;
  readonly type: TechnologyType;
  readonly knowledge: readonly TechnologyKnowledgeStatus[];
  readonly applicationContext?: string;
  readonly documentationUrl?: string;
  readonly tags: readonly string[];
  readonly projects: readonly ProjectUseView[];
}

export interface RelationshipView {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly type: TechnologyRelationshipType;
  readonly directed: boolean;
  readonly projectId?: string;
  readonly description?: string;
}

export interface ProjectView {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly summary: string;
}

export interface TechnologyCatalog {
  readonly locale: Locale;
  readonly categories: readonly CategoryView[];
  readonly technologies: readonly TechnologyView[];
  readonly relationships: readonly RelationshipView[];
  readonly projects: readonly ProjectView[];
}
