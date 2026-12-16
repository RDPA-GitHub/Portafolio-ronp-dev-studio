import { Link } from 'react-router';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { format, localePath } from '../../../../../i18n/config';
import { useI18n } from '../../../../../i18n/i18n-context';
import type { ProjectCatalog, ProjectTechnologyView, ProjectView } from '../../../types/project.types';
import { useTr } from '../../lib/presentation';
import type { ArchitectureNode } from '../../types/caseStudy.types';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

const GROUPS: readonly ProjectTechnologyView['status'][] = [
  'implemented',
  'pendingConfirmation',
  'planned',
  'evaluated',
  'discarded',
];

/**
 * Tecnologías del proyecto (§21) desde el catálogo P006 (mismos ids): estado en este proyecto,
 * componentes de la arquitectura que la usan, otros proyectos que la usan y enlace a su detalle
 * en Technology Universe.
 */
export function CaseStudyTechnologies({
  project,
  catalog,
  nodes,
}: {
  readonly project: ProjectView;
  readonly catalog: ProjectCatalog;
  readonly nodes: readonly ArchitectureNode[];
}) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const others = (id: string) =>
    catalog.projects.filter(
      (p) => p.id !== project.id && p.technologies.some((x) => x.id === id && x.status === 'implemented'),
    );
  return (
    <SectionContainer id="tecnologias" eyebrow={c.techEyebrow} title={c.techTitle} description={c.techLead}>
      <div className={styles.techGroups}>
        {GROUPS.map((status) => {
          const list = project.technologies.filter((x) => x.status === status);
          if (list.length === 0) return null;
          return (
            <section key={status} className={styles.techGroup} aria-labelledby={`tech-${status}`}>
              <h3 id={`tech-${status}`} className={styles.subheading}>
                {c.techGroup[status]} <span className={styles.count}>{list.length}</span>
              </h3>
              <ul className={styles.techList}>
                {list.map((tech) => {
                  const inArch = nodes
                    .filter((n) => n.technologyIds.includes(tech.id))
                    .map((n) => tr(n.name));
                  const also = others(tech.id);
                  return (
                    <li key={tech.id} className={styles.tech} data-status={status} id={`tech-${tech.id}`}>
                      <Link
                        className={styles.techName}
                        to={`${localePath(locale, 'skills')}?tecnologia=${encodeURIComponent(tech.id)}`}
                        aria-label={format(c.techOpen, { name: tech.name })}
                      >
                        {tech.name}
                      </Link>
                      {inArch.length > 0 && (
                        <p className={styles.techMeta}>
                          {format(c.techInArchitecture, { names: inArch.join(', ') })}
                        </p>
                      )}
                      {also.length > 0 && (
                        <p className={styles.techMeta}>
                          {c.techAlsoIn}
                          {also.map((p, i) => (
                            <span key={p.id}>
                              {i > 0 && ', '}
                              <Link to={localePath(locale, `proyectos/${p.slug}`)}>{p.name}</Link>
                            </span>
                          ))}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </SectionContainer>
  );
}
