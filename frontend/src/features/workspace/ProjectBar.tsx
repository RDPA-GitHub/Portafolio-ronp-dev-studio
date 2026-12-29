import {
  AlertTriangle,
  CheckCircle2,
  CircleDot,
  CopyPlus,
  FilePlus2,
  FolderOpen,
  Loader2,
  Save,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '../../components/ui/Button/Button';
import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { ProjectsDialog } from './ProjectsDialog';
import { useRelativeTime } from './useRelativeTime';
import type { SavedProjectApi } from './useSavedProject';
import styles from './ProjectBar.module.css';

interface Props {
  readonly project: SavedProjectApi;
  /** Nombre que se guardará (título del diagrama, del documento…). */
  readonly name: string;
  /** Sustantivo de la aplicación: «diagramas», «documentos», «conversiones». */
  readonly noun: string;
  readonly onNew: () => void;
  readonly onOpen: (content: Record<string, unknown>, name: string) => void;
}

/**
 * Barra del historial personal: estado (nuevo / sin guardar / guardado), Guardar (Ctrl/⌘+S),
 * Guardar copia, Nuevo y «Mis …». Nada se guarda solo: el historial tiene solo lo que el usuario guarda.
 */
export function ProjectBar({ project, name, noun, onNew, onOpen }: Props) {
  const { t } = useI18n();
  const tx = t.workspace;
  const when = useRelativeTime();
  const [dialogOpen, setDialogOpen] = useState(false);
  const errors = tx.errors as Record<string, string>;

  const status =
    project.saveState === 'saving'
      ? { kind: 'saving', icon: <Loader2 aria-hidden="true" className={styles.spin} />, text: tx.saving }
      : project.saveState === 'error'
        ? {
            kind: 'error',
            icon: <AlertTriangle aria-hidden="true" />,
            text: errors[project.errorCode ?? ''] ?? errors.unknown ?? '',
          }
        : !project.current
          ? { kind: 'new', icon: <CircleDot aria-hidden="true" />, text: tx.statusNew }
          : project.dirty
            ? { kind: 'dirty', icon: <CircleDot aria-hidden="true" />, text: tx.statusDirty }
            : {
                kind: 'saved',
                icon: <CheckCircle2 aria-hidden="true" />,
                text: format(tx.statusSaved, { when: when(project.current.updatedAt) }),
              };

  const confirmDiscard = () => !project.dirty || window.confirm(tx.confirmDiscard);

  return (
    <div className={styles.bar} role="group" aria-label={format(tx.barLabel, { noun })}>
      <p className={styles.status} data-kind={status.kind} role="status" aria-live="polite">
        {status.icon}
        <span>{status.text}</span>
      </p>
      <div className={styles.actions}>
        <Button
          size="sm"
          variant="primary"
          iconStart={<Save aria-hidden="true" />}
          title={`${tx.save} (Ctrl/⌘+S)`}
          disabled={project.saveState === 'saving' || (!!project.current && !project.dirty)}
          onClick={() => void project.save(name)}
        >
          {project.current ? tx.save : tx.saveNew}
        </Button>
        {project.current && (
          <Button
            size="sm"
            variant="outline"
            iconStart={<CopyPlus aria-hidden="true" />}
            disabled={project.saveState === 'saving'}
            onClick={() => void project.saveCopy(format(tx.copyName, { name }))}
          >
            {tx.saveCopy}
          </Button>
        )}
        <Button
          size="sm"
          variant="ghost"
          iconStart={<FilePlus2 aria-hidden="true" />}
          onClick={() => {
            if (confirmDiscard()) onNew();
          }}
        >
          {tx.new}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          iconStart={<FolderOpen aria-hidden="true" />}
          aria-haspopup="dialog"
          onClick={() => {
            setDialogOpen(true);
            void project.refresh();
          }}
        >
          {format(tx.myProjects, { noun })}
          {project.listState === 'ready' && <span className={styles.count}>{project.items.length}</span>}
        </Button>
      </div>
      {dialogOpen && (
        <ProjectsDialog
          project={project}
          noun={noun}
          onClose={() => {
            setDialogOpen(false);
          }}
          onOpen={async (id) => {
            if (id !== project.current?.id && !confirmDiscard()) return false;
            const content = await project.open(id);
            const item = project.items.find((p) => p.id === id);
            if (content) onOpen(content, item?.name ?? '');
            return content !== null;
          }}
        />
      )}
    </div>
  );
}
