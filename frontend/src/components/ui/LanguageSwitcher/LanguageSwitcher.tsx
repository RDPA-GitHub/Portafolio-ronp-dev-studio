import { Link, useLocation } from 'react-router';
import { LOCALE_STORAGE_KEY, LOCALES, switchLocalePath } from '../../../i18n/config';
import { rememberLanguageSwitchOrigin } from '../../../i18n/languageSwitchOrigin';
import { useI18n } from '../../../i18n/i18n-context';
import { safeStorage } from '../../../utils/storage';
import styles from '../Segmented/Segmented.module.css';
import { cx } from '../../../utils/cx';

interface Props {
  /** Ubicación (header, menu, footer): identifica el selector para devolverle el foco. */
  readonly placement: string;
  readonly large?: boolean;
  readonly className?: string | undefined;
}

/**
 * ES | EN. Son enlaces reales a la misma página en el otro idioma (sin recarga, indexables).
 * Conservan la consulta y el ancla, y guardan la preferencia para la próxima visita a la portada.
 * Sin banderas: el idioma se identifica por su código y su nombre accesible.
 */
export function LanguageSwitcher({ placement, large = false, className }: Props) {
  const { locale, t } = useI18n();
  const { pathname, search, hash } = useLocation();
  return (
    // Grupo de enlaces (no un landmark <nav>): aparece en encabezado, menú y pie sin duplicar regiones.
    <div
      role="group"
      className={cx(styles.group, large && styles.large, className)}
      aria-label={t.language.label}
      data-language-switcher={placement}
    >
      {LOCALES.map((target) => (
        <Link
          key={target}
          className={styles.option}
          to={`${switchLocalePath(pathname, target)}${search}${hash}`}
          hrefLang={target}
          lang={target}
          aria-current={target === locale ? 'true' : undefined}
          preventScrollReset
          onClick={() => {
            safeStorage.set(LOCALE_STORAGE_KEY, target);
            rememberLanguageSwitchOrigin(placement);
          }}
        >
          <span aria-hidden="true">{target.toUpperCase()}</span>
          <span className="visually-hidden">{t.language[target]}</span>
        </Link>
      ))}
    </div>
  );
}
