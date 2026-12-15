import type { Locale } from '../../../i18n/config';
import type { ProfessionalIdentity } from '../types/profile.types';

/**
 * Identidad profesional en ambos idiomas. Origen: propuesta del propietario en P004 y P005.
 * No incluye universidad, años, empleadores, clientes ni certificaciones.
 */
export const PROFESSIONAL_IDENTITY: Record<Locale, ProfessionalIdentity> = {
  es: {
    givenName: 'Ronald',
    familyName: 'Peña',
    fullName: 'Ronald Peña',
    formation: 'Ingeniero Electrónico',
    roles: ['Ingeniero Electrónico', 'Backend & Full-Stack Developer'],
    description:
      'Diseño y desarrollo soluciones de software, aplicaciones web y móviles, con enfoque en arquitectura, seguridad, calidad y escalabilidad.',
    review: 'proposal',
  },
  en: {
    givenName: 'Ronald',
    familyName: 'Peña',
    fullName: 'Ronald Peña',
    formation: 'Electronic Engineer',
    roles: ['Electronic Engineer', 'Backend & Full-Stack Developer'],
    description:
      'I design and build software solutions, web and mobile applications, with a focus on architecture, security, quality and scalability.',
    review: 'proposal',
  },
};
