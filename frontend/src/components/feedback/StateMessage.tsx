import type { ReactNode } from 'react';
import styles from './StateMessage.module.css';

interface Props {
  readonly icon: ReactNode;
  readonly title: string;
  readonly children: ReactNode;
  readonly action?: ReactNode;
}

/** Estado vacío, de error o «no encontrado»: ícono + título + explicación + acción. */
export function StateMessage({ icon, title, children, action }: Props) {
  return (
    <section className={styles.state} aria-labelledby="state-title">
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <h1 id="state-title" className={styles.title}>
        {title}
      </h1>
      <p className={styles.text}>{children}</p>
      {action}
    </section>
  );
}
