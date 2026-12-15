import { LayoutGrid, Network } from 'lucide-react';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectsView } from '../../lib/filtering';
import styles from './ProjectViewSwitcher.module.css';

const VIEWS = [
  { id: 'showcase', Icon: LayoutGrid },
  { id: 'ecosystem', Icon: Network },
] as const;

/** Showcase | Ecosystem. Comparten búsqueda, filtros y vista previa (§20). */
export function ProjectViewSwitcher({
  value,
  onChange,
}: {
  readonly value: ProjectsView;
  readonly onChange: (view: ProjectsView) => void;
}) {
  const { t } = useI18n();
  return (
    <div className={styles.group} role="group" aria-label={t.projects.viewLabel}>
      {VIEWS.map(({ id, Icon }) => (
        <button
          key={id}
          type="button"
          className={styles.option}
          aria-pressed={value === id}
          onClick={() => {
            onChange(id);
          }}
        >
          <Icon aria-hidden="true" focusable="false" />
          {t.projects.view[id]}
        </button>
      ))}
    </div>
  );
}
