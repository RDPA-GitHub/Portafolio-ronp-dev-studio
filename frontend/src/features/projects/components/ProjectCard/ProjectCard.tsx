import { memo, ViewTransition } from 'react';
import { ArrowUpRight, BookOpen, Eye, Star } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { projectVisualTransition } from '../../lib/branding';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectView } from '../../types/project.types';
import { Highlight } from '../Highlight';
import { ProjectStatus } from '../ProjectStatus/ProjectStatus';
import { ProjectTechnologyStack } from '../ProjectTechnologyStack/ProjectTechnologyStack';
import { ProjectVisual } from '../ProjectVisual/ProjectVisual';
import { brandStyle } from '../../lib/branding';
import styles from './ProjectCard.module.css';

interface Props {
  readonly project: ProjectView;
  readonly categoryName: (id: string) => string;
  readonly query?: string;
  readonly onPreview: (slug: string, opener: HTMLElement) => void;
}

/**
 * Tarjeta de proyecto (§14). Toda la tarjeta abre la vista previa: el botón del NOMBRE se extiende
 * sobre ella con un pseudo-elemento, así no hay botones ni enlaces anidados. El enlace a la ficha
 * queda por encima y es independiente. El estado y la naturaleza de la imagen siempre con texto.
 */
function ProjectCardBase({ project, categoryName, query = '', onPreview }: Props) {
  const { locale, t } = useI18n();
  const { search } = useLocation();
  const detail = localePath(locale, `proyectos/${project.slug}`);
  return (
    <article className={styles.card} style={brandStyle(project.branding)} data-project={project.id}>
      {/* La imagen se comparte con el Hero del caso de estudio al navegar (§31); sin la API, nada cambia. */}
      <ViewTransition name={projectVisualTransition(project.slug)} default="none" share="project-share">
        <div className={styles.visual}>
          <ProjectVisual
            name={project.name}
            branding={project.branding}
            media={project.media[0]}
            size="card"
          />
        </div>
      </ViewTransition>
      <div className={styles.body}>
        <p className={styles.meta}>
          <span>{project.categoryIds.map(categoryName).join(' · ')}</span>
          {project.featured && (
            <span className={styles.featured}>
              <Star aria-hidden="true" focusable="false" />
              {t.projects.featuredBadge}
            </span>
          )}
        </p>
        <h3 className={styles.name}>
          <button
            type="button"
            className={styles.open}
            aria-haspopup="dialog"
            onClick={(event) => {
              onPreview(project.slug, event.currentTarget);
            }}
          >
            <Highlight text={project.name} query={query} />
          </button>
        </h3>
        <p className={styles.summary}>
          <Highlight text={project.shortDescription} query={query} />
        </p>
        <ProjectStatus
          development={project.developmentStatus}
          deployment={project.deploymentStatus}
          size="sm"
        />
        <ProjectTechnologyStack technologies={project.technologies} />
        <div className={styles.footer}>
          <span className={styles.preview} aria-hidden="true">
            <Eye focusable="false" />
            {t.projects.preview}
          </span>
          <Link
            className={styles.detail}
            to={detail}
            state={search ? { gallerySearch: search } : undefined}
            aria-label={`${project.caseStudy === 'available' ? t.projects.caseStudy : t.projects.viewProject}: ${project.name}`}
          >
            {project.caseStudy === 'available' ? (
              <>
                <BookOpen aria-hidden="true" focusable="false" />
                {t.projects.caseStudy}
              </>
            ) : (
              <>
                {t.projects.viewProject}
                <ArrowUpRight aria-hidden="true" focusable="false" />
              </>
            )}
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Tarjeta de carga: misma forma que la real (sin saltos de diseño). */
export function ProjectCardSkeleton() {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <span className={styles.skeletonVisual} />
      <span className={styles.skeletonLine} />
      <span className={styles.skeletonLine} data-short="" />
    </div>
  );
}

/** Memoizado: filtrar o buscar no vuelve a renderizarlo si sus datos no cambian. */
export const ProjectCard = memo(ProjectCardBase);
