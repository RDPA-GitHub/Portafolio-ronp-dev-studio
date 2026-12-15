import { useI18n } from '../../../../i18n/i18n-context';
import { format } from '../../../../i18n/config';
import type { ProjectTechnologyView } from '../../types/project.types';
import styles from './ProjectTechnologyStack.module.css';

interface Props {
  readonly technologies: readonly ProjectTechnologyView[];
  /** Máximo visible en espacios amplios; en tarjetas estrechas se muestra uno menos (CSS). */
  readonly max?: number;
}

/**
 * Tecnologías principales de un proyecto (implementadas y destacadas primero). Las demás se
 * agrupan en un indicador «+N» calculado; en tarjetas estrechas se oculta una más y el indicador
 * se ajusta (container query), así el número siempre coincide con lo que no se ve.
 */
export function ProjectTechnologyStack({ technologies, max = 4 }: Props) {
  const { t } = useI18n();
  const shown = technologies.filter((x) => x.status !== 'discarded');
  const visible = shown.slice(0, max);
  const rest = shown.length - visible.length;
  if (shown.length === 0) return null;
  return (
    <div className={styles.wrap}>
      <ul className={styles.list} aria-label={t.projects.technologiesLabel}>
        {visible.map((tech, index) => (
          <li
            key={tech.id}
            className={styles.chip}
            data-status={tech.status}
            data-last={index === visible.length - 1 && visible.length === max ? '' : undefined}
          >
            {tech.name}
            {tech.status !== 'implemented' && (
              <span className="visually-hidden"> ({t.projects.technologyStatus[tech.status]})</span>
            )}
          </li>
        ))}
        {rest > 0 && (
          <li className={styles.more} data-variant="wide">
            <span aria-hidden="true">+{rest}</span>
            <span className="visually-hidden">{format(t.projects.moreTechnologies, { n: rest })}</span>
          </li>
        )}
        {visible.length === max && (
          <li className={styles.more} data-variant="narrow">
            <span aria-hidden="true">+{rest + 1}</span>
            <span className="visually-hidden">{format(t.projects.moreTechnologies, { n: rest + 1 })}</span>
          </li>
        )}
      </ul>
    </div>
  );
}
