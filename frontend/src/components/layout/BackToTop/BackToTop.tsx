import { ArrowUp } from 'lucide-react';
import { useScrolledPast } from '../../../hooks/useScrolledPast';
import { useI18n } from '../../../i18n/i18n-context';
import { scrollToTop } from '../../../utils/motion';
import styles from './BackToTop.module.css';

/**
 * Botón flotante discreto para volver arriba. Aparece tras desplazarse más de 1,2 pantallas (en páginas cortas no aparece: no hace falta).
 * Oculto, sale del orden de tabulación y del árbol de accesibilidad (visibility: hidden).
 */
export function BackToTop() {
  const visible = useScrolledPast('120vh');
  const { t } = useI18n();
  return (
    <button
      type="button"
      className={styles.button}
      data-visible={visible}
      aria-label={t.footer.backToTop}
      title={t.footer.backToTop}
      onClick={scrollToTop}
    >
      <ArrowUp aria-hidden="true" />
    </button>
  );
}
