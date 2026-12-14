import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import s from './ds.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost';
type Size = 'sm' | 'md' | 'lg';
type Force = 'hover' | 'active' | 'focus';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant; size?: Size; loading?: boolean; status?: 'success' | 'error';
  iconStart?: ReactNode; iconEnd?: ReactNode; force?: Force;
}

export function Button({ variant = 'secondary', size = 'md', loading, status, iconStart, iconEnd, force, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      className={cx(s.btn, s[variant], size !== 'md' && s[size], className)}
      data-force={force} data-loading={loading || undefined} data-status={status}
      aria-busy={loading || undefined} disabled={disabled} {...rest}
    >
      {loading && <LoaderCircle className={s.spin} aria-hidden="true" />}
      {iconStart && <span style={{ display: 'contents' }}>{iconStart}</span>}
      <span>{children}</span>
      {iconEnd && <span style={{ display: 'contents' }}>{iconEnd}</span>}
      {loading && <span className="visually-hidden">Cargando</span>}
    </button>
  );
}

export function ButtonLink({ variant = 'secondary', size = 'md', iconStart, iconEnd, className, children, ...rest }:
  AnchorHTMLAttributes<HTMLAnchorElement> & { variant?: Variant; size?: Size; iconStart?: ReactNode; iconEnd?: ReactNode }) {
  return (
    <a className={cx(s.btn, s[variant], size !== 'md' && s[size], className)} {...rest}>
      {iconStart}<span>{children}</span>{iconEnd}
    </a>
  );
}

/** Botón solo-ícono: SIEMPRE lleva nombre accesible (label) y tooltip visible. */
export function IconButton({ label, children, variant = 'secondary', size = 'md', href, force, tooltip = true, ...rest }:
  { label: string; children: ReactNode; variant?: Variant; size?: Size; href?: string; force?: Force; tooltip?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = cx(s.btn, s.iconBtn, s[variant], size !== 'md' && s[size]);
  const el = href
    ? <a className={cls} href={href} aria-label={label} data-force={force} target="_blank" rel="noreferrer">{children}</a>
    : <button className={cls} aria-label={label} data-force={force} {...rest}>{children}</button>;
  return tooltip ? <Tooltip text={label}>{el}</Tooltip> : el;
}

export function LinkArrow({ children, href = '#' }: { children: ReactNode; href?: string }) {
  return <a className={s.linkArrow} href={href}>{children}<ArrowRight aria-hidden="true" /></a>;
}

export function TextLink({ children, href = '#', force }: { children: ReactNode; href?: string; force?: 'hover' }) {
  return <a className={s.link} href={href} data-force={force}>{children}</a>;
}

export function Tooltip({ text, children, open }: { text: string; children: ReactNode; open?: boolean }) {
  return (
    <span className={s.tooltipWrap} data-force={open ? 'open' : undefined}>
      {children}
      <span className={s.tooltip} role="tooltip" aria-hidden="true">{text}</span>
    </span>
  );
}
