import {
  CheckCircle2,
  KeyRound,
  LogIn,
  LogOut,
  MailCheck,
  ShieldCheck,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useId, useRef, useState, type SyntheticEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Isotipo } from '../../components/brand/Isotipo';
import { LoadingState } from '../../components/feedback/LoadingState/LoadingState';
import { Button, ButtonLink } from '../../components/ui/Button/Button';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { APPS_PATH } from '../apps/data/appsRegistry';
import { errorCode, safeReturnPath, type AccountLocale } from './accountApi';
import { Field, FormMessage, PasswordField } from './AccountForms';
import { ACCOUNT_PATHS, takeTokenFromHash } from './accountPaths';
import { useAuth } from './auth-context';
import { checkPassword, passwordValid } from './passwordStrength';
import { useErrorText } from './useErrorText';
import styles from './AccountPages.module.css';

type Busy = 'idle' | 'busy';

/** Marco de las páginas de acceso: tarjeta con el logo + panel con lo que ofrece la cuenta. */
function AuthFrame({
  title,
  lead,
  children,
  footer,
}: {
  title: string;
  lead: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useI18n();
  useDocumentMeta(`${title} · RONP Dev Studio`, lead);
  return (
    <div className={styles.frame}>
      <section className={styles.card} aria-labelledby="auth-title">
        <Isotipo className={styles.logo} height={44} />
        <h1 id="auth-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.lead}>{lead}</p>
        {children}
        {footer && <div className={styles.footer}>{footer}</div>}
      </section>
      <aside className={styles.aside} aria-label={t.account.brandAside.title}>
        <h2 className={styles.asideTitle}>{t.account.brandAside.title}</h2>
        <ul className={styles.asideList}>
          {t.account.brandAside.items.map((item) => (
            <li key={item}>
              <CheckCircle2 aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function useReturnTo(): string {
  const { locale } = useI18n();
  const [params] = useSearchParams();
  return safeReturnPath(params.get('volver'), localePath(locale, APPS_PATH));
}

/** Enlace a otra página de cuenta conservando el destino de regreso. */
function useAccountLink() {
  const { locale } = useI18n();
  const { search } = useLocation();
  return (path: string) => `${localePath(locale, path)}${search}`;
}

/* ------------------------------ Ingresar ------------------------------ */

export function LoginPage() {
  const { t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const navigate = useNavigate();
  const returnTo = useReturnTo();
  const link = useAccountLink();
  const errorText = useErrorText();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [state, setState] = useState<Busy>('idle');
  const [error, setError] = useState<{ text: string; code: string } | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  if (auth.status === 'authenticated') return <Navigate to={returnTo} replace />;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setState('busy');
    setError(null);
    setInfo(null);
    try {
      const session = await auth.api.login(email.trim(), password);
      auth.setSession(session);
      void navigate(returnTo, { replace: true });
    } catch (e) {
      setError({ text: errorText(e), code: errorCode(e) });
      setState('idle');
    }
  };

  const resend = async () => {
    await auth.api.resendVerification(email.trim()).catch(() => undefined);
    setError(null);
    setInfo(tx.login.resent);
  };

  return (
    <AuthFrame
      title={tx.login.title}
      lead={tx.login.lead}
      footer={
        <p>
          {tx.login.noAccount} <Link to={link(ACCOUNT_PATHS.register)}>{tx.signUp}</Link>
        </p>
      }
    >
      <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
        <Field
          label={tx.fields.email}
          type="email"
          name="email"
          autoComplete="username"
          inputMode="email"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
          }}
        />
        <PasswordField
          label={tx.fields.password}
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
        />
        <p className={styles.inlineLink}>
          <Link to={link(ACCOUNT_PATHS.forgot)}>{tx.login.forgot}</Link>
        </p>
        {error && (
          <FormMessage kind="error">
            {error.text}{' '}
            {error.code === 'email-not-verified' && (
              <button type="button" className={styles.textButton} onClick={() => void resend()}>
                {tx.login.resend}
              </button>
            )}
          </FormMessage>
        )}
        {info && <FormMessage kind="info">{info}</FormMessage>}
        <Button
          type="submit"
          variant="primary"
          className={styles.submit}
          disabled={state === 'busy' || !email || !password}
          iconStart={<LogIn aria-hidden="true" />}
        >
          {tx.login.submit}
        </Button>
      </form>
    </AuthFrame>
  );
}

/* ------------------------------ Registro ------------------------------ */

export function RegisterPage() {
  const { locale, t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const returnTo = useReturnTo();
  const link = useAccountLink();
  const errorText = useErrorText();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [state, setState] = useState<Busy>('idle');
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  if (auth.status === 'authenticated') return <Navigate to={returnTo} replace />;

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };
  const checks = checkPassword(form.password, form.email);
  const mismatch = form.confirm.length > 0 && form.confirm !== form.password;
  const ready =
    form.name.trim() && form.email.trim() && passwordValid(checks) && form.confirm === form.password;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!ready) return;
    setState('busy');
    setError(null);
    try {
      await auth.api.register({
        email: form.email.trim(),
        displayName: form.name.trim(),
        password: form.password,
        locale,
      });
      setSentTo(form.email.trim());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setState('idle');
    }
  };

  if (sentTo) {
    return (
      <AuthFrame title={tx.register.sentTitle} lead={format(tx.register.sent, { email: sentTo })}>
        <div className={styles.done}>
          <MailCheck aria-hidden="true" className={styles.doneIcon} />
          {resent && <FormMessage kind="info">{tx.register.resent}</FormMessage>}
          <Button
            variant="secondary"
            onClick={() => {
              void auth.api.resendVerification(sentTo).finally(() => {
                setResent(true);
              });
            }}
          >
            {tx.register.resend}
          </Button>
          <ButtonLink variant="ghost" to={link(ACCOUNT_PATHS.login)}>
            {tx.signIn}
          </ButtonLink>
        </div>
      </AuthFrame>
    );
  }

  return (
    <AuthFrame
      title={tx.register.title}
      lead={tx.register.lead}
      footer={
        <p>
          {tx.register.haveAccount} <Link to={link(ACCOUNT_PATHS.login)}>{tx.signIn}</Link>
        </p>
      }
    >
      <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
        <Field
          label={tx.fields.name}
          hint={tx.fields.nameHint}
          name="name"
          autoComplete="name"
          maxLength={80}
          required
          value={form.name}
          onChange={set('name')}
        />
        <Field
          label={tx.fields.email}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          maxLength={254}
          required
          value={form.email}
          onChange={set('email')}
        />
        <PasswordField
          label={tx.fields.password}
          name="new-password"
          autoComplete="new-password"
          maxLength={128}
          required
          value={form.password}
          onChange={set('password')}
          meter={{ email: form.email }}
        />
        <PasswordField
          label={tx.fields.confirmPassword}
          name="confirm-password"
          autoComplete="new-password"
          maxLength={128}
          required
          value={form.confirm}
          onChange={set('confirm')}
          error={mismatch ? tx.register.mismatch : undefined}
        />
        <p className={styles.privacy}>
          <ShieldCheck aria-hidden="true" />
          <span>{tx.register.privacy}</span>
        </p>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <Button
          type="submit"
          variant="primary"
          className={styles.submit}
          disabled={state === 'busy' || !ready}
        >
          {tx.register.submit}
        </Button>
      </form>
    </AuthFrame>
  );
}

/* ------------------------- Confirmar el correo ------------------------- */

export function VerifyPage() {
  const { locale, t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const navigate = useNavigate();
  const errorText = useErrorText();
  const [token] = useState(takeTokenFromHash);
  const [state, setState] = useState<Busy>('idle');
  const [error, setError] = useState<string | null>(null);

  // Se pide un clic: los antivirus de correo que abren enlaces no activan la cuenta por su cuenta.
  const confirm = async () => {
    if (!token) return;
    setState('busy');
    setError(null);
    try {
      const session = await auth.api.verify(token);
      auth.setSession(session);
      void navigate(localePath(locale, APPS_PATH), { replace: true, state: { welcome: true } });
    } catch (e) {
      setError(errorText(e));
      setState('idle');
    }
  };

  return (
    <AuthFrame title={tx.verify.title} lead={token ? tx.verify.lead : tx.verify.missing}>
      <div className={styles.done}>
        <MailCheck aria-hidden="true" className={styles.doneIcon} />
        {error && <FormMessage kind="error">{error}</FormMessage>}
        {token ? (
          <Button
            variant="primary"
            className={styles.submit}
            disabled={state === 'busy'}
            onClick={() => void confirm()}
          >
            {tx.verify.submit}
          </Button>
        ) : (
          <ButtonLink variant="secondary" to={localePath(locale, ACCOUNT_PATHS.login)}>
            {tx.signIn}
          </ButtonLink>
        )}
      </div>
    </AuthFrame>
  );
}

/* -------------------------- Recuperar acceso -------------------------- */

export function ForgotPage() {
  const { t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const link = useAccountLink();
  const errorText = useErrorText();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<Busy>('idle');
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    setState('busy');
    setError(null);
    try {
      await auth.api.forgotPassword(email.trim());
      setSent(email.trim());
    } catch (e) {
      setError(errorText(e));
    } finally {
      setState('idle');
    }
  };

  return (
    <AuthFrame
      title={tx.forgot.title}
      lead={tx.forgot.lead}
      footer={
        <p>
          <Link to={link(ACCOUNT_PATHS.login)}>{tx.forgot.back}</Link>
        </p>
      }
    >
      {sent ? (
        <div className={styles.done}>
          <MailCheck aria-hidden="true" className={styles.doneIcon} />
          <FormMessage kind="success">{format(tx.forgot.sent, { email: sent })}</FormMessage>
        </div>
      ) : (
        <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
          <Field
            label={tx.fields.email}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
          />
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <Button
            type="submit"
            variant="primary"
            className={styles.submit}
            disabled={state === 'busy' || !email.trim()}
          >
            {tx.forgot.submit}
          </Button>
        </form>
      )}
    </AuthFrame>
  );
}

/* ------------------------- Contraseña nueva ------------------------- */

export function ResetPage() {
  const { locale, t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const navigate = useNavigate();
  const errorText = useErrorText();
  const [token] = useState(takeTokenFromHash);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [state, setState] = useState<Busy>('idle');
  const [error, setError] = useState<string | null>(null);
  const ready = passwordValid(checkPassword(password, '')) && password === confirm;

  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!token || !ready) return;
    setState('busy');
    setError(null);
    try {
      auth.setSession(await auth.api.resetPassword(token, password));
      void navigate(localePath(locale, APPS_PATH), { replace: true });
    } catch (e) {
      setError(errorText(e));
      setState('idle');
    }
  };

  if (!token) {
    return (
      <AuthFrame title={tx.reset.title} lead={tx.verify.missing}>
        <ButtonLink variant="secondary" to={localePath(locale, ACCOUNT_PATHS.forgot)}>
          {tx.forgot.title}
        </ButtonLink>
      </AuthFrame>
    );
  }
  return (
    <AuthFrame title={tx.reset.title} lead={tx.reset.lead}>
      <form className={styles.form} onSubmit={(e) => void submit(e)} noValidate>
        <PasswordField
          label={tx.fields.newPassword}
          autoComplete="new-password"
          maxLength={128}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
          }}
          meter={{ email: '' }}
        />
        <PasswordField
          label={tx.fields.confirmPassword}
          autoComplete="new-password"
          maxLength={128}
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
          }}
          error={confirm && confirm !== password ? tx.register.mismatch : undefined}
        />
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <Button
          type="submit"
          variant="primary"
          className={styles.submit}
          disabled={state === 'busy' || !ready}
        >
          {tx.reset.submit}
        </Button>
      </form>
    </AuthFrame>
  );
}

/* ------------------------------ Mi cuenta ------------------------------ */

export function AccountPage() {
  const { locale, t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useDocumentMeta(`${tx.page.title} · RONP Dev Studio`, tx.page.lead);

  if (auth.status === 'loading') return <LoadingState label={tx.loading} />;
  if (auth.status === 'anonymous' || !auth.user) {
    return (
      <Navigate
        to={`${localePath(locale, ACCOUNT_PATHS.login)}?volver=${encodeURIComponent(pathname)}`}
        replace
      />
    );
  }
  const user = auth.user;
  const since = new Intl.DateTimeFormat(locale === 'es' ? 'es-CL' : 'en-US', { dateStyle: 'long' }).format(
    new Date(user.createdAt),
  );

  return (
    <div className={styles.accountPage}>
      <header className={styles.accountHead}>
        <span className={styles.avatar} aria-hidden="true">
          {initials(user.displayName)}
        </span>
        <div>
          <h1 className={styles.title}>{tx.page.title}</h1>
          <p className={styles.lead}>
            {user.displayName} · {user.email}
          </p>
        </div>
        <div className={styles.headActions}>
          <ButtonLink variant="secondary" size="sm" to={localePath(locale, APPS_PATH)}>
            {tx.page.goApps}
          </ButtonLink>
          <Button
            variant="ghost"
            size="sm"
            iconStart={<LogOut aria-hidden="true" />}
            onClick={() => {
              void auth.logout().then(() => navigate(localePath(locale, ''), { replace: true }));
            }}
          >
            {tx.signOut}
          </Button>
        </div>
      </header>
      <div className={styles.panels}>
        <ProfilePanel />
        <section className={styles.panel} aria-labelledby="plan-title">
          <h2 id="plan-title" className={styles.panelTitle}>
            <ShieldCheck aria-hidden="true" /> {tx.page.plan}
          </h2>
          <p className={styles.planBadge} data-plan={user.role === 'OWNER' ? 'owner' : 'free'}>
            {user.role === 'OWNER' ? tx.page.planOwner : tx.page.planFree}
          </p>
          <p className={styles.hint}>
            {user.role === 'OWNER' ? tx.page.planOwnerHint : tx.page.planFreeHint}
          </p>
          <p className={styles.hint}>{format(tx.page.memberSince, { date: since })}</p>
        </section>
        <PasswordPanel />
        <DeletePanel />
      </div>
    </div>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('') || '·';

function ProfilePanel() {
  const { t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const errorText = useErrorText();
  const user = auth.user;
  const [name, setName] = useState(user?.displayName ?? '');
  const [lang, setLang] = useState<AccountLocale>(user?.locale ?? 'es');
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const langId = useId();
  if (!user) return null;
  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      auth.updateUser(await auth.api.updateProfile(name.trim(), lang));
      setMsg({ kind: 'success', text: tx.page.saved });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    }
  };
  return (
    <section className={styles.panel} aria-labelledby="profile-title">
      <h2 id="profile-title" className={styles.panelTitle}>
        <UserRound aria-hidden="true" /> {tx.page.profile}
      </h2>
      <form className={styles.form} onSubmit={(e) => void submit(e)}>
        <Field
          label={tx.fields.name}
          maxLength={80}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
        <Field label={tx.fields.email} value={user.email} readOnly />
        <div className={styles.field}>
          <label htmlFor={langId} className={styles.label}>
            {tx.fields.language}
          </label>
          <select
            id={langId}
            className={styles.select}
            value={lang}
            onChange={(e) => {
              setLang(e.target.value === 'en' ? 'en' : 'es');
            }}
          >
            <option value="es">Español</option>
            <option value="en">English</option>
          </select>
        </div>
        {msg && <FormMessage kind={msg.kind}>{msg.text}</FormMessage>}
        <Button type="submit" variant="primary" size="sm" disabled={!name.trim()}>
          {tx.page.save}
        </Button>
      </form>
    </section>
  );
}

function PasswordPanel() {
  const { t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const errorText = useErrorText();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const ready = current.length > 0 && passwordValid(checkPassword(next, auth.user?.email ?? ''));
  const submit = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      await auth.api.changePassword(current, next);
      setCurrent('');
      setNext('');
      setMsg({ kind: 'success', text: tx.page.passwordChanged });
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) });
    }
  };
  return (
    <section className={styles.panel} aria-labelledby="security-title">
      <h2 id="security-title" className={styles.panelTitle}>
        <KeyRound aria-hidden="true" /> {tx.page.security}
      </h2>
      <form className={styles.form} onSubmit={(e) => void submit(e)}>
        <PasswordField
          label={tx.fields.currentPassword}
          autoComplete="current-password"
          value={current}
          onChange={(e) => {
            setCurrent(e.target.value);
          }}
        />
        <PasswordField
          label={tx.fields.newPassword}
          autoComplete="new-password"
          maxLength={128}
          value={next}
          onChange={(e) => {
            setNext(e.target.value);
          }}
          meter={{ email: auth.user?.email ?? '' }}
        />
        {msg && <FormMessage kind={msg.kind}>{msg.text}</FormMessage>}
        <Button type="submit" variant="primary" size="sm" disabled={!ready}>
          {tx.page.changePassword}
        </Button>
      </form>
    </section>
  );
}

function DeletePanel() {
  const { locale, t } = useI18n();
  const tx = t.account;
  const auth = useAuth();
  const navigate = useNavigate();
  const errorText = useErrorText();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const confirmDelete = async (event: SyntheticEvent) => {
    event.preventDefault();
    try {
      await auth.api.deleteAccount(password);
      dialog.current?.close();
      auth.setSession({ authenticated: false, user: null });
      void navigate(localePath(locale, ''), { replace: true });
    } catch (e) {
      setError(errorText(e));
    }
  };
  return (
    <section className={styles.panel} aria-labelledby="privacy-title">
      <h2 id="privacy-title" className={styles.panelTitle}>
        <Trash2 aria-hidden="true" /> {tx.page.privacy}
      </h2>
      <p className={styles.hint}>{tx.page.privacyText}</p>
      <Button
        variant="outline"
        size="sm"
        className={styles.danger}
        onClick={() => {
          setPassword('');
          setError(null);
          dialog.current?.showModal();
        }}
      >
        {tx.page.delete}
      </Button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}>
        <form className={styles.form} onSubmit={(e) => void confirmDelete(e)}>
          <h2 id={titleId} className={styles.panelTitle}>
            {tx.page.deleteTitle}
          </h2>
          <p className={styles.hint}>{tx.page.deleteText}</p>
          <PasswordField
            label={tx.fields.password}
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
            }}
          />
          {error && <FormMessage kind="error">{error}</FormMessage>}
          <div className={styles.dialogActions}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                dialog.current?.close();
              }}
            >
              {tx.page.cancel}
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              className={styles.dangerSolid}
              disabled={!password}
            >
              {tx.page.deleteConfirm}
            </Button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
