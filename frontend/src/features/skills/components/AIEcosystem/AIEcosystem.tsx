import { Bot, ClipboardList, Code2, ShieldCheck, SearchCheck, UserCheck } from 'lucide-react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { TechnologyView } from '../../../technology/types/technology.types';
import styles from '../SkillsSections.module.css';

const STEP_ICONS = [ClipboardList, Code2, SearchCheck, ShieldCheck, UserCheck] as const;

interface Props {
  readonly technologies: readonly TechnologyView[];
  readonly onOpen: (id: string) => void;
}

/**
 * AI-Powered Engineering Ecosystem (§22): cómo la IA participa del proceso, siempre bajo
 * supervisión humana. Sin tokens, cuotas, configuraciones ni datos operativos de los agentes.
 */
export function AIEcosystem({ technologies, onOpen }: Props) {
  const { t } = useI18n();
  return (
    <SectionContainer eyebrow={t.skills.aiEyebrow} title={t.skills.aiTitle} description={t.skills.aiLead}>
      <div className={styles.ai}>
        <ol className={styles.flow} aria-label={t.skills.aiFlowLabel}>
          {t.skills.aiFlow.map((step, i) => {
            const Icon = STEP_ICONS[i] ?? Bot;
            return (
              <li key={step.title} className={styles.flowStep} data-reveal="">
                <span className={styles.flowIcon} aria-hidden="true">
                  <Icon />
                </span>
                <span className={styles.flowIndex} aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <strong>{step.title}</strong>
                <span>{step.text}</span>
              </li>
            );
          })}
        </ol>
        {technologies.length > 0 && (
          <ul className={styles.techChips}>
            {technologies.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  className={styles.techChip}
                  onClick={() => {
                    onOpen(x.id);
                  }}
                >
                  {x.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </SectionContainer>
  );
}
