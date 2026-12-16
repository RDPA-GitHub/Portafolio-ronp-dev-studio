import { ChevronLeft, ChevronRight, LogOut, Pause, Play, RotateCcw } from 'lucide-react';
import { format } from '../../../../../i18n/config';
import { useTr } from '../../lib/presentation';
import type { ArchitectureFlow } from '../../types/caseStudy.types';
import styles from './ArchitectureExplorer.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

interface Props {
  readonly flows: readonly ArchitectureFlow[];
  readonly activeId: string | null;
  readonly step: number;
  readonly playing: boolean;
  readonly onChoose: (id: string) => void;
  readonly onStep: (step: number) => void;
  readonly onPlay: (playing: boolean) => void;
  readonly onExit: () => void;
}

/**
 * Data Flow Explorer (§18): elegir un recorrido, avanzar, retroceder, reproducir, pausar y reiniciar.
 * Cada paso se resalta en el diagrama. Es una explicación: no consulta ningún sistema real.
 */
export function DataFlowExplorer({
  flows,
  activeId,
  step,
  playing,
  onChoose,
  onStep,
  onPlay,
  onExit,
}: Props) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const active = flows.find((f) => f.id === activeId);
  const total = active?.steps.length ?? 0;

  return (
    <section id="flujos" className={styles.flows} aria-labelledby="flows-title">
      <div className={styles.flowsHead}>
        <p className={styles.eyebrow}>{c.flowsEyebrow}</p>
        <h3 id="flows-title" className={styles.flowsTitle}>
          {c.flowsTitle}
        </h3>
        <p className={styles.flowsLead}>{c.flowsLead}</p>
      </div>
      <div className={styles.flowsLayout}>
        <ul className={styles.flowList} aria-label={c.flowsList}>
          {flows.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                className={styles.flowButton}
                aria-pressed={activeId === f.id}
                onClick={() => {
                  onChoose(f.id);
                }}
              >
                <span className={styles.flowName}>{tr(f.name)}</span>
                <span className={styles.flowKind} data-kind={f.kind}>
                  {f.kind === 'verified' ? c.flowVerified : c.flowConceptual}
                </span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.flowDetail}>
          {!active ? (
            <p className={styles.flowEmpty}>{c.flowChoose}</p>
          ) : (
            <>
              <p className={styles.flowDescription}>{tr(active.description)}</p>
              <p className={styles.flowEvidence}>
                <span>{c.evidenceKind[active.evidence.kind]}</span> {tr(active.evidence.text)}
              </p>
              <div className={styles.flowControls}>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => {
                    onStep(step - 1);
                  }}
                  disabled={step === 0}
                  aria-label={c.flowPrevious}
                >
                  <ChevronLeft aria-hidden="true" focusable="false" />
                </button>
                <button
                  type="button"
                  className={styles.playButton}
                  aria-pressed={playing}
                  onClick={() => {
                    onPlay(!playing);
                  }}
                >
                  {playing ? (
                    <Pause aria-hidden="true" focusable="false" />
                  ) : (
                    <Play aria-hidden="true" focusable="false" />
                  )}
                  {playing ? c.flowPause : c.flowPlay}
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={() => {
                    onStep(step + 1);
                  }}
                  disabled={step >= total - 1}
                  aria-label={c.flowNext}
                >
                  <ChevronRight aria-hidden="true" focusable="false" />
                </button>
                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => {
                    onStep(0);
                  }}
                >
                  <RotateCcw aria-hidden="true" focusable="false" />
                  {c.flowReset}
                </button>
                <button type="button" className={styles.textButton} onClick={onExit}>
                  <LogOut aria-hidden="true" focusable="false" />
                  {c.flowExit}
                </button>
                <span className={styles.flowPosition} aria-live="polite">
                  {format(c.flowStep, { n: step + 1, total })}
                </span>
              </div>
              <ol className={styles.steps} aria-label={c.flowSteps}>
                {active.steps.map((s, i) => (
                  <li
                    key={`${s.nodeId}-${String(i)}`}
                    aria-current={i === step ? 'step' : undefined}
                    data-done={i < step || undefined}
                  >
                    <button
                      type="button"
                      className={styles.stepButton}
                      onClick={() => {
                        onStep(i);
                      }}
                    >
                      <span className={styles.stepNumber}>{i + 1}</span>
                      <span>{tr(s.text)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
