import { useEffect } from 'react';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { decisionAnchor, formatDate, useTr } from '../../lib/presentation';
import type { TechnicalDecision } from '../../types/caseStudy.types';
import { Tag } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/** Abre la decisión indicada por el #ancla (desde el panel de arquitectura o un enlace directo). */
function useOpenFromHash() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id.startsWith('decision-')) return;
      const el = document.getElementById(id);
      if (el instanceof HTMLDetailsElement) el.open = true;
    };
    open();
    window.addEventListener('hashchange', open);
    return () => {
      window.removeEventListener('hashchange', open);
    };
  }, []);
}

/** Decisiones técnicas (§23) en formato ADR resumido, plegables. */
export function TechnicalDecisions({ decisions }: { readonly decisions: readonly TechnicalDecision[] }) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  useOpenFromHash();
  return (
    <SectionContainer
      id="decisiones"
      eyebrow={c.decisionsEyebrow}
      title={c.decisionsTitle}
      description={c.decisionsLead}
    >
      <div className={styles.stack}>
        {decisions.map((d) => (
          <details key={d.id} id={decisionAnchor(d.id)} className={styles.disclosure}>
            <summary>
              <span className={styles.summaryMain}>
                {d.reference && <span className={styles.ref}>{d.reference}</span>}
                <span className={styles.summaryTitle}>{tr(d.title)}</span>
              </span>
              <span className={styles.summaryMeta}>
                <Tag tone={d.status === 'accepted' ? 'built' : 'neutral'}>{c.decisionStatus[d.status]}</Tag>
                {d.decidedAt && <time dateTime={d.decidedAt}>{formatDate(d.decidedAt, locale)}</time>}
              </span>
            </summary>
            <dl className={styles.adr}>
              <div>
                <dt>{c.decisionContext}</dt>
                <dd>{tr(d.context)}</dd>
              </div>
              <div>
                <dt>{c.decisionProblem}</dt>
                <dd>{tr(d.problem)}</dd>
              </div>
              {d.alternatives.length > 0 && (
                <div>
                  <dt>{c.decisionAlternatives}</dt>
                  <dd>
                    <ul className={styles.bullets}>
                      {d.alternatives.map((a) => (
                        <li key={a.es}>{tr(a)}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
              <div className={styles.highlight}>
                <dt>{c.decisionDecision}</dt>
                <dd>{tr(d.decision)}</dd>
              </div>
              <div>
                <dt>{c.decisionRationale}</dt>
                <dd>{tr(d.rationale)}</dd>
              </div>
              {d.consequences.length > 0 && (
                <div>
                  <dt>{c.decisionConsequences}</dt>
                  <dd>
                    <ul className={styles.bullets}>
                      {d.consequences.map((a) => (
                        <li key={a.es}>{tr(a)}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              )}
            </dl>
          </details>
        ))}
      </div>
    </SectionContainer>
  );
}
