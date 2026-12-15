import { Target } from 'lucide-react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProfessionalObjective } from '../../types/about.types';
import { AboutIcon } from '../AboutIcon/AboutIcon';
import styles from './ProfessionalObjectives.module.css';

/**
 * Objetivos en evolución. Se distinguen de capacidades y logros por texto («Objetivo»),
 * borde discontinuo e ícono de meta: nunca se presentan como algo ya alcanzado.
 */
export function ProfessionalObjectives({
  objectives,
}: {
  readonly objectives: readonly ProfessionalObjective[];
}) {
  const { t } = useI18n();
  if (objectives.length === 0) return null;
  return (
    <SectionContainer
      id="objetivos"
      eyebrow={t.about.objectivesEyebrow}
      title={t.about.objectivesTitle}
      description={t.about.objectivesLead}
      width="wide"
      spacing="compact"
    >
      <ul className={styles.list} data-reveal>
        {objectives.map((objective) => (
          <li key={objective.id} className={styles.item}>
            <AboutIcon id={objective.icon} className={styles.icon} />
            <span className={styles.text}>{objective.title}</span>
            <span className={styles.badge}>
              <Target aria-hidden="true" />
              {t.about.objectiveBadge}
            </span>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
