import { ExternalLink } from 'lucide-react';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { useTr } from '../../lib/presentation';
import type { ProjectDemo as Demo } from '../../types/caseStudy.types';
import { Tag } from './StatusBadge';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/**
 * Demostraciones autorizadas (§29). Sin demostraciones, la sección no existe. Un destino externo
 * (ya validado: https, origen público) se abre aparte, sin acceso a esta página (noopener).
 */
export function ProjectDemo({ demos }: { readonly demos: readonly Demo[] }) {
  const { t } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  return (
    <SectionContainer id="demos" eyebrow={c.demosEyebrow} title={c.demosTitle}>
      <ul className={styles.cards}>
        {demos.map((d) => (
          <li key={d.id} className={styles.card}>
            <h3 className={styles.cardTitle}>{tr(d.title)}</h3>
            <p className={styles.small}>{tr(d.description)}</p>
            {d.syntheticData && <Tag tone="neutral">{c.demoSynthetic}</Tag>}
            {d.href && (
              <a className={styles.inlineLink} href={d.href} target="_blank" rel="noopener noreferrer">
                {tr(d.title)}
                <ExternalLink aria-hidden="true" focusable="false" />
                <span className="visually-hidden"> ({t.projects.opensNewTab})</span>
              </a>
            )}
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
