import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { ProjectStatus } from '../../../components/ProjectStatus/ProjectStatus';
import type { ProjectView } from '../../../types/project.types';
import { formatDate, useTr } from '../../lib/presentation';
import type { CaseStudyOverview } from '../../types/caseStudy.types';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/** Resumen ejecutivo (§10): ficha del proyecto con datos confirmados; lo no confirmado no aparece. */
export function ProjectOverview({
  project,
  overview,
}: {
  readonly project: ProjectView;
  readonly overview: CaseStudyOverview;
}) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const o = cst.overview;
  const main = project.technologies.filter((tech) => tech.highlighted).map((tech) => tech.name);
  return (
    <SectionContainer id="resumen" eyebrow={cst.overviewEyebrow} title={cst.overviewTitle}>
      <dl className={styles.facts}>
        <div>
          <dt>{o.productType}</dt>
          <dd>{cst.ownership[overview.ownership]}</dd>
        </div>
        <div className={styles.wide}>
          <dt>{o.purpose}</dt>
          <dd>{tr(overview.purpose)}</dd>
        </div>
        <div>
          <dt>{o.audience}</dt>
          <dd>
            <ul className={styles.plain}>
              {overview.audience.map((a) => (
                <li key={a.es}>{tr(a)}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div className={styles.wide}>
          <dt>{o.scope}</dt>
          <dd>{tr(overview.scope)}</dd>
        </div>
        <div className={styles.wide}>
          <dt>{o.role}</dt>
          <dd>{tr(overview.authorRole)}</dd>
        </div>
        <div>
          <dt>{o.developmentType}</dt>
          <dd>{tr(overview.developmentType)}</dd>
        </div>
        <div>
          <dt>{o.status}</dt>
          <dd>
            <ProjectStatus
              development={project.developmentStatus}
              deployment={project.deploymentStatus}
              size="sm"
            />
          </dd>
        </div>
        {main.length > 0 && (
          <div>
            <dt>{o.technologies}</dt>
            <dd>{main.join(' · ')}</dd>
          </div>
        )}
        {overview.platforms.length > 0 && (
          <div>
            <dt>{o.platforms}</dt>
            <dd>
              <ul className={styles.plain}>
                {overview.platforms.map((pl) => (
                  <li key={pl.es}>{tr(pl)}</li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        {overview.startedAt && (
          <div>
            <dt>{o.startedAt}</dt>
            <dd>
              <time dateTime={overview.startedAt}>{formatDate(overview.startedAt, locale)}</time>
            </dd>
          </div>
        )}
        {overview.lastVerifiedAt && (
          <div>
            <dt>{o.lastVerifiedAt}</dt>
            <dd>
              <time dateTime={overview.lastVerifiedAt}>{formatDate(overview.lastVerifiedAt, locale)}</time>
            </dd>
          </div>
        )}
      </dl>
    </SectionContainer>
  );
}
