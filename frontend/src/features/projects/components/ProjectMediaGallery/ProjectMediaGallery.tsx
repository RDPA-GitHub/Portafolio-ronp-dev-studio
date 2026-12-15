import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectBranding, ProjectMediaView } from '../../types/project.types';
import { ProjectVisual } from '../ProjectVisual/ProjectVisual';
import styles from './ProjectMediaGallery.module.css';

interface Props {
  readonly name: string;
  readonly branding: ProjectBranding;
  readonly media: readonly ProjectMediaView[];
}

const SWIPE = 48;

/**
 * Galería multimedia reutilizable (§17): imagen principal, anterior/siguiente, posición,
 * miniaturas, vista ampliada, textos alternativos y leyendas. Operable con teclado (flechas,
 * Inicio/Fin) y con el dedo (deslizar); los gestos nunca son el único medio. Las imágenes solo se
 * descargan al mostrarse; un video se carga bajo demanda, con controles y sin audio automático.
 */
export function ProjectMediaGallery({ name, branding, media }: Props) {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const start = useRef<number | null>(null);
  const count = media.length;
  const current = media[Math.min(index, Math.max(count - 1, 0))];

  // Vista ampliada: Escape la cierra primero (sin cerrar la vista previa) y el foco vuelve al botón.
  useEffect(() => {
    if (!expanded) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setExpanded(false);
      expandButton.current?.focus();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
    };
  }, [expanded]);

  if (!current) return <ProjectVisual name={name} branding={branding} size="preview" />;

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(count - 1, next)));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: count - 1,
    };
    const next = keys[event.key];
    if (next === undefined || count < 2) return;
    event.preventDefault();
    go(next);
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') start.current = event.clientX;
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const from = start.current;
    start.current = null;
    if (from === null) return;
    const dx = event.clientX - from;
    if (Math.abs(dx) > SWIPE) go(index + (dx < 0 ? 1 : -1));
  };

  const position = format(t.projects.mediaPosition, { n: index + 1, total: count });
  return (
    <div
      className={styles.gallery}
      data-expanded={expanded || undefined}
      role="group"
      aria-roledescription={t.projects.mediaGallery}
      aria-label={`${name} · ${position}`}
      onKeyDown={onKeyDown}
    >
      <figure className={styles.figure}>
        <div
          className={styles.stage}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            start.current = null;
          }}
        >
          {current.format === 'video' ? (
            <video
              key={current.id}
              className={styles.video}
              controls
              preload="none"
              playsInline
              width={current.source.width}
              height={current.source.height}
              {...(current.poster ? { poster: current.poster.src } : {})}
              aria-label={current.alt}
            >
              <source src={current.source.src} />
            </video>
          ) : (
            <ProjectVisual key={current.id} name={name} branding={branding} media={current} size="preview" />
          )}
          {count > 1 && (
            <>
              <button
                type="button"
                className={styles.nav}
                data-side="prev"
                disabled={index === 0}
                onClick={() => {
                  go(index - 1);
                }}
              >
                <ChevronLeft aria-hidden="true" focusable="false" />
                <span className="visually-hidden">{t.projects.mediaPrevious}</span>
              </button>
              <button
                type="button"
                className={styles.nav}
                data-side="next"
                disabled={index === count - 1}
                onClick={() => {
                  go(index + 1);
                }}
              >
                <ChevronRight aria-hidden="true" focusable="false" />
                <span className="visually-hidden">{t.projects.mediaNext}</span>
              </button>
            </>
          )}
        </div>
        <figcaption className={styles.caption}>
          <span>
            {current.caption}
            {current.mediaType !== 'implementationCapture' && (
              <span className={styles.kind}> · {t.projects.mediaType[current.mediaType]}</span>
            )}
          </span>
          <span className={styles.tools}>
            <span className={styles.position} aria-live="polite">
              {position}
            </span>
            <button
              ref={expandButton}
              type="button"
              className={styles.expand}
              aria-pressed={expanded}
              onClick={() => {
                setExpanded((x) => !x);
              }}
            >
              {expanded ? (
                <Minimize2 aria-hidden="true" focusable="false" />
              ) : (
                <Maximize2 aria-hidden="true" focusable="false" />
              )}
              {expanded ? t.projects.mediaCollapse : t.projects.mediaExpand}
            </button>
          </span>
        </figcaption>
      </figure>
      {count > 1 && (
        <ul className={styles.thumbs} aria-label={t.projects.mediaThumbnails}>
          {media.map((m, i) => (
            <li key={m.id}>
              <button
                type="button"
                className={styles.thumb}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => {
                  setIndex(i);
                }}
              >
                <img
                  src={(m.poster ?? m.thumbnail).src}
                  width={m.thumbnail.width}
                  height={m.thumbnail.height}
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
                <span className="visually-hidden">
                  {format(t.projects.mediaGoTo, { n: i + 1, caption: m.caption })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
