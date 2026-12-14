import { ArrowRight, Construction } from 'lucide-react';
import { Link } from 'react-router';
import { NAV_ITEMS } from '../../app/navigation';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import styles from './HomePage.module.css';

/**
 * Inicio PROVISIONAL de P003: marca + estado del sitio + acceso a cada sección.
 * La portada definitiva (Hero y presentación profesional) se implementa en P004.
 */
export function HomePage() {
  const { locale, t } = useI18n();
  const sections = NAV_ITEMS.filter((item) => item.id !== 'home');
  return (
    <>
      <title>{t.home.title}</title>
      <SectionContainer
        className={styles.intro}
        titleLevel={1}
        eyebrow={t.home.eyebrow}
        title={
          <span className={styles.slogan} lang="en">
            Engineering ideas. Building solutions.
          </span>
        }
        description={t.home.lead}
      >
        <p className={styles.badge}>
          <Construction aria-hidden="true" />
          {t.states.underConstruction}
        </p>
      </SectionContainer>
      <SectionContainer
        id="secciones"
        spacing="compact"
        title={t.home.sectionsTitle}
        description={t.home.sectionsLead}
      >
        <ul className={styles.grid}>
          {sections.map(({ id, path }, index) => (
            <li key={id}>
              <Link className={styles.card} to={localePath(locale, path)}>
                <span className={styles.index} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className={styles.cardTitle}>{t.sections[id].title}</span>
                <span className={styles.cardText}>{t.sections[id].summary}</span>
                <span className={styles.cardAction} aria-hidden="true">
                  {t.home.explore}
                  <ArrowRight />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </SectionContainer>
    </>
  );
}
