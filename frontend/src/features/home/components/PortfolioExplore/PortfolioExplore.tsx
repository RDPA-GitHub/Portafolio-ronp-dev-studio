import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { NAV_ITEMS, type SectionId } from '../../../../app/navigation';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from './PortfolioExplore.module.css';

const EXPLORE: readonly SectionId[] = ['about', 'skills', 'experience', 'techLab'];
const isExplored = (id: string): id is SectionId => (EXPLORE as readonly string[]).includes(id);

/** Llamado a explorar el portafolio: acceso directo a las demás secciones (lista única de navegación). */
export function PortfolioExplore() {
  const { locale, t } = useI18n();
  const items = NAV_ITEMS.flatMap(({ id, path }) => (isExplored(id) ? [{ id, path }] : []));
  return (
    <SectionContainer spacing="compact" eyebrow={t.home.exploreEyebrow} title={t.home.exploreTitle}>
      <ul className={styles.list}>
        {items.map(({ id, path }, index) => (
          <li key={id}>
            <Link className={styles.link} to={localePath(locale, path)}>
              <span className={styles.index} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <span className={styles.title}>{t.sections[id].title}</span>
              <span className={styles.text}>{t.sections[id].summary}</span>
              <span className={styles.action} aria-hidden="true">
                {t.home.explore}
                <ArrowRight />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
