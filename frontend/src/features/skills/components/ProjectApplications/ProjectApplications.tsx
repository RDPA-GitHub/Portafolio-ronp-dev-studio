import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { Link } from 'react-router';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type {
  ProjectImplementationStatus,
  TechnologyCatalog,
} from '../../../technology/types/technology.types';
import styles from '../SkillsSections.module.css';

const ORDER: readonly ProjectImplementationStatus[] = [
  'implemented',
  'planned',
  'evaluated',
  'discarded',
  'pendingConfirmation',
];

interface Props {
  readonly catalog: TechnologyCatalog;
  readonly onOpen: (id: string) => void;
}

/**
 * Aplicación en proyectos (§21): por proyecto, qué tecnologías están implementadas, planificadas o
 * por confirmar. Solo proyectos propios publicables; nunca se afirma un uso sin estado explícito.
 */
export function ProjectApplications({ catalog, onOpen }: Props) {
  const { locale, t } = useI18n();
  const projects = catalog.projects
    .map((project) => ({
      project,
      groups: ORDER.map((status) => ({
        status,
        items: catalog.technologies.filter((x) =>
          x.projects.some((u) => u.projectId === project.id && u.status === status),
        ),
      })).filter((g) => g.items.length > 0),
    }))
    .filter((p) => p.groups.length > 0);
  if (projects.length === 0) return null;
  return (
    <SectionContainer
      variant="subtle"
      eyebrow={t.skills.projectsEyebrow}
      title={t.skills.projectsTitle}
      description={t.skills.projectsLead}
    >
      <ul className={styles.projects}>
        {projects.map(({ project, groups }) => (
          <li key={project.id} className={styles.project} data-reveal="">
            <h3 className={styles.projectTitle}>{project.name}</h3>
            <p className={styles.projectSummary}>{project.summary}</p>
            <dl className={styles.projectGroups}>
              {groups.map((g) => (
                <div key={g.status} data-status={g.status}>
                  <dt>{t.skills.projectStatus[g.status]}</dt>
                  <dd>
                    <ul className={styles.techChips}>
                      {g.items.map((x) => (
                        <li key={x.id}>
                          <button
                            type="button"
                            className={styles.techChip}
                            onClick={() => {
                              onOpen(x.id);
                            }}
                          >
                            {x.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
            <Link
              className={styles.projectNote}
              to={`${localePath(locale, 'proyectos')}?proyecto=${project.slug}`}
            >
              {t.skills.projectsDetail}
              <span className="visually-hidden">: {project.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
