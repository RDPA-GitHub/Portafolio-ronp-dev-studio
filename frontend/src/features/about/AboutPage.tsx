import { ContactCTA } from '../../components/sections/ContactCTA/ContactCTA';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useI18n } from '../../i18n/i18n-context';
import { PROFESSIONAL_IDENTITY } from '../profile/data/professionalIdentity';
import styles from './AboutPage.module.css';
import { AboutHero } from './components/AboutHero/AboutHero';
import { DevelopmentMethodology } from './components/DevelopmentMethodology/DevelopmentMethodology';
import { EngineeringJourney } from './components/EngineeringJourney/EngineeringJourney';
import { EngineeringPhilosophy } from './components/EngineeringPhilosophy/EngineeringPhilosophy';
import { ProfessionalDNA } from './components/ProfessionalDNA/ProfessionalDNA';
import { ProfessionalObjectives } from './components/ProfessionalObjectives/ProfessionalObjectives';
import { ProfessionalProfile } from './components/ProfessionalProfile/ProfessionalProfile';
import { RonpVision } from './components/RonpVision/RonpVision';
import { SpecializationAreas } from './components/SpecializationAreas/SpecializationAreas';
import { useAboutContent } from './hooks/useAboutContent';

/**
 * «Sobre mí» (P005): presentación → perfil → evolución tecnológica → ADN profesional →
 * especialización → filosofía → metodología → visión RONP → objetivos → contacto.
 * Un bloque sin contenido publicable no se muestra (ver services/aboutContentProvider.ts).
 */
export function AboutPage() {
  const { locale, t } = useI18n();
  const content = useAboutContent();
  const identity = content.profile?.identity ?? PROFESSIONAL_IDENTITY[locale];
  useDocumentMeta(t.about.title, t.about.description);
  return (
    <div className={styles.page}>
      <title>{t.about.title}</title>
      <AboutHero hero={content.hero} identity={identity} />
      {content.profile && <ProfessionalProfile profile={content.profile} />}
      {content.journey.length > 0 && <EngineeringJourney items={content.journey} />}
      <ProfessionalDNA nodes={content.dna.nodes} connections={content.dna.connections} />
      <SpecializationAreas areas={content.areas} />
      <EngineeringPhilosophy principles={content.principles} />
      <DevelopmentMethodology steps={content.methodology} />
      {content.vision && <RonpVision vision={content.vision} author={identity.fullName} />}
      <ProfessionalObjectives objectives={content.objectives} />
      {content.cta && (
        <ContactCTA
          content={{
            eyebrow: t.about.ctaEyebrow,
            title: content.cta.title,
            text: content.cta.text,
            action: content.cta.action,
            projectsAction: content.cta.projectsAction,
          }}
        />
      )}
    </div>
  );
}
