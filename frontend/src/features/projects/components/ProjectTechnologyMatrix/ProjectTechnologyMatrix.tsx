import { CalendarClock, CircleCheck, CircleDashed, Minus } from 'lucide-react';
import { useId, memo } from 'react';
import { Link } from 'react-router';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectImplementationStatus } from '../../../technology/types/technology.types';
import type { ProjectCatalog } from '../../types/project.types';
import styles from './ProjectTechnologyMatrix.module.css';

const ICONS: Partial<Record<ProjectImplementationStatus, typeof CircleCheck>> = {
  implemented: CircleCheck,
  planned: CalendarClock,
  pendingConfirmation: CircleDashed,
  evaluated: CircleDashed,
};

/**
 * Relación entre proyectos y tecnologías (§7.8, §22): tabla real (accesible, con encabezados de
 * fila y columna) de las tecnologías destacadas o compartidas, con el estado en cada proyecto
 * (ícono + texto). Cada tecnología abre su detalle en Technology Universe.
 */
function ProjectTechnologyMatrixBase({ catalog }: { readonly catalog: ProjectCatalog }) {
  const { locale, t } = useI18n();
  const captionId = useId();
  const counts = new Map<string, number>();
  for (const p of catalog.projects)
    for (const x of p.technologies) counts.set(x.id, (counts.get(x.id) ?? 0) + 1);
  const rows = [
    ...new Map(
      catalog.projects
        .flatMap((p) => p.technologies)
        .filter((x) => x.status !== 'discarded' && (x.highlighted || (counts.get(x.id) ?? 0) > 1))
        .map((x) => [x.id, x.name] as const),
    ).entries(),
  ].sort((a, b) => (counts.get(b[0]) ?? 0) - (counts.get(a[0]) ?? 0));
  if (rows.length === 0 || catalog.projects.length === 0) return null;

  return (
    <SectionContainer
      id="tecnologias"
      eyebrow={t.projects.matrixEyebrow}
      title={t.projects.matrixTitle}
      description={t.projects.matrixLead}
    >
      <div className={styles.scroller} role="region" aria-labelledby={captionId} tabIndex={0}>
        <table className={styles.table}>
          <caption id={captionId} className="visually-hidden">
            {t.projects.matrixCaption}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t.projects.matrixTechnology}</th>
              {catalog.projects.map((p) => (
                <th key={p.id} scope="col" style={{ borderTopColor: p.branding.accent }}>
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([id, name]) => (
              <tr key={id}>
                <th scope="row">
                  <Link to={`${localePath(locale, 'skills')}?tecnologia=${encodeURIComponent(id)}#universo`}>
                    {name}
                  </Link>
                </th>
                {catalog.projects.map((p) => {
                  const use = p.technologies.find((x) => x.id === id);
                  const Icon = use ? (ICONS[use.status] ?? Minus) : Minus;
                  return (
                    <td key={p.id} data-status={use?.status ?? 'none'}>
                      <span className={styles.cell}>
                        <Icon aria-hidden="true" focusable="false" />
                        {use ? (
                          t.projects.technologyStatus[use.status]
                        ) : (
                          <span className="visually-hidden">{t.projects.matrixNone}</span>
                        )}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionContainer>
  );
}

/** Memoizado: filtrar o buscar no vuelve a renderizarlo si sus datos no cambian. */
export const ProjectTechnologyMatrix = memo(ProjectTechnologyMatrixBase);
