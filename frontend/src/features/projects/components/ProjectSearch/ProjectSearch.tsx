import { Search, X } from 'lucide-react';
import { useId, useRef } from 'react';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from './ProjectSearch.module.css';

interface Props {
  readonly value: string;
  readonly onChange: (value: string) => void;
}

/** Búsqueda mientras se escribe (local, sin red), con limpieza rápida que devuelve el foco. */
export function ProjectSearch({ value, onChange }: Props) {
  const { t } = useI18n();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className={styles.search} role="search">
      <label className="visually-hidden" htmlFor={id}>
        {t.projects.searchLabel}
      </label>
      <Search className={styles.icon} aria-hidden="true" focusable="false" />
      <input
        ref={input}
        id={id}
        className={styles.input}
        type="search"
        value={value}
        placeholder={t.projects.searchPlaceholder}
        aria-describedby={`${id}-hint`}
        autoComplete="off"
        spellCheck={false}
        maxLength={80}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.preventDefault();
            onChange('');
          }
        }}
      />
      <span id={`${id}-hint`} className="visually-hidden">
        {t.projects.searchHint}
      </span>
      {value && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <X aria-hidden="true" focusable="false" />
          <span className="visually-hidden">{t.projects.searchClear}</span>
        </button>
      )}
    </div>
  );
}
