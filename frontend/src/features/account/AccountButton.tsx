import { LogIn, LogOut, UserRound } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ButtonLink } from '../../components/ui/Button/Button';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { cx } from '../../utils/cx';
import { ACCOUNT_PATHS } from './accountPaths';
import { useAuth } from './auth-context';
import styles from './AccountButton.module.css';

/** Acceso a la cuenta en el encabezado: «Ingresar» o el menú del usuario. */
export function AccountButton({ className }: { readonly className?: string | undefined }) {
  const { locale, t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // Cada navegación cierra el menú.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  if (auth.status === 'loading')
    return <span className={cx(styles.placeholder, className)} aria-hidden="true" />;

  if (auth.status === 'anonymous' || !auth.user) {
    const onAccountPage = pathname.includes('/cuenta');
    const to = onAccountPage
      ? localePath(locale, ACCOUNT_PATHS.login)
      : `${localePath(locale, ACCOUNT_PATHS.login)}?volver=${encodeURIComponent(pathname)}`;
    return (
      <ButtonLink
        variant="secondary"
        size="sm"
        className={cx(styles.signIn, className)}
        to={to}
        iconStart={<LogIn aria-hidden="true" />}
      >
        {tx.signIn}
      </ButtonLink>
    );
  }

  const user = auth.user;
  const initials =
    user.displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || '·';

  return (
    <div ref={root} className={cx(styles.root, className)}>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={format(tx.menuLabel, { name: user.displayName })}
        onClick={() => {
          setOpen((v) => !v);
        }}
      >
        <span className={styles.avatar} data-owner={user.role === 'OWNER' || undefined}>
          {initials}
        </span>
      </button>
      {open && (
        <div id={menuId} className={styles.menu}>
          <div className={styles.who}>
            <strong>{user.displayName}</strong>
            <span>{user.email}</span>
            <span className={styles.plan}>
              {user.role === 'OWNER' ? tx.page.planOwner : tx.page.planFree}
            </span>
          </div>
          <ul className={styles.items}>
            <li>
              <Link className={styles.item} to={localePath(locale, ACCOUNT_PATHS.account)}>
                <UserRound aria-hidden="true" /> {tx.myAccount}
              </Link>
            </li>
            <li>
              <button
                type="button"
                className={styles.item}
                onClick={() => {
                  void auth.logout().then(() => navigate(localePath(locale, ''), { replace: true }));
                }}
              >
                <LogOut aria-hidden="true" /> {tx.signOut}
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
