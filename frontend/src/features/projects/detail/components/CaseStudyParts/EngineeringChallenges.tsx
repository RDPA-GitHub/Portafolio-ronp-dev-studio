import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useTr } from '../../lib/presentation';
import type { EngineeringChallenge } from '../../types/caseStudy.types';
import { Tag } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

const TONE = {
  identified: 'planned',
  proposed: 'progress',
  implemented: 'built',
  validated: 'built',
} as const;

/** Retos de ingeniería (§24): problema → solución, con la etapa real y su evidencia. */
export function EngineeringChallenges({
  challenges,
}: {
  readonly challenges: readonly EngineeringChallenge[];
}) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  return (
    <SectionContainer id="retos" eyebrow={c.challengesEyebrow} title={c.challengesTitle} variant="subtle">
      <div className={styles.cards}>
        {challenges.map((ch) => (
          <article key={ch.id} className={styles.card}>
            <header className={styles.cardHead}>
              <h3 className={styles.cardTitle}>{tr(ch.title)}</h3>
              <Tag tone={TONE[ch.stage]}>{c.challengeStage[ch.stage]}</Tag>
            </header>
            <p>{tr(ch.context)}</p>
            {ch.constraints.length > 0 && (
              <p className={styles.small}>
                <strong>{c.challengeConstraints}: </strong>
                {ch.constraints.map(tr).join(' · ')}
              </p>
            )}
            {ch.alternatives.length > 0 && (
              <p className={styles.small}>
                <strong>{c.challengeAlternatives}: </strong>
                {ch.alternatives.map(tr).join(' · ')}
              </p>
            )}
            <div className={styles.solution}>
              <h4 className={styles.blockTitle}>{c.challengeSolution}</h4>
              <p>{tr(ch.solution)}</p>
            </div>
            {ch.evidence && (
              <p className={styles.evidence}>
                <span>{c.evidenceKind[ch.evidence.kind]}</span> {tr(ch.evidence.text)}
              </p>
            )}
            <p className={styles.learning}>
              <strong>{c.challengeLearning}: </strong>
              {tr(ch.learning)}
            </p>
          </article>
        ))}
      </div>
    </SectionContainer>
  );
}
