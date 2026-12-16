import type { ReactNode } from 'react';
import { statusTone } from '../../lib/presentation';
import type { ImplementationStatus } from '../../types/caseStudy.types';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/** Estado de implementación siempre con texto (el color nunca es el único medio). */
export function StatusBadge({ status }: { readonly status: ImplementationStatus }) {
  const cst = useCaseStudyText();
  return (
    <span className={styles.badge} data-tone={statusTone(status)}>
      {cst.status[status]}
    </span>
  );
}

/** Etiqueta genérica con tono (decisiones, hitos, evidencias). */
export function Tag({
  tone = 'neutral',
  children,
}: {
  readonly tone?: 'built' | 'progress' | 'planned' | 'off' | 'neutral';
  readonly children: ReactNode;
}) {
  return (
    <span className={styles.badge} data-tone={tone}>
      {children}
    </span>
  );
}
