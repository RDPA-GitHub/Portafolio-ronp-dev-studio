import { ArrowRight, ArrowUpRight, Clock3, FolderPlus } from 'lucide-react';
import { Link } from 'react-router';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { format, localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { ProjectVisual } from '../../../projects/components/ProjectVisual/ProjectVisual';
import type { FeaturedProject } from '../../types/home.types';
import styles from './FeaturedProjects.module.css';

/**
 * Proyectos destacados del catálogo, cada uno con su pantalla principal (captura real o prototipo,
 * siempre rotulado). Cada ficha declara su estado de contenido con ícono y texto (no solo color) y
 * lleva a su caso de estudio. Si la grilla queda incompleta, la cierra «Ver todos los proyectos».
 */
export function FeaturedProjects({ items }: { readonly items: readonly FeaturedProject[] }) {
  const { locale, t } = useI18n();
  const projects = items;
  return (
    <SectionContainer
      eyebrow={t.home.projectsEyebrow}
      title={t.home.projectsTitle}
      description={t.home.projectsLead}
      actions={
        <ButtonLink
          to={localePath(locale, 'proyectos')}
          variant="ghost"
          iconEnd={<ArrowRight aria-hidden="true" />}
        >
          {t.home.projectsAll}
        </ButtonLink>
      }
    >
      {projects.length === 0 ? (
        <p className={styles.empty} role="status">
          {t.home.projectsEmpty}
        </p>
      ) : (
        <ul className={styles.grid}>
          {projects.map((project) => (
            <li key={project.slug}>
              <article className={styles.card}>
                <div className={styles.media}>
                  <ProjectVisual
                    name={project.name}
                    branding={project.branding}
                    media={project.media}
                    size="card"
                  />
                </div>
                <div className={styles.body}>
                  <p className={styles.category}>{project.category}</p>
                  <h3 className={styles.name}>
                    <Link
                      className={styles.link}
                      to={localePath(locale, `proyectos/${project.slug}`)}
                      aria-label={format(t.home.projectView, { name: project.name })}
                    >
                      {project.name}
                    </Link>
                  </h3>
                  <p className={styles.summary}>{project.summary}</p>
                  {project.technologies.length > 0 && (
                    <ul className={styles.techs}>
                      {project.technologies.map((tech) => (
                        <li key={tech}>{tech}</li>
                      ))}
                    </ul>
                  )}
                  <div className={styles.footer}>
                    {project.status === 'pending-approval' ? (
                      <span className={styles.status}>
                        <Clock3 aria-hidden="true" />
                        {t.home.projectPending}
                      </span>
                    ) : (
                      <span />
                    )}
                    <span className={styles.more} aria-hidden="true">
                      {t.home.projectViewShort}
                      <ArrowUpRight />
                    </span>
                  </div>
                </div>
              </article>
            </li>
          ))}
          {(projects.length < 3 || projects.length % 3 === 2) && (
            <li>
              <Link className={styles.next} to={localePath(locale, 'proyectos')}>
                <FolderPlus aria-hidden="true" />
                <span className={styles.nextTitle}>{t.home.moreTitle}</span>
                <span className={styles.nextText}>{t.home.moreText}</span>
              </Link>
            </li>
          )}
        </ul>
      )}
    </SectionContainer>
  );
}
