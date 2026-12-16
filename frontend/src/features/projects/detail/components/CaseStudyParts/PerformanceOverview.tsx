import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { formatDate, useTr } from '../../lib/presentation';
import type { PerformanceMetric, PerformanceNote } from '../../types/caseStudy.types';
import { StatusBadge, Tag } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/**
 * Rendimiento (§26): cada medición con valor, unidad, fecha, entorno, método y condiciones; un
 * objetivo se rotula como objetivo. Se publican también las mediciones que NO cumplen el objetivo.
 */
export function PerformanceOverview({
  metrics,
  notes,
}: {
  readonly metrics: readonly PerformanceMetric[];
  readonly notes: readonly PerformanceNote[];
}) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  return (
    <SectionContainer
      id="rendimiento"
      eyebrow={c.performanceEyebrow}
      title={c.performanceTitle}
      description={c.performanceLead}
      variant="subtle"
    >
      {metrics.length > 0 && (
        <ul className={styles.metrics}>
          {metrics.map((m) => (
            <li key={m.id} className={styles.metric} data-kind={m.kind}>
              <Tag tone={m.kind === 'measurement' ? 'built' : 'planned'}>
                {m.kind === 'measurement' ? c.metricMeasured : c.metricObjective}
              </Tag>
              <p className={styles.metricValue}>
                {m.value}
                <span>{m.unit}</span>
              </p>
              <h3 className={styles.metricName}>{tr(m.name)}</h3>
              <dl className={styles.metricFacts}>
                {m.measuredAt && (
                  <div>
                    <dt>{c.metricDate}</dt>
                    <dd>
                      <time dateTime={m.measuredAt}>{formatDate(m.measuredAt, locale)}</time>
                    </dd>
                  </div>
                )}
                {m.environment && (
                  <div>
                    <dt>{c.metricEnvironment}</dt>
                    <dd>{tr(m.environment)}</dd>
                  </div>
                )}
                {m.methodology && (
                  <div>
                    <dt>{c.metricMethod}</dt>
                    <dd>{tr(m.methodology)}</dd>
                  </div>
                )}
                {m.conditions && (
                  <div>
                    <dt>{c.metricConditions}</dt>
                    <dd>{tr(m.conditions)}</dd>
                  </div>
                )}
              </dl>
            </li>
          ))}
        </ul>
      )}
      {notes.length > 0 && (
        <>
          <h3 className={styles.subheading}>{c.performanceNotes}</h3>
          <ul className={styles.notes}>
            {notes.map((n) => (
              <li key={n.id}>
                <div>
                  <h4 className={styles.controlTitle}>{tr(n.title)}</h4>
                  <p className={styles.small}>{tr(n.description)}</p>
                </div>
                <StatusBadge status={n.status} />
              </li>
            ))}
          </ul>
        </>
      )}
    </SectionContainer>
  );
}
