import type { ProjectBranding, ProjectMediaView } from '../../projects/types/project.types';
import type { ProfessionalIdentity } from '../../profile/types/profile.types';
import type { TechIconId } from '../../technology/data/techIcons';

export type { EditorialReview } from '../../profile/types/profile.types';

/**
 * Contratos del contenido de la página principal. Hoy los cumple un proveedor local
 * (services/homeContentProvider.ts); más adelante, la API REST con el mismo contrato.
 * El perfil sale de la identidad compartida (features/profile), igual que en Sobre mí.
 */

export interface ProfessionalProfile extends ProfessionalIdentity {
  /** «Hola, soy». */
  readonly greeting: string;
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
export type ProjectContentStatus = 'pending-approval' | 'approved';

export interface FeaturedProject {
  readonly slug: string;
  readonly name: string;
  readonly category: string;
  readonly summary: string;
  /** Monograma para la identidad visual mientras no haya imágenes autorizadas. */
  readonly monogram: string;
  /** Identidad propia del producto (catálogo compartido de proyectos, P007). */
  readonly gradient: readonly [string, string];
  readonly logo: 'ronp-isotype' | null;
  readonly technologies: readonly string[];
  readonly status: ProjectContentStatus;
  /** Identidad y pantalla principal del catálogo de proyectos (captura real o prototipo rotulado). */
  readonly branding: ProjectBranding;
  readonly media?: ProjectMediaView | undefined;
}

export interface ContactCTA {
  readonly title: string;
  readonly text: string;
  readonly action: string;
}

/** Contenido editorial propio de la portada; los proyectos salen del catálogo compartido. */
export type HomeEditorialContent = Omit<HomeContent, 'projects'>;

export interface HomeContent {
  readonly hero: HeroContent;
  readonly technologies: readonly FeaturedTechnology[];
  readonly pillars: readonly EngineeringPillar[];
  readonly projects: readonly FeaturedProject[];
  readonly contact: ContactCTA;
}
