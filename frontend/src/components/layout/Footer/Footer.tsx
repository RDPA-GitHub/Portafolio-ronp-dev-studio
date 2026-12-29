import { ArrowUp } from 'lucide-react';
import { NavLink } from 'react-router';
import { PROFILE_LOCATION, publicProfileLinks } from '../../../app/config/profile';
import { NAV_ITEMS } from '../../../app/navigation';
import { format, localePath } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { scrollToTop } from '../../../utils/motion';
import { VisitsCounter } from '../../../features/visits/VisitsCounter';
import { BrandLogo } from '../../brand/BrandLogo/BrandLogo';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher/LanguageSwitcher';
import { SocialLinks } from '../../ui/SocialLink/SocialLinks';
import { ThemeSwitcher } from '../../ui/ThemeSwitcher/ThemeSwitcher';
import { PageContainer } from '../PageContainer/PageContainer';
import styles from './Footer.module.css';
import { cx } from '../../../utils/cx';

/**
 * Pie del sitio: identidad · navegación · perfil profesional (solo con datos aprobados) ·
 * preferencias, y barra inferior con año dinámico, autoría, contador de visitas y «volver arriba».
 * Sin enlaces legales hasta que exista contenido aprobado.
 */
export function Footer() {
  const { locale, t } = useI18n();
  const year = new Date().getFullYear();
  const hasProfessional = publicProfileLinks().length > 0 || PROFILE_LOCATION !== null;

  return (
    <footer className={styles.footer}>
      <PageContainer width="wide">
        <div className={styles.grid}>
          <div className={styles.identity}>
            <BrandLogo className={styles.brand} />
            <p className={styles.slogan}>{t.meta.slogan}</p>
            <p className={styles.description}>{t.footer.description}</p>
            <p className={styles.author}>{t.footer.author}</p>
          </div>

          <nav className={styles.column} aria-label={t.nav.footerLabel}>
            <h2 className={styles.columnTitle}>{t.footer.navigationTitle}</h2>
            <ul className={styles.navList}>
              {NAV_ITEMS.map(({ id, path }) => (
                <li key={id}>
                  <NavLink to={localePath(locale, path)} end={path === ''} className={cx(styles.navLink)}>
                    {t.nav[id]}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          {hasProfessional && (
            <div className={styles.column}>
              <h2 className={styles.columnTitle}>{t.footer.professionalTitle}</h2>
              <SocialLinks variant="labeled" />
              {PROFILE_LOCATION && <p className={styles.location}>{PROFILE_LOCATION}</p>}
            </div>
          )}

          <div className={styles.column}>
            <h2 className={styles.columnTitle}>{t.footer.preferencesTitle}</h2>
            <div className={styles.preferences}>
              <LanguageSwitcher placement="footer" large />
              <ThemeSwitcher showLabels />
            </div>
          </div>
        </div>

        <div className={styles.bottom}>
          <p className={styles.legal}>
            <span>{format(t.footer.copyright, { year })}</span> <span>{t.footer.credits}</span>
          </p>
          <VisitsCounter />
          <button type="button" className={styles.top} onClick={scrollToTop}>
            {t.footer.backToTop}
            <ArrowUp aria-hidden="true" />
          </button>
        </div>
      </PageContainer>
    </footer>
  );
}
