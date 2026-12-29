import { BookOpen, Lock, LogIn, UserPlus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { LoadingState } from '../../components/feedback/LoadingState/LoadingState';
import { ButtonLink } from '../../components/ui/Button/Button';
import { localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { ACCOUNT_PATHS } from './accountPaths';
import { useAuth } from './auth-context';
import styles from './RequireAccount.module.css';

interface Props {
  readonly children: ReactNode;
  /** Enlace opcional al manual de la aplicación (visible sin cuenta). */
  readonly manualHref?: string | undefined;
  readonly appName: string;
}

/** Las aplicaciones se usan con cuenta: sin sesión se muestra el bloqueo con las acciones. */
export function RequireAccount({ children, manualHref, appName }: Props) {
  const { locale, t } = useI18n();
  const tx = t.apps.locked;
  const auth = useAuth();
  const { pathname } = useLocation();
  if (auth.status === 'loading') return <LoadingState label={t.account.loading} />;
  if (auth.status === 'authenticated') return <>{children}</>;
  const volver = `?volver=${encodeURIComponent(pathname)}`;
  return (
    <section className={styles.locked} aria-labelledby="locked-title">
      <span className={styles.badge} aria-hidden="true">
        <Lock />
      </span>
      <h2 id="locked-title" className={styles.title}>
        {tx.title}
      </h2>
      <p className={styles.text}>{tx.text.replace('{name}', appName)}</p>
      <div className={styles.actions}>
        <ButtonLink
          variant="primary"
          to={`${localePath(locale, ACCOUNT_PATHS.login)}${volver}`}
          iconStart={<LogIn aria-hidden="true" />}
        >
          {t.account.signIn}
        </ButtonLink>
        <ButtonLink
          variant="secondary"
          to={`${localePath(locale, ACCOUNT_PATHS.register)}${volver}`}
          iconStart={<UserPlus aria-hidden="true" />}
        >
          {t.account.signUp}
        </ButtonLink>
        {manualHref && (
          <ButtonLink variant="ghost" to={manualHref} iconStart={<BookOpen aria-hidden="true" />}>
            {tx.manual}
          </ButtonLink>
        )}
      </div>
      <p className={styles.note}>{tx.note}</p>
    </section>
  );
}
