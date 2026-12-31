import { ArrowRight, X } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router';
import { Isotipo } from '../../components/brand/Isotipo';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { APPS_PATH, findApp } from '../apps/data/appsRegistry';
import { ACCOUNT_PATHS } from './accountPaths';
import { useAuth, type Greeting } from './auth-context';
import { greetingTopic, sitePath } from './greetingTopic';
import styles from './WelcomeGreeting.module.css';

/** Tiempo de lectura antes de irse sola; se detiene con el puntero o el foco encima. */
const VISIBLE_MS = { welcome: 8000, farewell: 5000 } as const;
/** Igual a la animación de salida del CSS. */
const LEAVE_MS = 260;
const SPARKS = Array.from({ length: 10 }, (_, i) => i);

/** Páginas de paso: se saluda al llegar al destino, no mientras se sale de ellas. */
const TRANSIT: readonly string[] = [ACCOUNT_PATHS.login, ACCOUNT_PATHS.verify, ACCOUNT_PATHS.reset];

/**
 * Saludo breve al ingresar (no al recargar con la sesión abierta) y despedida al cerrar sesión.
 * La bienvenida invita a aprovechar la vista en la que se está. No bloquea la página ni mueve el foco.
 */
export function WelcomeGreeting() {
  const { greeting } = useAuth();
  const { pathname } = useLocation();
  const show = greeting !== null && !TRANSIT.includes(sitePath(pathname));
  // La región existe siempre para que los lectores de pantalla anuncien el saludo al aparecer.
  return (
    <div className={styles.region} aria-live="polite">
      {show && <GreetingCard key={greeting.id} greeting={greeting} pathname={pathname} />}
    </div>
  );
}

function GreetingCard({ greeting, pathname }: { readonly greeting: Greeting; readonly pathname: string }) {
  const { locale, t } = useI18n();
  const { dismissGreeting } = useAuth();
  const tx = t.account.greeting;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const visibleMs = VISIBLE_MS[greeting.kind];
  const remaining = useRef<number>(visibleMs);
  const paused = hovered || focused;

  useEffect(() => {
    if (paused || leaving) return;
    const startedAt = Date.now();
    const timer = window.setTimeout(() => {
      setLeaving(true);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
    };
  }, [paused, leaving]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(dismissGreeting, LEAVE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [leaving, dismissGreeting]);

  const topic = greetingTopic(pathname);
  const app = topic === 'apps' ? findApp(sitePath(pathname).split('/')[1]) : undefined;
  const welcome = greeting.kind === 'welcome';
  const text = !welcome ? tx.farewellText : app ? tx.apps[app.id] : tx.views[topic];
  const firstName = greeting.name.trim().split(/\s+/)[0] ?? '';

  return (
    <div
      className={styles.card}
      data-kind={greeting.kind}
      data-leaving={leaving || undefined}
      data-paused={paused || undefined}
      style={{ '--greeting-time': `${String(visibleMs)}ms` } as CSSProperties}
      onPointerEnter={() => {
        setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
      onFocus={() => {
        setFocused(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setLeaving(true);
      }}
    >
      <span className={styles.emblem} aria-hidden="true">
        <span className={styles.ring} />
        {SPARKS.map((i) => (
          <span
            key={i}
            className={styles.spark}
            style={{ '--angle': `${String((360 / SPARKS.length) * i)}deg` } as CSSProperties}
          />
        ))}
        <Isotipo className={styles.logo} height={30} />
      </span>
      <div className={styles.body}>
        <p className={styles.title}>{format(welcome ? tx.title : tx.farewell, { name: firstName })}</p>
        <p className={styles.text}>{text}</p>
        {welcome && topic !== 'apps' && (
          <Link
            className={styles.link}
            to={localePath(locale, APPS_PATH)}
            onClick={() => {
              setLeaving(true);
            }}
          >
            {tx.goToApps} <ArrowRight aria-hidden="true" />
          </Link>
        )}
      </div>
      <button
        type="button"
        className={styles.close}
        aria-label={tx.close}
        onClick={() => {
          setLeaving(true);
        }}
      >
        <X aria-hidden="true" />
      </button>
      <span className={styles.progress} aria-hidden="true" />
    </div>
  );
}
