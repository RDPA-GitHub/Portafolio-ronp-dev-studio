import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { buttonClass, type ButtonSize, type ButtonVariant } from './buttonClass';

interface Look {
  readonly variant?: ButtonVariant | undefined;
  readonly size?: ButtonSize | undefined;
  readonly iconStart?: ReactNode;
  readonly iconEnd?: ReactNode;
}

/** Botón nativo (acciones). Para navegar se usa ButtonLink: nunca un botón que cambia de página. */
export function Button({
  variant = 'secondary',
  size = 'md',
  iconStart,
  iconEnd,
  className,
  children,
  type = 'button',
  ...rest
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {iconStart}
      <span>{children}</span>
      {iconEnd}
    </button>
  );
}

/** Enlace interno con aspecto de botón (React Router: sin recarga de página). */
export function ButtonLink({
  variant = 'secondary',
  size = 'md',
  iconStart,
  iconEnd,
  className,
  children,
  ...rest
}: Look & LinkProps) {
  return (
    <Link
      className={buttonClass(variant, size, typeof className === 'string' ? className : undefined)}
      {...rest}
    >
      {iconStart}
      <span>{children}</span>
      {iconEnd}
    </Link>
  );
}
