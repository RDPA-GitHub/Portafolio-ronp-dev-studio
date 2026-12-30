import { ChevronDown } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';
import type { Vec3 } from '../lib/model';
import { evaluateExpression, formatNumber } from '../lib/numbers';
import styles from '../Cad3dApp.module.css';

/*
 * Campos de propiedades con el comportamiento de un CAD:
 *   - escribir expresiones («40/2», «3*12+5») — se evalúan sin eval();
 *   - arrastrar la etiqueta para cambiar el valor (Mayús = ×10, Alt = ×0,1);
 *   - flechas ↑/↓ con el mismo paso; Enter confirma, Esc restaura;
 *   - el cambio se aplica en vivo mientras el valor es válido (la vista responde al instante).
 */

interface NumberFieldProps {
  readonly label: string;
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly unit?: string;
  readonly integer?: boolean;
  readonly compact?: boolean;
  readonly accent?: 'x' | 'y' | 'z';
  readonly disabled?: boolean;
  readonly hint?: string;
}

export function NumberField({
  label,
  value,
  onChange,
  min = -1e5,
  max = 1e5,
  step = 1,
  unit = '',
  integer = false,
  compact = false,
  accent,
  disabled = false,
  hint,
}: NumberFieldProps) {
  const id = useId();
  const hintId = useId();
  const [text, setText] = useState(formatNumber(value));
  const [focused, setFocused] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const scrub = useRef<{ x: number; start: number; moved: boolean } | null>(null);

  const clamp = (v: number) => {
    const c = Math.min(max, Math.max(min, v));
    return integer ? Math.round(c) : c;
  };
  const apply = (raw: string) => {
    const v = evaluateExpression(raw);
    if (v === null) {
      setInvalid(raw.trim() !== '');
      return;
    }
    setInvalid(false);
    const next = clamp(v);
    if (next !== value) onChange(next);
  };
  const nudge = (direction: number, factor: number) => {
    const next = clamp(value + direction * step * factor);
    onChange(next);
    setText(formatNumber(next));
  };

  return (
    <div className={styles.field} data-compact={compact || undefined} data-accent={accent}>
      <label
        htmlFor={id}
        className={styles.fieldLabel}
        data-scrub={!disabled || undefined}
        onPointerDown={(e) => {
          if (disabled || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          scrub.current = { x: e.clientX, start: value, moved: false };
        }}
        onPointerMove={(e) => {
          const s = scrub.current;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (!s.moved && Math.abs(dx) < 3) return;
          s.moved = true;
          const factor = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
          const next = clamp(s.start + Math.round(dx / 4) * step * factor);
          if (next !== value) onChange(next);
        }}
        onPointerUp={(e) => {
          const s = scrub.current;
          scrub.current = null;
          if (s && !s.moved) document.getElementById(id)?.focus();
          e.currentTarget.releasePointerCapture(e.pointerId);
        }}
      >
        {label}
      </label>
      <div className={styles.inputWrap} data-invalid={invalid || undefined}>
        <input
          id={id}
          className={styles.numberInput}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          value={focused ? text : formatNumber(value)}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? hintId : undefined}
          onFocus={(e) => {
            setFocused(true);
            setText(formatNumber(value));
            e.currentTarget.select();
          }}
          onBlur={() => {
            setFocused(false);
            setInvalid(false);
            setText(formatNumber(value));
          }}
          onChange={(e) => {
            setText(e.target.value);
            apply(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault();
              nudge(e.key === 'ArrowUp' ? 1 : -1, e.shiftKey ? 10 : e.altKey ? 0.1 : 1);
            } else if (e.key === 'Enter') {
              apply(text);
              e.currentTarget.blur();
            } else if (e.key === 'Escape') {
              e.stopPropagation();
              setText(formatNumber(value));
              setInvalid(false);
              e.currentTarget.blur();
            }
          }}
        />
        {unit && <span className={styles.unit}>{unit}</span>}
      </div>
      {hint && (
        <p id={hintId} className={styles.fieldHint}>
          {hint}
        </p>
      )}
    </div>
  );
}

interface SelectFieldProps<T extends string> {
  readonly label: string;
  readonly value: T;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly onChange: (value: T) => void;
  readonly disabled?: boolean;
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: SelectFieldProps<T>) {
  const id = useId();
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.fieldLabel}>
        {label}
      </label>
      <div className={styles.selectWrap}>
        <select
          id={id}
          className={styles.select}
          value={value}
          disabled={disabled}
          onChange={(e) => {
            onChange(e.target.value as T);
          }}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden="true" />
      </div>
    </div>
  );
}

export function ToggleField({
  label,
  checked,
  onChange,
  disabled,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (v: boolean) => void;
  readonly disabled?: boolean;
}) {
  return (
    <label className={styles.toggle}>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.checked);
        }}
      />
      <span className={styles.toggleTrack} aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

export function Vec3Field({
  label,
  value,
  onChange,
  unit,
  step = 1,
  min,
  max,
}: {
  readonly label: string;
  readonly value: Vec3;
  readonly onChange: (v: Vec3) => void;
  readonly unit: string;
  readonly step?: number;
  readonly min?: number;
  readonly max?: number;
}) {
  const set = (i: 0 | 1 | 2, v: number) => {
    const next: Vec3 = [...value];
    next[i] = v;
    onChange(next);
  };
  return (
    <fieldset className={styles.vec3}>
      <legend className={styles.fieldLabel}>{label}</legend>
      <div className={styles.vec3Row}>
        {(['x', 'y', 'z'] as const).map((axis, i) => (
          <NumberField
            key={axis}
            label={axis.toUpperCase()}
            accent={axis}
            compact
            value={value[i as 0 | 1 | 2]}
            onChange={(v) => {
              set(i as 0 | 1 | 2, v);
            }}
            unit={unit}
            step={step}
            {...(min !== undefined ? { min } : {})}
            {...(max !== undefined ? { max } : {})}
          />
        ))}
      </div>
    </fieldset>
  );
}

/** Sección plegable de un panel de propiedades. */
export function PanelSection({
  title,
  children,
  defaultOpen = true,
  actions,
}: {
  readonly title: string;
  readonly children: ReactNode;
  readonly defaultOpen?: boolean;
  readonly actions?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <section className={styles.panelSection}>
      <div className={styles.panelSectionHead}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => {
            setOpen((o) => !o);
          }}
        >
          <ChevronDown aria-hidden="true" data-open={open || undefined} />
          <h3>{title}</h3>
        </button>
        {actions}
      </div>
      <div id={id} hidden={!open} className={styles.panelSectionBody}>
        {children}
      </div>
    </section>
  );
}
