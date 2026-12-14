import { Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePreference } from '../../app/providers/theme-context';
import { useTheme } from '../../hooks/useTheme';
import { useI18n } from '../../i18n/i18n-context';
import styles from './segmented.module.css';

const OPTIONS = [
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
  { value: 'system', Icon: Monitor },
] as const satisfies readonly { value: ThemePreference; Icon: typeof Sun }[];

/** Selector Claro / Oscuro / Sistema. Base funcional; su diseño final llega con el encabezado (P003). */
export function ThemeSelector() {
  const { preference, setPreference } = useTheme();
  const { t } = useI18n();
  return (
    <div className={styles.group} role="group" aria-label={t.theme.label}>
      {OPTIONS.map(({ value, Icon }) => (
        <button
          key={value}
          type="button"
          className={styles.option}
          aria-pressed={preference === value}
          onClick={() => {
            setPreference(value);
          }}
        >
          <Icon size={16} aria-hidden="true" />
          <span>{t.theme[value]}</span>
        </button>
      ))}
    </div>
  );
}
