import { useId, type ReactNode } from 'react';
import styles from './StateMessage.module.css';

interface Props {
  readonly icon: ReactNode;
  readonly title: string;
  readonly children: ReactNode;
  readonly action?: ReactNode;
  /** Código visible opcional («Error 404»). */
  readonly code?: string | undefined;
  /** 1 cuando el estado ES la página (404, error de ruta); 2 dentro de una página. */
  readonly level?: 1 | 2;
  readonly role?: 'alert' | 'status' | undefined;
}

/** Base de los estados: ícono + título + explicación + acción. */
export function StateMessage({ icon, title, children, action, code, level = 1, role }: Props) {
  const titleId = useId();
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <section className={styles.state} aria-labelledby={titleId} role={role} data-level={level}>
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {code && <p className={styles.code}>{code}</p>}
      <Heading id={titleId} className={styles.title}>
        {title}
      </Heading>
      <div className={styles.text}>{children}</div>
      {action && <div className={styles.action}>{action}</div>}
    </section>
  );
}
