import type { TechIconId } from '../data/techIcons';

/**
 * Contratos del contenido de la página principal. Hoy los cumple un proveedor local
 * (services/homeContentProvider.ts); más adelante, la API REST con el mismo contrato.
 *
 * `review` indica el estado editorial de cada bloque: «proposal» = texto propuesto por el
 * propietario en P004, pendiente de su validación final (docs/content/pendientes-validacion.md).
 */
export type EditorialReview = 'approved' | 'proposal';

export interface ProfessionalProfile {
  /** «Hola, soy». */
  readonly greeting: string;
  readonly givenName: string;
  /** Se destaca con el degradado de marca. */
  readonly familyName: string;
  /** Especialización: una línea por rol, sin cargos inventados. */
  readonly roles: readonly string[];
  readonly description: string;
  readonly review: EditorialReview;
}

export interface ProfessionalAction {
  readonly label: string;
  /** Texto accesible extra (formato del archivo, disponibilidad). */
  readonly hint?: string;
}

export interface HeroContent {
  readonly profile: ProfessionalProfile;
  readonly primaryAction: ProfessionalAction;
  readonly cvAction: ProfessionalAction & { readonly unavailable: string };
}

export interface FeaturedTechnology {
  readonly id: TechIconId;
  readonly name: string;
  /** Uso dentro del perfil, como texto de ayuda. Sin porcentajes ni niveles. */
  readonly role: string;
}

export type PillarId = 'architecture' | 'security' | 'quality' | 'scalability';

export interface EngineeringPillar {
  readonly id: PillarId;
  readonly title: string;
  readonly points: readonly string[];
}

/** Estado de la ficha pública del proyecto (no del producto): nunca «terminado» sin evidencia. */
export type ProjectContentStatus = 'pending-approval';

export interface FeaturedProject {
  readonly slug: string;
  readonly name: string;
  readonly category: string;
  readonly summary: string;
  /** Monograma para la identidad visual mientras no haya imágenes autorizadas. */
  readonly monogram: string;
  readonly technologies: readonly string[];
  readonly status: ProjectContentStatus;
}

export interface ContactCTA {
  readonly title: string;
  readonly text: string;
  readonly action: string;
}

export interface HomeContent {
  readonly hero: HeroContent;
  readonly technologies: readonly FeaturedTechnology[];
  readonly pillars: readonly EngineeringPillar[];
  readonly projects: readonly FeaturedProject[];
  readonly contact: ContactCTA;
}
