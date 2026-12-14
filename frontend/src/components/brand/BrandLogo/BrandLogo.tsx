import { Link } from 'react-router';
import { localePath } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { Isotipo } from '../Isotipo';
import styles from './BrandLogo.module.css';
import { cx } from '../../../utils/cx';

interface Props {
  /** full: isotipo + RONP / DEV STUDIO + firma (si hay espacio); compact: sin firma. */
  readonly variant?: 'full' | 'compact';
  readonly className?: string | undefined;
  readonly id?: string | undefined;
  readonly onClick?: (() => void) | undefined;
}

/**
 * Logotipo horizontal de P001 (ronp-horizontal / ronp-firma) como componente vivo:
 * isotipo con la geometría maestra de REF-001 + texto real, que cambia de color con el tema
 * y se mantiene nítido a cualquier densidad. Es el enlace al inicio del idioma actual.
 */
export function BrandLogo({ variant = 'full', className, id, onClick }: Props) {
  const { locale, t } = useI18n();
  return (
    <Link
      to={localePath(locale, '')}
      className={cx(styles.brand, className)}
      data-variant={variant}
      id={id}
      onClick={onClick}
    >
      <Isotipo className={styles.isotipo} height="100%" />
      {/* Texto real (no aria-label): el nombre accesible coincide con lo que se ve (WCAG 2.5.3).
          Los espacios iniciales separan las palabras para los lectores y no se ven. */}
      <span className={styles.wordmark}>
        <span className={styles.name}>RONP</span>
        <span className={styles.descriptor}> Dev Studio</span>
      </span>
      {variant === 'full' && (
        <span className={styles.signature} data-part="signature">
          {` ${t.header.signature}`}
        </span>
      )}
      <span className="visually-hidden">{` — ${t.nav.home}`}</span>
    </Link>
  );
}
