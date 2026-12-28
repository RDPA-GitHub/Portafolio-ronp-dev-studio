import { Check, ChevronLeft, ChevronRight, Gift, Pause, Play, RotateCcw } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../../../components/ui/Button/Button';
import { useSceneActivity } from '../../../hooks/useSceneActivity';
import { format } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { JourneyScene } from './JourneyScene';
import { JOURNEY_TEXTS } from './texts';
import styles from './ProjectJourney.module.css';

const reducedMotion = () =>
  typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Demostración interactiva del proceso con un proyecto de ejemplo: un seguimiento por etapas (al
 * estilo del seguimiento de un envío) y un teléfono que cuenta cada etapa como «historias», con
 * barras de progreso, notificación y escena animada.
 *
 * - El avance automático lo marca la animación CSS de la barra activa (`animationend`): pausar es
 *   detener la animación, y fuera de pantalla o con la pestaña oculta se detiene sola (useSceneActivity).
 * - WCAG 2.2.2: botón Pausar/Reproducir; mantener el cursor sobre el teléfono también pausa.
 * - Movimiento reducido: sin reproducción automática ni animaciones; navegación manual por etapas.
 */
export function ProjectJourney() {
  const { locale } = useI18n();
  const t = JOURNEY_TEXTS[locale];
  const total = t.steps.length;
  const [reduced] = useState(reducedMotion);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  /** Cambia en cada visita a una etapa: reinicia sus animaciones aunque sea la misma. */
  const [visit, setVisit] = useState(0);
  const phone = useRef<HTMLDivElement>(null);
  useSceneActivity(phone);

  const go = (target: number) => {
    setIndex(((target % total) + total) % total);
    setVisit((v) => v + 1);
  };
  const step = t.steps[index];
  if (!step) return null;
  const status = (i: number) => (i < index ? t.statusDone : i === index ? t.statusNow : t.statusNext);

  return (
    <div className={styles.journey} data-playing={(playing && !reduced) || undefined}>
      <div className={styles.tracking}>
        <div className={styles.trackingHead}>
          <span className={styles.sample}>{t.sampleBadge}</span>
          <p className={styles.project}>{t.sampleProject}</p>
          <p className={styles.percent}>
            {format(t.progress, { n: String(Math.round(((index + 1) / total) * 100)) })}
          </p>
          <progress className={styles.progress} value={index + 1} max={total} aria-label={t.trackerLabel} />
        </div>
        <ol className={styles.tracker} aria-label={t.trackerLabel}>
          {t.steps.map((s, i) => (
            <li key={s.scene} data-state={i < index ? 'done' : i === index ? 'now' : 'next'}>
              <button
                type="button"
                className={styles.trackerStep}
                aria-current={i === index ? 'step' : undefined}
                onClick={() => {
                  go(i);
                }}
              >
                <span className={styles.dot} aria-hidden="true">
                  {i < index ? <Check /> : i + 1}
                </span>
                <span className={styles.stepName}>{s.label}</span>
                <span className={styles.stepStatus}>{status(i)}</span>
              </button>
            </li>
          ))}
        </ol>
        <ul className={styles.badges}>
          {t.badges.map((badge) => (
            <li key={badge}>{badge}</li>
          ))}
        </ul>
      </div>

      <div className={styles.stage}>
        <figure className={styles.figure}>
          <div className={styles.phone} ref={phone}>
            <div className={styles.bars} aria-hidden="true">
              {t.steps.map((s, i) => (
                <span key={s.scene} data-state={i < index ? 'done' : i === index ? 'now' : 'next'}>
                  {i === index && (
                    <span
                      key={visit}
                      className={styles.fill}
                      onAnimationEnd={(event) => {
                        if (event.target === event.currentTarget && playing && !reduced) go(index + 1);
                      }}
                    />
                  )}
                </span>
              ))}
            </div>
            <div className={styles.storyHead} aria-hidden="true">
              <span className={styles.avatar}>R</span>
              <span className={styles.storyBrand}>{t.brand}</span>
              <span className={styles.storyMeta}>
                {t.sampleProject} · {t.now}
              </span>
            </div>
            <div key={`notice-${String(visit)}`} className={styles.notice} aria-hidden="true">
              <span className={styles.noticeIcon}>R</span>
              <span className={styles.noticeBody}>
                <span className={styles.noticeTop}>
                  <strong>{t.brand}</strong> <span>{t.now}</span>
                </span>
                <span>{step.notice}</span>
              </span>
            </div>
            <div key={`scene-${String(visit)}`} className={styles.screen} aria-hidden="true">
              <JourneyScene scene={step.scene} texts={t.scene} />
            </div>
            <button
              type="button"
              className={styles.tapPrev}
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => {
                go(index - 1);
              }}
            />
            <button
              type="button"
              className={styles.tapNext}
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => {
                go(index + 1);
              }}
            />
          </div>
          <figcaption className={styles.caption} aria-live={playing && !reduced ? 'off' : 'polite'}>
            <span className={styles.count}>
              {format(t.stepLabel, { n: String(index + 1), total: String(total) })}
            </span>
            <h3 className={styles.captionTitle}>{step.title}</h3>
            <p className={styles.captionText}>{step.text}</p>
            <p className={styles.deliverable}>
              <Gift aria-hidden="true" focusable="false" />
              <span>
                {t.deliverableLabel}: <strong>{step.deliverable}</strong>
              </span>
            </p>
          </figcaption>
        </figure>

        <div className={styles.controls} role="group" aria-label={t.controlsLabel}>
          <Button
            size="sm"
            aria-label={t.previous}
            iconStart={<ChevronLeft aria-hidden="true" />}
            onClick={() => {
              go(index - 1);
            }}
          >
            <span className={styles.controlText}>{t.previous}</span>
          </Button>
          {!reduced && (
            <Button
              size="sm"
              variant="primary"
              iconStart={playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
              onClick={() => {
                setPlaying((p) => !p);
              }}
            >
              {playing ? t.pause : t.play}
            </Button>
          )}
          <Button
            size="sm"
            aria-label={t.next}
            iconEnd={<ChevronRight aria-hidden="true" />}
            onClick={() => {
              go(index + 1);
            }}
          >
            <span className={styles.controlText}>{t.next}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            iconStart={<RotateCcw aria-hidden="true" />}
            onClick={() => {
              go(0);
              if (!reduced) setPlaying(true);
            }}
          >
            {t.restart}
          </Button>
        </div>
      </div>
    </div>
  );
}
