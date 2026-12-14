import { LoaderCircle } from 'lucide-react';
import { useI18n } from '../../../i18n/i18n-context';
import styles from './LoadingState.module.css';

/** Carga de contenido dentro de una página: indicador + texto, anunciado como estado. */
export function LoadingState({ label }: { readonly label?: string | undefined }) {
  const { t } = useI18n();
  return (
    <div className={styles.loading} role="status">
      <LoaderCircle className={styles.spinner} aria-hidden="true" />
      <span>{label ?? t.states.loading}</span>
    </div>
  );
}
