import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';
import s from './ds.module.css';

interface FieldProps { label: string; hint?: string; error?: string; success?: string; optional?: string; children: (ids: { id: string; describedBy?: string; invalid: boolean; valid: boolean }) => ReactNode }

/** Campo accesible: etiqueta asociada, ayuda y error ligados con aria-describedby; el error no depende solo del color (ícono + texto). */
export function Field({ label, hint, error, success, optional, children }: FieldProps) {
  const id = useId();
  const msgId = `${id}-msg`;
  const msg = error ?? success ?? hint;
  return (
    <div className={s.field}>
      <label className={s.label} htmlFor={id}>{label}{optional && <small>{optional}</small>}</label>
      {children({ id, describedBy: msg ? msgId : undefined, invalid: !!error, valid: !!success && !error })}
      {msg && (
        <p id={msgId} className={s.hint} data-tone={error ? 'error' : success ? 'success' : undefined} role={error ? 'alert' : undefined}>
          {error && <AlertCircle aria-hidden="true" />}{success && !error && <CheckCircle2 aria-hidden="true" />}{msg}
        </p>
      )}
    </div>
  );
}

export function Input({ icon, force, valid, ...rest }: InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode; force?: 'focus'; valid?: boolean }) {
  const input = <input className={s.control} data-force={force} data-valid={valid || undefined} {...rest} />;
  return icon ? <div className={s.inputWrap}>{icon}{input}</div> : input;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={s.control} {...props} />;
}

export function Select({ children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <div className={s.selectWrap}><select className={s.control} {...rest}>{children}</select><ChevronDown aria-hidden="true" /></div>;
}

export function Checkbox({ label, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return <label className={s.check}><input type="checkbox" {...rest} /><span>{label}</span></label>;
}

export function Switch({ label, defaultChecked = false, disabled }: { label: string; defaultChecked?: boolean; disabled?: boolean }) {
  const [on, setOn] = useState(defaultChecked);
  const id = useId();
  return (
    <span className={s.switch}>
      <button id={id} type="button" role="switch" aria-checked={on} disabled={disabled} onClick={() => setOn(!on)} />
      <label htmlFor={id}>{label}</label>
    </span>
  );
}
