import { useId, useRef } from 'react';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import { usePointerDepth } from '../../hooks/usePointerDepth';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import type { FeaturedTechnology, HeroContent } from '../../types/home.types';
import { AmbientBackground } from '../../../../components/decor/AmbientBackground/AmbientBackground';
import { HeroBrandVisual } from '../HeroBrandVisual/HeroBrandVisual';
import { HeroIntroduction } from '../HeroIntroduction/HeroIntroduction';
import { ScrollIndicator } from '../ScrollIndicator/ScrollIndicator';
import styles from './HeroSection.module.css';

interface Props {
  readonly content: HeroContent;
  readonly stack: readonly FeaturedTechnology[];
  /** Ancla de la sección siguiente (indicador de desplazamiento). */
  readonly nextId: string;
}

/** Hero: presentación profesional (izquierda) + experiencia visual de marca (derecha). */
export function HeroSection({ content, stack, nextId }: Props) {
  const { t } = useI18n();
  const titleId = useId();
  const section = useRef<HTMLElement>(null);
  useSceneActivity(section);
  usePointerDepth(section, section);
  return (
    <section ref={section} className={styles.hero} aria-labelledby={titleId}>
      <AmbientBackground />
      <PageContainer className={styles.inner}>
        <HeroIntroduction content={content} stack={stack} titleId={titleId} />
        <HeroBrandVisual />
      </PageContainer>
      <ScrollIndicator targetId={nextId} label={t.home.scrollHint} />
    </section>
  );
}
