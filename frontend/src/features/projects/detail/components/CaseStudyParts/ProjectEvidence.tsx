import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { formatDate, useTr } from '../../lib/presentation';
import type { ProjectEvidence as Evidence } from '../../types/caseStudy.types';
import { Tag } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/** Evidencias (§28): cada una con fuente, fecha, alcance, verificación y autorización. */
export function ProjectEvidence({ items }: { readonly items: readonly Evidence[] }) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  return (
    <SectionContainer
      id="evidencias"
      eyebrow={c.evidenceEyebrow}
      title={c.evidenceTitle}
      description={c.evidenceLead}
      variant="subtle"
    >
      <ul className={styles.cards}>
        {items.map((e) => (
          <li key={e.id} className={styles.card}>
            <header className={styles.cardHead}>
              <p className={styles.controlArea}>{c.evidenceType[e.type]}</p>
              <Tag tone={e.verificationStatus === 'verified' ? 'built' : 'progress'}>
                {c.evidenceVerification[e.verificationStatus]}
              </Tag>
            </header>
            <h3 className={styles.cardTitle}>{tr(e.title)}</h3>
            <p className={styles.small}>{tr(e.description)}</p>
            <dl className={styles.metricFacts}>
              <div>
                <dt>{c.evidenceSource}</dt>
                <dd>{tr(e.source)}</dd>
              </div>
              <div>
                <dt>{c.evidenceScope}</dt>
                <dd>{tr(e.scope)}</dd>
              </div>
              {e.date && (
                <div>
                  <dt>{c.metricDate}</dt>
                  <dd>
                    <time dateTime={e.date}>{formatDate(e.date, locale)}</time>
                  </dd>
                </div>
              )}
            </dl>
            <p className={styles.note}>
              {e.publicationAuthorized ? c.evidenceAuthorized : c.evidencePendingAuthorization}
            </p>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
