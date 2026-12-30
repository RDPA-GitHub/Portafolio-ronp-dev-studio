import { BookOpen, Box, Cog, Disc3, FilePlus2, Settings2, X, type LucideIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { TEMPLATE_IDS, type TemplateId } from '../lib/templates';
import type { CadTexts } from '../texts';
import styles from '../Cad3dApp.module.css';

const ICONS: Readonly<Record<TemplateId, LucideIcon>> = {
  blank: FilePlus2,
  bracket: Box,
  flange: Disc3,
  gear: Cog,
  gearbox: Settings2,
};

/** Selector inicial: plantilla o pieza en blanco. Modal nativo (foco atrapado y Esc). */
export function TemplateDialog({
  tx,
  open,
  onPick,
  onClose,
  onManual,
}: {
  readonly tx: CadTexts;
  readonly open: boolean;
  readonly onPick: (id: TemplateId) => void;
  readonly onClose: () => void;
  readonly onManual: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby="cad-templates-title"
      onClose={onClose}
      onCancel={onClose}
    >
      <header className={styles.dialogHead}>
        <div>
          <h2 id="cad-templates-title">{tx.templates.title}</h2>
          <p>{tx.templates.subtitle}</p>
        </div>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label={tx.templates.close}>
          <X aria-hidden="true" />
        </button>
      </header>
      <ul className={styles.templateGrid}>
        {TEMPLATE_IDS.map((id) => {
          const Icon = ICONS[id];
          const item = tx.templates.items[id];
          return (
            <li key={id}>
              <button
                type="button"
                className={styles.templateCard}
                data-template={id}
                onClick={() => {
                  onPick(id);
                }}
              >
                <span className={styles.templateArt} aria-hidden="true">
                  <Icon />
                </span>
                <strong>{item.name}</strong>
                <span>{item.desc}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <footer className={styles.dialogFoot}>
        <button type="button" className={styles.manualLink} onClick={onManual}>
          <BookOpen aria-hidden="true" />
          <span>{tx.manual.firstTime}</span>
        </button>
      </footer>
    </dialog>
  );
}
