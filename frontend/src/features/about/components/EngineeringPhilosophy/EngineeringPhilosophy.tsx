import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { EngineeringPrinciple } from '../../types/about.types';
import { AboutIcon } from '../AboutIcon/AboutIcon';
import styles from './EngineeringPhilosophy.module.css';

/** Principios como lista editorial numerada (no una cuadrícula de tarjetas). */
export function EngineeringPhilosophy({
  principles,
}: {
  readonly principles: readonly EngineeringPrinciple[];
}) {
  const { t } = useI18n();
  if (principles.length === 0) return null;
  return (
    <SectionContainer
      id="filosofia"
      eyebrow={t.about.philosophyEyebrow}
      title={t.about.philosophyTitle}
      description={t.about.philosophyLead}
      width="wide"
      divider
    >
      <ol className={styles.list} data-reveal>
        {principles.map((principle, index) => (
          <li key={principle.id} className={styles.item}>
            <span className={styles.number} aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className={styles.body}>
              <h3 className={styles.title}>
                <AboutIcon id={principle.icon} className={styles.icon} />
                {principle.title}
              </h3>
              <p className={styles.text}>{principle.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
