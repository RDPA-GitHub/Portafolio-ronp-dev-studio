import { ArrowRight, ArrowUpRight, Clock3, FolderPlus } from 'lucide-react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { Isotipo } from '../../../../components/brand/Isotipo';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { format, localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { FeaturedProject } from '../../types/home.types';
import styles from './FeaturedProjects.module.css';

/**
 * Vista previa de proyectos (máx. 3). Cada ficha declara su estado de contenido con ícono y texto
 * (no solo color) y lleva a su ruta de detalle de P003. Galería completa: P007; casos: P008.
 */
export function FeaturedProjects({ items }: { readonly items: readonly FeaturedProject[] }) {
  const { locale, t } = useI18n();
  const projects = items.slice(0, 3);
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
              <article
                className={styles.card}
                style={
                  {
                    '--project-from': project.gradient[0],
                    '--project-to': project.gradient[1],
                  } as CSSProperties
                }
              >
                <div className={styles.media} aria-hidden="true">
                  {project.logo === 'ronp-isotype' ? (
                    <Isotipo className={styles.logo} height="3.25rem" />
                  ) : (
                    <span className={styles.monogram}>{project.monogram}</span>
                  )}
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
          {projects.length < 3 && (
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
