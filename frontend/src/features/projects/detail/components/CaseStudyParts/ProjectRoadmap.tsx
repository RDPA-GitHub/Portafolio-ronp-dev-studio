import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { formatDate, useTr } from '../../lib/presentation';
import type { MilestoneStatus, ProjectMilestone } from '../../types/caseStudy.types';
import { Tag } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

const TONE: Record<MilestoneStatus, 'built' | 'progress' | 'planned' | 'off' | 'neutral'> = {
  completed: 'built',
  pendingValidation: 'built',
  inProgress: 'progress',
  planned: 'planned',
  blocked: 'off',
  cancelled: 'off',
};

/** Evolución (§27): etapas con estado y fecha verificada; sin porcentajes. */
export function ProjectRoadmap({ milestones }: { readonly milestones: readonly ProjectMilestone[] }) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  return (
    <SectionContainer
      id="evolucion"
      eyebrow={c.roadmapEyebrow}
      title={c.roadmapTitle}
      description={c.roadmapLead}
    >
      <ol className={styles.timeline}>
        {milestones.map((m) => (
          <li
            key={m.id}
            className={styles.milestone}
            data-tone={TONE[m.status]}
            aria-current={m.status === 'inProgress' ? 'step' : undefined}
          >
            <span className={styles.milestoneStage}>{m.stage}</span>
            <div className={styles.milestoneBody}>
              <h3 className={styles.controlTitle}>{tr(m.title)}</h3>
              <p className={styles.small}>{tr(m.description)}</p>
              <p className={styles.milestoneMeta}>
                <Tag tone={TONE[m.status]}>{c.milestoneStatus[m.status]}</Tag>
                {m.date && <time dateTime={m.date}>{formatDate(m.date, locale)}</time>}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </SectionContainer>
  );
}
