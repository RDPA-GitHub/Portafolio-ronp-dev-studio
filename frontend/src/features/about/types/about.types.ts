import type { Locale } from '../../../i18n/config';
import type { ProfessionalIdentity } from '../../profile/types/profile.types';
import type { AboutIconId } from '../components/AboutIcon/aboutIcons';

/**
 * Contratos del contenido de «Sobre mí» (P005). Hoy los cumple un proveedor local
 * (services/aboutContentProvider.ts); en P012–P015, la API con el mismo contrato.
 *
 * Estado de verificación de cada registro:
 * - verified: validado por el propietario; se publica siempre.
 * - pending: propuesta editorial pendiente de aprobación; se muestra en desarrollo y vista previa,
 *   NUNCA en una publicación pública (VITE_PUBLIC_RELEASE=true) como hecho confirmado.
 * - devOnly: demostración de desarrollo; jamás entra en una build de producción.
 * - unpublishable: dato que no debe publicarse; el proveedor lo descarta siempre.
 */
export type VerificationStatus = 'verified' | 'pending' | 'devOnly' | 'unpublishable';

/** De dónde sale el texto (trazabilidad hacia docs/content/pendientes-validacion.md). */
export type ContentSource = 'owner-p004' | 'owner-p005' | 'owner-confirmed';

export interface ContentRecord {
  readonly id: string;
  readonly order: number;
  readonly visible: boolean;
  readonly verification: VerificationStatus;
  readonly source: ContentSource;
}

export interface AboutHeroContent extends ContentRecord {
  readonly title: string;
  /** «Soy {name}, …»: el nombre se resalta en la vista. */
  readonly introduction: { readonly before: string; readonly after: string };
  readonly description: string;
}

/** Fotografía autorizada (contrato en app/config/profile.ts). null = composición de identidad. */
export type { ProfilePortrait } from '../../../app/config/profile';

export interface ProfessionalProfile extends ContentRecord {
  readonly identity: ProfessionalIdentity;
  readonly paragraphs: readonly string[];
}

export interface EngineeringJourneyItem extends ContentRecord {
  readonly title: string;
  readonly description: string;
  readonly icon: AboutIconId;
}

export type DNANodeId =
  'electronics' | 'backend' | 'frontend' | 'mobile' | 'architecture' | 'infrastructure' | 'security' | 'ai';

export interface ProfessionalDNANode extends ContentRecord {
  readonly id: DNANodeId;
  readonly title: string;
  /** Etiqueta corta para el diagrama. */
  readonly short: string;
  readonly description: string;
  readonly icon: AboutIconId;
}

/** Relación entre dos disciplinas (no un nivel ni un porcentaje). */
export interface ProfessionalDNAConnection {
  readonly from: DNANodeId;
  readonly to: DNANodeId;
}

/** Naturaleza declarada de un área. Nunca «experto» ni «certificado». */
export type AreaNature = 'verified' | 'ownProjects' | 'specialization' | 'learning' | 'research';

export interface SpecializationArea extends ContentRecord {
  readonly title: string;
  readonly description: string;
  readonly icon: AboutIconId;
  readonly nature: AreaNature;
  readonly items: readonly string[];
}

export interface EngineeringPrinciple extends ContentRecord {
  readonly title: string;
  readonly description: string;
  readonly icon: AboutIconId;
}

export interface DevelopmentMethodologyStep extends ContentRecord {
  readonly title: string;
  readonly summary: string;
  readonly points: readonly string[];
  readonly icon: AboutIconId;
}

export interface BrandVision extends ContentRecord {
  readonly statement: string;
  /** Aclara que es una identidad profesional personal, no una empresa constituida. */
  readonly identityNote: string;
}

export interface ProfessionalObjective extends ContentRecord {
  readonly title: string;
  readonly icon: AboutIconId;
}

export interface AboutCTA extends ContentRecord {
  readonly title: string;
  readonly text: string;
  readonly action: string;
  readonly projectsAction: string;
}

export interface AboutContent {
  readonly locale: Locale;
  readonly hero: AboutHeroContent;
  readonly profile: ProfessionalProfile;
  readonly journey: readonly EngineeringJourneyItem[];
  readonly dna: {
    readonly nodes: readonly ProfessionalDNANode[];
    readonly connections: readonly ProfessionalDNAConnection[];
  };
  readonly areas: readonly SpecializationArea[];
  readonly principles: readonly EngineeringPrinciple[];
  readonly methodology: readonly DevelopmentMethodologyStep[];
  readonly vision: BrandVision;
  readonly objectives: readonly ProfessionalObjective[];
  readonly cta: AboutCTA;
}
