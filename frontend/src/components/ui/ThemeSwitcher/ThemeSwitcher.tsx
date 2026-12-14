import { Monitor, Moon, Sun } from 'lucide-react';
import type { MouseEvent } from 'react';
import type { ThemeOrigin, ThemePreference } from '../../../app/providers/theme-context';
import { useTheme } from '../../../hooks/useTheme';
import { useI18n } from '../../../i18n/i18n-context';
import { IconButton } from '../IconButton/IconButton';
import styles from '../Segmented/Segmented.module.css';
import { cx } from '../../../utils/cx';

const OPTIONS = [
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
  { value: 'system', Icon: Monitor },
] as const satisfies readonly { value: ThemePreference; Icon: typeof Sun }[];

/**
 * Origen del barrido: el punto pulsado; con teclado (clic sin coordenadas) el centro del botón.
 */
function originOf(event: MouseEvent<HTMLElement>): ThemeOrigin {
  if (event.clientX || event.clientY) return { x: event.clientX, y: event.clientY };
  const r = event.currentTarget.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

interface Props {
  /** Muestra el nombre de cada opción (menú móvil, pie). Por defecto solo íconos con nombre accesible. */
  readonly showLabels?: boolean;
  readonly className?: string | undefined;
}

/** Selector Claro / Oscuro / Sistema: grupo de botones con aria-pressed. */
export function ThemeSwitcher({ showLabels = false, className }: Props) {
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();
  return (
    <div
      className={cx(styles.group, showLabels && styles.large, className)}
      role="group"
      aria-label={t.theme.label}
    >
      {OPTIONS.map(({ value, Icon }) => (
        <button
          key={value}
          type="button"
          className={styles.option}
          aria-pressed={preference === value}
          title={showLabels ? undefined : t.theme[value]}
          onClick={(event) => {
            setPreference(value, originOf(event));
          }}
        >
          <Icon aria-hidden="true" />
          <span className={showLabels ? undefined : 'visually-hidden'}>{t.theme[value]}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Alternancia rápida claro ⇄ oscuro para el encabezado móvil (poco espacio).
 * La opción «Sistema» completa está en el menú.
 */
export function ThemeToggle({ className }: { readonly className?: string | undefined }) {
  const { resolved, setPreference } = useTheme();
  const { t } = useI18n();
  const next = resolved === 'dark' ? 'light' : 'dark';
  return (
    <IconButton
      className={className}
      label={next === 'dark' ? t.header.toggleThemeToDark : t.header.toggleThemeToLight}
      icon={next === 'dark' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
      onClick={(event) => {
        setPreference(next, originOf(event));
      }}
    />
  );
}
