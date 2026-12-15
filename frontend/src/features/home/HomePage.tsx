import { ContactCTA } from '../../components/sections/ContactCTA/ContactCTA';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useI18n } from '../../i18n/i18n-context';
import { EngineeringPillars } from './components/EngineeringPillars/EngineeringPillars';
import { FeaturedProjects } from './components/FeaturedProjects/FeaturedProjects';
import { HeroSection } from './components/HeroSection/HeroSection';
import { PortfolioExplore } from './components/PortfolioExplore/PortfolioExplore';
import { TechnologyStack } from './components/TechnologyStack/TechnologyStack';
import { useHomeContent } from './hooks/useHomeContent';

const TECHNOLOGIES_ID = 'tecnologias';
/** Cuántas tecnologías se resumen dentro del Hero (la sección siguiente muestra todas). */
const HERO_STACK_SIZE = 5;

/**
 * Página principal (P004): Hero → tecnologías → principios → proyectos destacados →
 * explorar el portafolio → contacto. El encabezado y el pie los pone PublicLayout.
 */
export function HomePage() {
  const { t } = useI18n();
  const content = useHomeContent();
  useDocumentMeta(t.home.title, t.home.description);
  return (
    <>
      <title>{t.home.title}</title>
      <HeroSection
        content={content.hero}
        stack={content.technologies.slice(0, HERO_STACK_SIZE)}
        nextId={TECHNOLOGIES_ID}
      />
      <TechnologyStack id={TECHNOLOGIES_ID} items={content.technologies} />
      <EngineeringPillars items={content.pillars} />
      <FeaturedProjects items={content.projects} />
      <PortfolioExplore />
      <ContactCTA content={{ ...content.contact, eyebrow: t.home.contactEyebrow }} />
    </>
  );
}
