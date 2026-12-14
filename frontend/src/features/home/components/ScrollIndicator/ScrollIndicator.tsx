import { ChevronsDown } from 'lucide-react';
import styles from './ScrollIndicator.module.css';

/** Invitación a seguir bajando: un ancla normal (sin secuestrar el desplazamiento). */
export function ScrollIndicator({ targetId, label }: { readonly targetId: string; readonly label: string }) {
  return (
    <a className={styles.cue} href={`#${targetId}`} aria-label={label} title={label}>
      <ChevronsDown aria-hidden="true" />
    </a>
  );
}
