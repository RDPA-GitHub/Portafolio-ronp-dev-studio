import { FolderKanban, Orbit } from 'lucide-react';
import { useId, useRef } from 'react';
import { AmbientBackground } from '../../../../components/decor/AmbientBackground/AmbientBackground';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from './SkillsHero.module.css';

/**
 * Cabecera compacta de Skills (§7): presenta el ecosistema y cede el protagonismo al universo,
 * que queda visible en la primera pantalla de escritorio. Sin estadísticas ni porcentajes.
 */
export function SkillsHero() {
  const { locale, t } = useI18n();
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
            {t.skills.heroEyebrow}
          </p>
          <h1 id={titleId} className={styles.title}>
            {t.skills.heroTitle}
          </h1>
          <div className={styles.copy}>
            <p className={styles.description}>{t.skills.heroDescription}</p>
            <p className={styles.complement} data-enter="2">
              {t.skills.heroComplement}
            </p>
          </div>
          <div className={styles.actions} role="group" aria-label={t.skills.actionsLabel} data-enter="3">
            <ButtonLink to="#universo" variant="primary" iconStart={<Orbit aria-hidden="true" />}>
              {t.skills.heroExplore}
            </ButtonLink>
            <ButtonLink
              to={localePath(locale, 'proyectos')}
              variant="secondary"
              iconStart={<FolderKanban aria-hidden="true" />}
            >
              {t.skills.heroProjects}
            </ButtonLink>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
