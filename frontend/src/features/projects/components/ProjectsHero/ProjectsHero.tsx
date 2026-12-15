import { LayoutGrid, Network } from 'lucide-react';
import { useId, useRef } from 'react';
import { AmbientBackground } from '../../../../components/decor/AmbientBackground/AmbientBackground';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { Button, ButtonLink } from '../../../../components/ui/Button/Button';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from '../../../skills/components/SkillsHero/SkillsHero.module.css';
import own from './ProjectsHero.module.css';

export interface ProjectStats {
  readonly projects: number;
  readonly categories: number;
  readonly technologies: number;
}

interface Props {
  /** Indicadores CALCULADOS del catálogo publicado (nunca cifras escritas a mano). */
  readonly stats: ProjectStats | null;
  readonly onEcosystem: (() => void) | null;
}

/**
 * Cabecera compacta de Proyectos (§8): presenta la sección y cede la primera pantalla a los
 * destacados. Sin clientes, usuarios ni años: solo conteos del catálogo publicado.
 */
export function ProjectsHero({ stats, onEcosystem }: Props) {
  const { t } = useI18n();
  const section = useRef<HTMLElement>(null);
  const titleId = useId();
  useSceneActivity(section);
  return (
    <section ref={section} className={styles.hero} aria-labelledby={titleId}>
      <AmbientBackground />
      <PageContainer>
        <div className={styles.inner}>
          <p className={styles.eyebrow} data-enter="1">
            <span aria-hidden="true" className={styles.rule} />
            {t.projects.heroEyebrow}
          </p>
          <h1 id={titleId} className={styles.title}>
            {t.projects.heroTitle}
          </h1>
          <div className={styles.copy}>
            <p className={styles.description}>{t.projects.heroDescription}</p>
            <p className={styles.complement} data-enter="2">
              {t.projects.heroComplement}
            </p>
            {stats && (
              <dl className={own.stats} data-enter="2">
                <div>
                  <dt>{t.projects.statProjects}</dt>
                  <dd>{stats.projects}</dd>
                </div>
                <div>
                  <dt>{t.projects.statCategories}</dt>
                  <dd>{stats.categories}</dd>
                </div>
                <div>
                  <dt>{t.projects.statTechnologies}</dt>
                  <dd>{stats.technologies}</dd>
                </div>
              </dl>
            )}
          </div>
          <div className={styles.actions} role="group" aria-label={t.projects.actionsLabel} data-enter="3">
            <ButtonLink to="#galeria" variant="primary" iconStart={<LayoutGrid aria-hidden="true" />}>
              {t.projects.heroExplore}
            </ButtonLink>
            {onEcosystem && (
              <Button variant="secondary" iconStart={<Network aria-hidden="true" />} onClick={onEcosystem}>
                {t.projects.heroEcosystem}
              </Button>
            )}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
