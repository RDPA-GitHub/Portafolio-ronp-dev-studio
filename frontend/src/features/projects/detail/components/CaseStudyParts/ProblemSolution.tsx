import { Lightbulb, Target } from 'lucide-react';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import type { Localized } from '../../../../technology/types/technology.types';
import { useTr } from '../../lib/presentation';
import type { ProblemSolution as Model } from '../../types/caseStudy.types';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

function List({
  title,
  items,
  note,
}: {
  readonly title: string;
  readonly items: readonly Localized[];
  readonly note?: string;
}) {
  const tr = useTr();
  if (items.length === 0) return null;
  return (
    <div className={styles.block}>
      <h4 className={styles.blockTitle}>{title}</h4>
      {note && <p className={styles.note}>{note}</p>}
      <ul className={styles.bullets}>
        {items.map((i) => (
          <li key={i.es}>{tr(i)}</li>
        ))}
      </ul>
    </div>
  );
}

/** Problem & Solution (§11): dos bloques; los beneficios esperados nunca se presentan como resultados. */
export function ProblemSolution({ model }: { readonly model: Model }) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  return (
    <SectionContainer id="problema" eyebrow={c.problemEyebrow} title={c.problemTitle} variant="subtle">
      <div className={styles.twoUp}>
        <article className={styles.panel} data-kind="problem">
          <h3 className={styles.panelTitle}>
            <Target aria-hidden="true" focusable="false" />
            {c.problem}
          </h3>
          <div className={styles.block}>
            <h4 className={styles.blockTitle}>{c.context}</h4>
            <p>{tr(model.problem.context)}</p>
          </div>
          <div className={styles.block}>
            <h4 className={styles.blockTitle}>{c.need}</h4>
            <p>{tr(model.problem.need)}</p>
          </div>
          <List title={c.limitations} items={model.problem.limitations} />
          <List title={c.requirements} items={model.problem.requirements} />
          <List title={c.objectives} items={model.problem.objectives} />
        </article>
        <article className={styles.panel} data-kind="solution">
          <h3 className={styles.panelTitle}>
            <Lightbulb aria-hidden="true" focusable="false" />
            {c.solution}
          </h3>
          <div className={styles.block}>
            <h4 className={styles.blockTitle}>{c.approach}</h4>
            <p>{tr(model.solution.approach)}</p>
          </div>
          <div className={styles.block}>
            <h4 className={styles.blockTitle}>{c.architecture}</h4>
            <p>{tr(model.solution.architecture)}</p>
          </div>
          <List title={c.highlights} items={model.solution.highlights} />
          <List title={c.expectedBenefits} items={model.solution.expectedBenefits} note={c.expectedNote} />
          <List title={c.differentiators} items={model.solution.differentiators} />
        </article>
      </div>
    </SectionContainer>
  );
}
