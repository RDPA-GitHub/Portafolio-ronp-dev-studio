import { ArrowUpRight, ChevronLeft, ChevronRight, ExternalLink, Orbit, X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectImplementationStatus } from '../../../technology/types/technology.types';
import type { ProjectView } from '../../types/project.types';
import { ProjectMediaGallery } from '../ProjectMediaGallery/ProjectMediaGallery';
import { ProjectStatus } from '../ProjectStatus/ProjectStatus';
import { brandStyle } from '../../lib/branding';
import styles from './ProjectPreview.module.css';

interface Props {
  readonly project: ProjectView;
  readonly categoryName: (id: string) => string;
  /** Proyectos anterior y siguiente dentro de los resultados actuales. */
  readonly previous?: ProjectView | undefined;
  readonly next?: ProjectView | undefined;
  readonly onNavigate: (slug: string) => void;
  readonly onClose: () => void;
  /** A dónde vuelve el foco al cerrar (quien abrió la vista previa). */
  readonly returnFocus: () => HTMLElement | null;
}

const GROUPS: readonly ProjectImplementationStatus[] = [
  'implemented',
  'pendingConfirmation',
  'planned',
  'evaluated',
];
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])';

/**
 * Vista previa rápida (§15), independiente del caso de estudio. Diálogo modal: amplio en
 * escritorio, pantalla completa en móvil. Al abrir, el foco entra (al título); Tab queda dentro;
 * Escape o el botón cerrar lo cierran y el foco vuelve a quien lo abrió (lo gestiona la página).
 * El resto de la página queda inerte mientras está abierto.
 */
export function ProjectPreview({
  project,
  categoryName,
  previous,
  next,
  onNavigate,
  onClose,
  returnFocus,
}: Props) {
  const { locale, t } = useI18n();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // Inercia del fondo (todo lo que no es el diálogo) y bloqueo del desplazamiento mientras está abierto.
  useEffect(() => {
    const own = dialog.current?.closest('body > *');
    const html = document.documentElement;
    const previousOverflow = html.style.overflow;
    const inerted = [...document.body.children].filter((el) => el !== own && !el.hasAttribute('inert'));
    for (const el of inerted) el.setAttribute('inert', '');
    html.style.overflow = 'hidden';
    return () => {
      for (const el of inerted) el.removeAttribute('inert');
      html.style.overflow = previousOverflow;
      // Solo ahora (sin inercia) se puede devolver el foco a quien abrió la vista previa.
      const target = returnFocus();
      const fallback = document.getElementById('galeria-titulo');
      (target?.isConnected ? target : fallback)?.focus({ preventScroll: true });
    };
    // `returnFocus` es estable: el efecto corre al abrir y su limpieza al cerrar.
  }, [returnFocus]);

  // El foco entra al título al abrir y al cambiar de proyecto.
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [project.id]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog.current) return;
      // Visibles y operables: fuera lo oculto (vista ampliada cerrada, paneles plegados) y lo inerte.
      const items = [...dialog.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !el.closest('[hidden], [inert]'),
      );
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === title.current)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const external = project.links;

  return createPortal(
    <div className={styles.backdrop} onClick={onClose} data-testid="project-preview-backdrop">
      <div
        ref={dialog}
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={brandStyle(project.branding)}
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className={styles.header}>
          <div className={styles.heading}>
            <p className={styles.category}>{project.categoryIds.map(categoryName).join(' · ')}</p>
            <h2 id={titleId} ref={title} className={styles.title} tabIndex={-1}>
              {project.name}
            </h2>
          </div>
          <button type="button" className={styles.close} onClick={onClose}>
            <X aria-hidden="true" focusable="false" />
            <span className="visually-hidden">{t.projects.closePreview}</span>
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.media}>
            <ProjectMediaGallery name={project.name} branding={project.branding} media={project.media} />
            {project.media.length === 0 && <p className={styles.note}>{t.projects.noCaptures}</p>}
          </div>

          <div className={styles.content}>
            <p className={styles.value}>{project.valueProposition}</p>
            <p className={styles.description}>{project.description}</p>

            <section className={styles.block} aria-labelledby={`${titleId}-status`}>
              <h3 id={`${titleId}-status`} className={styles.blockTitle}>
                {t.projects.statusTitle}
              </h3>
              <ProjectStatus development={project.developmentStatus} deployment={project.deploymentStatus} />
              {project.statusNote && <p className={styles.note}>{project.statusNote}</p>}
            </section>

            {project.technologies.length > 0 && (
              <section className={styles.block} aria-labelledby={`${titleId}-tech`}>
                <h3 id={`${titleId}-tech`} className={styles.blockTitle}>
                  {t.projects.technologiesTitle}
                </h3>
                {GROUPS.map((status) => {
                  const list = project.technologies.filter((x) => x.status === status);
                  if (list.length === 0) return null;
                  return (
                    <div key={status} className={styles.techGroup}>
                      <p className={styles.techStatus} data-status={status}>
                        {t.projects.technologyStatus[status]}
                      </p>
                      <ul className={styles.techs}>
                        {list.map((tech) => (
                          <li key={tech.id}>
                            <Link
                              className={styles.tech}
                              data-status={status}
                              to={`${localePath(locale, 'skills')}?tecnologia=${encodeURIComponent(tech.id)}#universo`}
                            >
                              {tech.name}
                              <span className="visually-hidden">: {t.projects.openInSkills}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                <p className={styles.hint}>
                  <Orbit aria-hidden="true" focusable="false" /> {t.projects.technologiesHint}
                </p>
              </section>
            )}

            {external.length > 0 && (
              <section className={styles.block} aria-labelledby={`${titleId}-links`}>
                <h3 id={`${titleId}-links`} className={styles.blockTitle}>
                  {t.projects.linksTitle}
                </h3>
                <ul className={styles.links}>
                  {external.map((link) => (
                    <li key={link.href}>
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
                        {link.label ?? t.projects.link[link.kind]}
                        <ExternalLink aria-hidden="true" focusable="false" />
                        <span className="visually-hidden"> ({t.projects.opensNewTab})</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <div className={styles.actions}>
              <ButtonLink
                to={localePath(locale, `proyectos/${project.slug}`)}
                variant="primary"
                iconEnd={<ArrowUpRight aria-hidden="true" />}
              >
                {t.projects.viewProject}
              </ButtonLink>
              <p className={styles.note}>
                {project.caseStudy === 'available'
                  ? t.projects.caseStudyAvailable
                  : t.projects.caseStudyInPreparation}
              </p>
            </div>
          </div>
        </div>

        {(previous ?? next) && (
          <div className={styles.footer}>
            {previous ? (
              <button
                type="button"
                className={styles.step}
                onClick={() => {
                  onNavigate(previous.slug);
                }}
              >
                <ChevronLeft aria-hidden="true" focusable="false" />
                <span>
                  <span className={styles.stepLabel}>{t.projects.previousProject}</span>
                  {previous.name}
                </span>
              </button>
            ) : (
              <span />
            )}
            {next && (
              <button
                type="button"
                className={styles.step}
                data-side="next"
                onClick={() => {
                  onNavigate(next.slug);
                }}
              >
                <span>
                  <span className={styles.stepLabel}>{t.projects.nextProject}</span>
                  {next.name}
                </span>
                <ChevronRight aria-hidden="true" focusable="false" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
