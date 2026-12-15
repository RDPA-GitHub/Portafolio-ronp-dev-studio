import { RotateCcw } from 'lucide-react';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { DevelopmentMethodologyStep } from '../../types/about.types';
import { AboutIcon } from '../AboutIcon/AboutIcon';
import styles from './DevelopmentMethodology.module.css';

/**
 * Metodología como pestañas (patrón WAI-ARIA Tabs, activación automática): horizontal en
 * escritorio, vertical en móvil. La última fase vuelve visualmente a la primera (mejora continua).
 */
export function DevelopmentMethodology({ steps }: { readonly steps: readonly DevelopmentMethodologyStep[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();
  const current = steps[index];
  if (!current) return null;

  const select = (next: number) => {
    const wrapped = (next + steps.length) % steps.length;
    setIndex(wrapped);
    tabs.current[wrapped]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: steps.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    select(target);
  };

  const first = steps[0];
  const isLast = index === steps.length - 1;

  return (
    <SectionContainer
      id="metodologia"
      eyebrow={t.about.methodEyebrow}
      title={t.about.methodTitle}
      description={t.about.methodLead}
      variant="subtle"
      width="wide"
    >
      <div className={styles.flow} data-reveal>
        <div className={styles.tabs} role="tablist" aria-label={t.about.methodTabsLabel}>
          {steps.map((step, i) => (
            <button
              key={step.id}
              ref={(element) => {
                tabs.current[i] = element;
              }}
              id={`${baseId}-tab-${step.id}`}
              type="button"
              role="tab"
              className={styles.tab}
              aria-selected={i === index}
              aria-controls={`${baseId}-panel`}
              tabIndex={i === index ? 0 : -1}
              data-done={i < index || undefined}
              onClick={() => {
                setIndex(i);
              }}
              onKeyDown={onKeyDown}
            >
              <span className={styles.dot}>
                <AboutIcon id={step.icon} />
              </span>
              <span className={styles.tabText}>
                <span className={styles.tabNumber}>{String(i + 1).padStart(2, '0')}</span>
                {step.title}
              </span>
            </button>
          ))}
        </div>

        <p className={styles.loop} data-highlight={isLast || undefined}>
          <RotateCcw aria-hidden="true" />
          <span>{t.about.methodLoop}</span>
        </p>

        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          className={styles.panel}
          aria-labelledby={`${baseId}-tab-${current.id}`}
          tabIndex={0}
        >
          <div key={current.id} className={styles.panelBody}>
            <p className={styles.step}>
              {format(t.about.methodStep, { n: String(index + 1), total: String(steps.length) })}
            </p>
            <h3 className={styles.panelTitle}>{current.title}</h3>
            <p className={styles.summary}>{current.summary}</p>
            <ul className={styles.points}>
              {current.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            {isLast && first ? (
              <p className={styles.next}>
                <RotateCcw aria-hidden="true" /> {first.title}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </SectionContainer>
  );
}
