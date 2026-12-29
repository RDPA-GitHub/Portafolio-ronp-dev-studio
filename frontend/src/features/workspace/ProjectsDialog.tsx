import { FolderOpen, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button/Button';
import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { normalize } from '../../utils/text';
import { useRelativeTime } from './useRelativeTime';
import type { SavedProjectApi } from './useSavedProject';
import styles from './ProjectBar.module.css';

interface Props {
  readonly project: SavedProjectApi;
  readonly noun: string;
  readonly onClose: () => void;
  /** Devuelve true si se abrió (cierra el diálogo). */
  readonly onOpen: (id: string) => Promise<boolean>;
}

/** «Mis …»: historial personal de la aplicación (buscar, abrir, eliminar). */
export function ProjectsDialog({ project, noun, onClose, onOpen }: Props) {
  const { locale, t } = useI18n();
  const tx = t.workspace;
  const when = useRelativeTime();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    return () => {
      if (node?.open) node.close();
    };
  }, []);

  const size = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const q = normalize(query.trim());
  const visible = q ? project.items.filter((p) => normalize(p.name).includes(q)) : project.items;
  const errors = tx.errors as Record<string, string>;

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
    >
      <div className={styles.dialogPanel}>
        <div className={styles.dialogHead}>
          <h2 id={titleId} className={styles.dialogTitle}>
            {format(tx.myProjects, { noun })}
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label={tx.close}
            onClick={() => dialog.current?.close()}
          >
            <X aria-hidden="true" />
          </button>
        </div>
        <p className={styles.dialogHint}>{tx.historyHint}</p>
        {project.items.length > 0 && (
          <div className={styles.search}>
            <Search aria-hidden="true" />
            <label htmlFor={searchId} className="visually-hidden">
              {tx.search}
            </label>
            <input
              id={searchId}
              type="search"
              placeholder={tx.search}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
              }}
            />
          </div>
        )}
        {project.listState === 'loading' && project.items.length === 0 ? (
          <p className={styles.empty}>{tx.loading}</p>
        ) : project.listState === 'error' ? (
          <div className={styles.empty}>
            <p>{errors[project.errorCode ?? 'network'] ?? errors.unknown}</p>
            <Button
              size="sm"
              variant="secondary"
              iconStart={<RefreshCw aria-hidden="true" />}
              onClick={() => void project.refresh()}
            >
              {tx.retry}
            </Button>
          </div>
        ) : project.items.length === 0 ? (
          <p className={styles.empty}>{format(tx.empty, { noun })}</p>
        ) : visible.length === 0 ? (
          <p className={styles.empty}>{tx.noMatch}</p>
        ) : (
          <ul className={styles.list} aria-label={format(tx.myProjects, { noun })}>
            {visible.map((item) => {
              const isCurrent = item.id === project.current?.id;
              return (
                <li key={item.id} className={styles.item} data-current={isCurrent || undefined}>
                  <button
                    type="button"
                    className={styles.itemOpen}
                    aria-label={format(tx.openNamed, { name: item.name })}
                    aria-current={isCurrent ? 'true' : undefined}
                    disabled={busyId !== null}
                    onClick={() => {
                      setBusyId(item.id);
                      void onOpen(item.id).then((opened) => {
                        setBusyId(null);
                        if (opened) dialog.current?.close();
                      });
                    }}
                  >
                    <FolderOpen aria-hidden="true" />
                    <span className={styles.itemText}>
                      <span className={styles.itemName}>{item.name}</span>
                      <span className={styles.itemMeta}>
                        {format(tx.itemMeta, {
                          when: when(item.updatedAt),
                          size: size.format(Math.max(0.1, item.size / 1024)),
                        })}
                      </span>
                    </span>
                    {isCurrent && <span className={styles.badge}>{tx.currentBadge}</span>}
                  </button>
                  <button
                    type="button"
                    className={styles.itemDelete}
                    aria-label={format(tx.deleteNamed, { name: item.name })}
                    disabled={busyId !== null}
                    onClick={() => {
                      if (!window.confirm(format(tx.confirmDelete, { name: item.name }))) return;
                      setBusyId(item.id);
                      void project.remove(item.id).finally(() => {
                        setBusyId(null);
                      });
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </dialog>
  );
}
