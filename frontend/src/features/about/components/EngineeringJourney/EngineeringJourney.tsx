import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { EngineeringJourneyItem } from '../../types/about.types';
import { AboutIcon } from '../AboutIcon/AboutIcon';
import styles from './EngineeringJourney.module.css';

/**
 * Mapa de evolución tecnológica: horizontal en escritorio, vertical en tablet y móvil.
 * Son áreas de crecimiento e interés, sin fechas: la trayectoria cronológica es de P009.
 */
export function EngineeringJourney({ items }: { readonly items: readonly EngineeringJourneyItem[] }) {
  const { t } = useI18n();
  return (
    <SectionContainer
      id="evolucion"
      eyebrow={t.about.journeyEyebrow}
      title={t.about.journeyTitle}
      description={t.about.journeyLead}
      width="wide"
      className={styles.section}
    >
      <ol className={styles.track} data-reveal>
        {items.map((item, index) => (
          <li key={item.id} className={styles.stage}>
            <span className={styles.node}>
              <AboutIcon id={item.icon} className={styles.icon} />
            </span>
            <span className={styles.step}>{format(t.about.journeyStep, { n: String(index + 1) })}</span>
            <h3 className={styles.title}>{item.title}</h3>
            <p className={styles.text}>{item.description}</p>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
