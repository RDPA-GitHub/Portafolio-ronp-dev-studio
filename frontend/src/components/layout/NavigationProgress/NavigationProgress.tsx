import { useNavigation } from 'react-router';
import { useI18n } from '../../../i18n/i18n-context';
import styles from './NavigationProgress.module.css';

/**
 * Estado de carga entre páginas: mientras se descarga una ruta diferida, una línea fina recorre el
 * borde inferior del encabezado (aparece solo si tarda más de ~150 ms, sin parpadeos) y se anuncia
 * a los lectores de pantalla.
 */
export function NavigationProgress() {
  const { state } = useNavigation();
  const { t } = useI18n();
  const busy = state !== 'idle';
  return (
    <>
      <span className={styles.bar} data-active={busy} aria-hidden="true" />
      <span className="visually-hidden" role="status">
        {busy ? t.a11y.loadingPage : ''}
      </span>
    </>
  );
}
