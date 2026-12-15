import { FolderKanban, MessageSquareText } from 'lucide-react';
import { useId, useRef } from 'react';
import { PROFILE_PORTRAIT } from '../../../../app/config/profile';
import { AmbientBackground } from '../../../../components/decor/AmbientBackground/AmbientBackground';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { Link } from 'react-router';
import type { AboutHeroContent, ProfessionalProfile } from '../../types/about.types';
import { PersonalPortrait } from '../PersonalPortrait/PersonalPortrait';
import styles from './AboutHero.module.css';

interface Props {
  readonly hero: AboutHeroContent | null;
  readonly identity: ProfessionalProfile['identity'];
}

const EXPLORE = [
  { path: 'skills', key: 'skills' },
  { path: 'experiencia', key: 'experience' },
  { path: 'tech-lab', key: 'techLab' },
] as const;

/**
 * Cabecera editorial de «Sobre mí»: presentación a la izquierda, retrato (o composición de
 * identidad) a la derecha. Distinta del Hero de la portada: más personal y sin escena de código.
 */
export function AboutHero({ hero, identity }: Props) {
  const { locale, t } = useI18n();
  const section = useRef<HTMLElement>(null);
  const titleId = useId();
  useSceneActivity(section);
  return (
    <section ref={section} className={styles.hero} aria-labelledby={titleId}>
      <AmbientBackground />
      <PageContainer>
        <div className={styles.inner}>
          <div className={styles.intro}>
            <p className={styles.eyebrow} data-enter="1">
              <span aria-hidden="true" className={styles.rule} />
              {t.about.heroEyebrow}
            </p>
            <h1 id={titleId} className={styles.title}>
              {hero?.title ?? identity.fullName}
            </h1>
            {hero ? (
              <>
                <p className={styles.introduction}>
                  {hero.introduction.before} <strong className={styles.name}>{identity.fullName}</strong>
                  {hero.introduction.after}
                </p>
                <p className={styles.description} data-enter="3">
                  {hero.description}
                </p>
              </>
            ) : (
              <p className={styles.introduction}>{identity.roles.join(' · ')}</p>
            )}
            <div className={styles.actions} role="group" aria-label={t.about.actionsLabel} data-enter="4">
              <ButtonLink
                to={localePath(locale, 'proyectos')}
                variant="primary"
                size="lg"
                iconStart={<FolderKanban aria-hidden="true" />}
              >
                {t.about.heroProjects}
              </ButtonLink>
              <ButtonLink
                to={localePath(locale, 'contacto')}
                variant="secondary"
                size="lg"
                iconStart={<MessageSquareText aria-hidden="true" />}
              >
                {t.about.heroContact}
              </ButtonLink>
            </div>
            <nav className={styles.explore} aria-label={t.about.exploreLabel} data-enter="5">
              <span className={styles.exploreLabel}>{t.about.exploreLabel}</span>
              <ul>
                {EXPLORE.map((item) => (
                  <li key={item.key}>
                    <Link to={localePath(locale, item.path)}>{t.nav[item.key]}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <PersonalPortrait portrait={PROFILE_PORTRAIT} />
        </div>
      </PageContainer>
    </section>
  );
}
