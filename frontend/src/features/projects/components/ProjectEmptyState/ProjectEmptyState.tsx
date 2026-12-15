import { SearchX } from 'lucide-react';
import { Button } from '../../../../components/ui/Button/Button';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from './ProjectEmptyState.module.css';

/** Sin coincidencias: lo dice con texto y ofrece limpiar búsqueda y filtros. */
export function ProjectEmptyState({ onClear }: { readonly onClear: () => void }) {
  const { t } = useI18n();
  return (
    <div className={styles.empty}>
      <SearchX aria-hidden="true" focusable="false" />
      <h3 className={styles.title}>{t.projects.emptyTitle}</h3>
      <p className={styles.text}>{t.projects.emptyText}</p>
      <Button variant="secondary" onClick={onClear}>
        {t.projects.clearAll}
      </Button>
    </div>
  );
}
