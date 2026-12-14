import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from '../../utils/motion';
import { safeStorage } from '../../utils/storage';
import {
  THEME_STORAGE_KEY,
  ThemeContext,
  type ResolvedTheme,
  type ThemeOrigin,
  type ThemePreference,
} from './theme-context';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const TRANSITION_MS = 320; // --motion-duration-panel
/** Barrido circular: misma duración y curva que el panel de monitoreo de la Pi. */
const SWEEP_MS = 450;
const SWEEP_EASING = 'cubic-bezier(.4, 0, .2, 1)';

function readPreference(): ThemePreference {
  const value = safeStorage.get(THEME_STORAGE_KEY);
  return value === 'light' || value === 'dark' ? value : 'system';
}

function subscribeToSystem(onChange: () => void) {
  const query = window.matchMedia(DARK_QUERY);
  query.addEventListener('change', onChange);
  return () => {
    query.removeEventListener('change', onChange);
  };
}

function applyPreference(preference: ThemePreference) {
  const root = document.documentElement;
  if (preference === 'system') delete root.dataset.theme;
  else root.dataset.theme = preference;
}

const resolve = (preference: ThemePreference, systemDark: boolean): ResolvedTheme =>
  preference === 'system' ? (systemDark ? 'dark' : 'light') : preference;

/**
 * Barrido circular (View Transitions API): el navegador fotografía la página con el tema actual, se aplica
 * el nuevo y su imagen se revela como un círculo que nace en `origin` y crece hasta la esquina más lejana.
 * Devuelve false si no es posible (navegador sin la API o movimiento reducido): entonces cambia sin barrido.
 */
function sweep(origin: ThemeOrigin, update: () => void): boolean {
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) return false;
  const { x, y } = origin;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const transition = document.startViewTransition(update);
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: SWEEP_MS, easing: SWEEP_EASING, pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {
      /* transición omitida (pestaña oculta, otra en curso): el tema ya quedó aplicado */
    });
  return true;
}

/**
 * Tema claro / oscuro / sistema. «Sistema» no guarda nada y sigue al SO en vivo; una elección
 * explícita se persiste y se sincroniza entre pestañas. El primer pintado lo resuelve
 * public/theme-init.js, así que aquí no hay destello.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
  const systemDark = useSyncExternalStore(
    subscribeToSystem,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );

  // Efecto de diseño (síncrono): dentro del barrido el DOM debe quedar con el tema nuevo en el mismo instante.
  useLayoutEffect(() => {
    applyPreference(preference);
  }, [preference]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) setPreferenceState(readPreference());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const setPreference = useCallback(
    (next: ThemePreference, origin?: ThemeOrigin) => {
      safeStorage.set(THEME_STORAGE_KEY, next === 'system' ? null : next);
      const dark = window.matchMedia(DARK_QUERY).matches;
      const changesLook = resolve(next, dark) !== resolve(preference, dark);
      const update = () => {
        flushSync(() => {
          setPreferenceState(next);
        });
        applyPreference(next);
      };
      if (origin && changesLook && sweep(origin, update)) return;

      // Sin barrido: transición breve solo de colores (global/base.css); con movimiento reducido dura 0.
      const root = document.documentElement;
      root.classList.add('theme-transition');
      window.setTimeout(() => {
        root.classList.remove('theme-transition');
      }, TRANSITION_MS);
      setPreferenceState(next);
    },
    [preference],
  );

  const value = useMemo(
    () => ({ preference, resolved: resolve(preference, systemDark), setPreference }),
    [preference, systemDark, setPreference],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}
