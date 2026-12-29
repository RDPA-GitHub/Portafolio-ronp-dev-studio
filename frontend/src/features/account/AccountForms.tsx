import { Check, Eye, EyeOff, X } from 'lucide-react';
import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { cx } from '../../utils/cx';
import { checkPassword, passwordScore } from './passwordStrength';
import styles from './AccountPages.module.css';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  readonly label: string;
  readonly hint?: string | undefined;
  readonly error?: string | undefined;
  readonly trailing?: ReactNode;
}

/** Campo con etiqueta visible, ayuda y error asociados (aria-describedby / aria-invalid). */
export function Field({ label, hint, error, trailing, ...input }: FieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const described = [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={cx(styles.control, error && styles.hasError)}>
        <input
          id={id}
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          {...input}
        />
        {trailing}
      </div>
      {hint && (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={styles.fieldError}>
          {error}
        </p>
      )}
    </div>
  );
}

interface PasswordProps extends Omit<FieldProps, 'type' | 'trailing'> {
  /** Muestra el medidor y los requisitos (registro y contraseña nueva). */
  readonly meter?: { readonly email: string } | undefined;
}

export function PasswordField({ meter, value, ...rest }: PasswordProps) {
  const { t } = useI18n();
  const tx = t.account;
  const [visible, setVisible] = useState(false);
  const password = typeof value === 'string' ? value : '';
  const score = passwordScore(password);
  const checks = meter ? checkPassword(password, meter.email) : null;
  return (
    <div className={styles.passwordBlock}>
      <Field
        {...rest}
        value={value}
        type={visible ? 'text' : 'password'}
        trailing={
          <button
            type="button"
            className={styles.reveal}
            aria-label={visible ? tx.fields.hide : tx.fields.show}
            aria-pressed={visible}
            onClick={() => {
              setVisible((v) => !v);
            }}
          >
            {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        }
      />
      {checks && (
        <div className={styles.meter}>
          <div className={styles.meterBar} data-score={password ? score : undefined} aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={cx(styles.meterStep, password && i < Math.max(1, score) && styles.meterOn)}
              />
            ))}
          </div>
          <p className={styles.meterLabel} aria-live="polite">
            {password
              ? format(tx.strength.label, { level: tx.strength.levels[score] ?? '' })
              : tx.strength.tip}
          </p>
          <ul className={styles.rules}>
            {(
              [
                ['length', tx.strength.length],
                ['notEmail', tx.strength.notEmail],
                ['variety', tx.strength.variety],
              ] as const
            ).map(([key, text]) => (
              <li key={key} className={cx(styles.rule, checks[key] && password && styles.ruleOk)}>
                {checks[key] && password ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Mensaje del formulario (error o confirmación), anunciado a los lectores de pantalla. */
export function FormMessage({
  kind,
  children,
}: {
  readonly kind: 'error' | 'success' | 'info';
  readonly children: ReactNode;
}) {
  return (
    <p className={cx(styles.message, styles[`message-${kind}`])} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </p>
  );
}
