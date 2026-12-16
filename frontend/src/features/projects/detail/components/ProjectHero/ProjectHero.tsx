import { ArrowUpRight, ChevronRight, LayoutGrid, Network, Images } from 'lucide-react';
import { ViewTransition, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { PageContainer } from '../../../../../components/layout/PageContainer/PageContainer';
import { buttonClass } from '../../../../../components/ui/Button/buttonClass';
import { localePath } from '../../../../../i18n/config';
import { useI18n } from '../../../../../i18n/i18n-context';
import { scrollToSection } from '../../../../../utils/motion';
import { ProjectStatus } from '../../../components/ProjectStatus/ProjectStatus';
import { ProjectTechnologyStack } from '../../../components/ProjectTechnologyStack/ProjectTechnologyStack';
import { ProjectVisual } from '../../../components/ProjectVisual/ProjectVisual';
import { projectVisualTransition } from '../../../lib/branding';
import type { ProjectView } from '../../../types/project.types';
import styles from './ProjectHero.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/** Nombre compartido con la tarjeta de la galería: la imagen viaja de la tarjeta al Hero. */

interface Props {
  readonly project: ProjectView;
  readonly categories: string;
  /** Búsqueda de la galería de origen (filtros) para el regreso. */
  readonly gallerySearch: string;
  readonly hasCaseStudy: boolean;
  readonly anchors: {
    readonly architecture: boolean;
    readonly interfaces: boolean;
    readonly features: boolean;
  };
}

function AnchorAction({
  id,
  variant,
  icon,
  children,
}: {
  readonly id: string;
  readonly variant: 'primary' | 'secondary';
  readonly icon: ReactNode;
  readonly children: string;
}) {
  return (
    <a
      href={`#${id}`}
      className={buttonClass(variant, 'md')}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        event.preventDefault();
        scrollToSection(id);
      }}
    >
      {icon}
      <span>{children}</span>
    </a>
  );
}

/**
 * Project Hero (§9): presentación editorial (izquierda) y composición del producto (derecha) sobre
 * un fondo con su identidad. Solo acciones con destino real: anclas a secciones existentes y
 * enlaces públicos validados del catálogo.
 */
export function ProjectHero({ project, categories, gallerySearch, hasCaseStudy, anchors }: Props) {
  const { locale, t } = useI18n();
  const cst = useCaseStudyText();
  const c = cst;
  const gallery = `${localePath(locale, 'proyectos')}${gallerySearch}`;
  return (
    <div className={styles.hero}>
      <div className={styles.glow} aria-hidden="true" />
      <PageContainer>
        <nav aria-label={c.breadcrumb} className={styles.breadcrumbs}>
          <ol>
            <li>
              <Link to={localePath(locale, '')}>{c.home}</Link>
              <ChevronRight aria-hidden="true" focusable="false" />
            </li>
            <li>
              <Link to={gallery}>{c.projects}</Link>
              <ChevronRight aria-hidden="true" focusable="false" />
            </li>
            <li>
              <span aria-current="page">{project.name}</span>
            </li>
          </ol>
        </nav>
        <div className={styles.layout}>
          <div className={styles.info}>
            <p className={styles.eyebrow} data-enter="">
              <span>{c.eyebrow}</span>
              <span aria-hidden="true">·</span>
              <span>{categories}</span>
            </p>
            <h1 className={styles.title}>{project.name}</h1>
            <p className={styles.value} data-enter="">
              {project.valueProposition}
            </p>
            <p className={styles.text} data-enter="">
              {project.shortDescription}
            </p>
            <div className={styles.status} data-enter="">
              <ProjectStatus development={project.developmentStatus} deployment={project.deploymentStatus} />
              {hasCaseStudy && <span className={styles.review}>{c.reviewBadge}</span>}
            </div>
            <div data-enter="">
              <ProjectTechnologyStack technologies={project.technologies} max={6} />
            </div>
            <div className={styles.actions} data-enter="">
              {anchors.architecture && (
                <AnchorAction id="arquitectura" variant="primary" icon={<Network aria-hidden="true" />}>
                  {c.actionArchitecture}
                </AnchorAction>
              )}
              {anchors.interfaces && (
                <AnchorAction
                  id="interfaces"
                  variant={anchors.architecture ? 'secondary' : 'primary'}
                  icon={<Images aria-hidden="true" />}
                >
                  {c.actionInterfaces}
                </AnchorAction>
              )}
              {anchors.features && (
                <AnchorAction
                  id="funcionalidades"
                  variant="secondary"
                  icon={<LayoutGrid aria-hidden="true" />}
                >
                  {c.actionFeatures}
                </AnchorAction>
              )}
              {project.links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClass('ghost', 'md')}
                >
                  <span>{link.label ?? t.projects.link[link.kind]}</span>
                  <ArrowUpRight aria-hidden="true" />
                  <span className="visually-hidden"> ({t.projects.opensNewTab})</span>
                </a>
              ))}
            </div>
          </div>
          <ViewTransition name={projectVisualTransition(project.slug)} default="none" share="project-share">
            <div className={styles.visual}>
              <ProjectVisual
                name={project.name}
                branding={project.branding}
                media={project.media[0]}
                size="stage"
                priority
              />
            </div>
          </ViewTransition>
        </div>
      </PageContainer>
    </div>
  );
}
