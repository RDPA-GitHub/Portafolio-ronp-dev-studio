import { Link, useLocation } from 'react-router';
import { LOCALES, switchLocalePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import styles from './segmented.module.css';

/** Cambia de idioma conservando la página: son enlaces reales (indexables, abren en otra pestaña). */
export function LanguageSelector() {
  const { locale, t } = useI18n();
  const { pathname } = useLocation();
  return (
    <nav className={styles.group} aria-label={t.language.label}>
      {LOCALES.map((target) => (
        <Link
          key={target}
          className={styles.option}
          to={switchLocalePath(pathname, target)}
          hrefLang={target}
          lang={target}
          aria-current={target === locale ? 'true' : undefined}
        >
          <span aria-hidden="true">{target.toUpperCase()}</span>
          <span className="visually-hidden">{t.language[target]}</span>
        </Link>
      ))}
    </nav>
  );
}
