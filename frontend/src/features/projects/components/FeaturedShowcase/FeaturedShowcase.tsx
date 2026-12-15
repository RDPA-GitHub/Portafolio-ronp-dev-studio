import { ArrowUpRight, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import { useRef, useState, type KeyboardEvent, type PointerEvent, memo } from 'react';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { format, localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectView } from '../../types/project.types';
import { ProjectStatus } from '../ProjectStatus/ProjectStatus';
import { ProjectTechnologyStack } from '../ProjectTechnologyStack/ProjectTechnologyStack';
import { ProjectVisual } from '../ProjectVisual/ProjectVisual';
import { brandStyle } from '../../lib/branding';
import styles from './FeaturedShowcase.module.css';

interface Props {
  readonly projects: readonly ProjectView[];
  readonly categoryName: (id: string) => string;
  readonly onPreview: (slug: string, opener: HTMLElement) => void;
}

const SWIPE = 48;

/**
 * Presentación de destacados (§9), de 1 a 3 proyectos en orden editorial. Navegación SOLO manual:
 * botones visibles, puntos con nombre, flechas del teclado y deslizamiento táctil (que nunca es el
 * único medio). Sin reproducción automática. Solo se monta la diapositiva activa: las imágenes de
 * las demás no se descargan hasta que se muestran.
 */
function FeaturedShowcaseBase({ projects, categoryName, onPreview }: Props) {
  const { locale, t } = useI18n();
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const count = projects.length;
  const current = projects[Math.min(index, count - 1)];
  if (!current) return null;
  const go = (next: number) => {
    setIndex((next + count) % count);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (count < 2) return;
    if (event.key === 'ArrowRight') go(index + 1);
    else if (event.key === 'ArrowLeft') go(index - 1);
    else return;
    event.preventDefault();
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch') start.current = { x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    const from = start.current;
    start.current = null;
    if (!from || count < 2) return;
    const dx = event.clientX - from.x;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(event.clientY - from.y) * 1.5)
      go(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section
      className={styles.showcase}
      aria-roledescription={t.projects.carousel}
      aria-labelledby="destacados-title"
      style={brandStyle(current.branding)}
      onKeyDown={onKeyDown}
    >
      <PageContainer width="wide">
        <div className={styles.head}>
          <div>
            <p className={styles.eyebrow}>{t.projects.featuredEyebrow}</p>
            <h2 id="destacados-title" className={styles.title}>
              {t.projects.featuredTitle}
            </h2>
          </div>
          {count > 1 && (
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.arrow}
                onClick={() => {
                  go(index - 1);
                }}
              >
                <ChevronLeft aria-hidden="true" focusable="false" />
                <span className="visually-hidden">{t.projects.previousProject}</span>
              </button>
              <span className={styles.position} aria-hidden="true">
                {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
              <button
                type="button"
                className={styles.arrow}
                onClick={() => {
                  go(index + 1);
                }}
              >
                <ChevronRight aria-hidden="true" focusable="false" />
                <span className="visually-hidden">{t.projects.nextProject}</span>
              </button>
            </div>
          )}
        </div>

        <div
          key={current.id}
          className={styles.slide}
          role="group"
          aria-roledescription={t.projects.slide}
          aria-label={format(t.projects.slideLabel, { n: index + 1, total: count, name: current.name })}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            start.current = null;
          }}
        >
          <div className={styles.info}>
            <p className={styles.category}>{current.categoryIds.map(categoryName).join(' · ')}</p>
            <h3 className={styles.name}>{current.name}</h3>
            <p className={styles.value}>{current.valueProposition}</p>
            <p className={styles.description}>{current.shortDescription}</p>
            <ProjectStatus development={current.developmentStatus} deployment={current.deploymentStatus} />
            <ProjectTechnologyStack technologies={current.technologies} max={5} />
            <div className={styles.actions}>
              <Button
                variant="primary"
                iconStart={<Eye aria-hidden="true" />}
                aria-haspopup="dialog"
                onClick={(event) => {
                  onPreview(current.slug, event.currentTarget);
                }}
              >
                {t.projects.preview}
                <span className="visually-hidden">: {current.name}</span>
              </Button>
              <ButtonLink
                to={localePath(locale, `proyectos/${current.slug}`)}
                variant="secondary"
                iconEnd={<ArrowUpRight aria-hidden="true" />}
              >
                {t.projects.viewProject}
                <span className="visually-hidden">: {current.name}</span>
              </ButtonLink>
              {current.links
                .filter((l) => l.kind === 'demo')
                .map((l) => (
                  <a
                    key={l.href}
                    className={styles.demo}
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t.projects.link.demo}
                    <span className="visually-hidden"> ({t.projects.opensNewTab})</span>
                  </a>
                ))}
            </div>
          </div>
          <div className={styles.stage}>
            <ProjectVisual
              name={current.name}
              branding={current.branding}
              media={current.media[0]}
              size="stage"
              priority={index === 0}
            />
          </div>
        </div>

        {count > 1 && (
          <div className={styles.dots} role="group" aria-label={t.projects.featuredNav}>
            {projects.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={styles.dot}
                aria-current={i === index ? 'true' : undefined}
                style={brandStyle(p.branding)}
                onClick={() => {
                  setIndex(i);
                }}
              >
                <span className={styles.dotBar} aria-hidden="true" />
                <span className={styles.dotName}>{p.name}</span>
              </button>
            ))}
          </div>
        )}
        <p className="visually-hidden" aria-live="polite">
          {format(t.projects.slideLabel, { n: index + 1, total: count, name: current.name })}
        </p>
      </PageContainer>
    </section>
  );
}

/** Memoizado: filtrar o buscar no vuelve a renderizarlo si sus datos no cambian. */
export const FeaturedShowcase = memo(FeaturedShowcaseBase);
