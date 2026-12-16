import { ShieldCheck } from 'lucide-react';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { statusTone, useTr } from '../../lib/presentation';
import type { SecurityControl } from '../../types/caseStudy.types';
import { StatusBadge } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

const ORDER = { built: 0, progress: 1, planned: 2, off: 3 } as const;

/** Seguridad (§25): principios y controles públicos con su estado real; nada operativo. */
export function SecurityOverview({ controls }: { readonly controls: readonly SecurityControl[] }) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const sorted = [...controls].sort((a, b) => ORDER[statusTone(a.status)] - ORDER[statusTone(b.status)]);
  return (
    <SectionContainer
      id="seguridad"
      eyebrow={c.securityEyebrow}
      title={c.securityTitle}
      description={c.securityLead}
    >
      <ul className={styles.controls}>
        {sorted.map((ctl) => (
          <li key={ctl.id} className={styles.control} data-tone={statusTone(ctl.status)}>
            <ShieldCheck aria-hidden="true" focusable="false" />
            <div>
              <p className={styles.controlArea}>{c.securityArea[ctl.area]}</p>
              <h3 className={styles.controlTitle}>{tr(ctl.title)}</h3>
              <p className={styles.small}>{tr(ctl.description)}</p>
              {ctl.evidence && (
                <p className={styles.evidence}>
                  <span>{c.evidenceKind[ctl.evidence.kind]}</span> {tr(ctl.evidence.text)}
                </p>
              )}
            </div>
            <StatusBadge status={ctl.status} />
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
