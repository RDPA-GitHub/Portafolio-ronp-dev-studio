import type { ComponentPropsWithRef, ReactNode } from 'react';
import { buttonClass, type ButtonSize, type ButtonVariant } from '../Button/buttonClass';
import styles from '../Button/Button.module.css';
import { cx } from '../../../utils/cx';

interface Props extends Omit<ComponentPropsWithRef<'button'>, 'aria-label' | 'children'> {
  /** Nombre accesible OBLIGATORIO: el botón solo muestra un ícono. */
  readonly label: string;
  readonly icon: ReactNode;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

/** Botón solo-ícono. El nombre accesible también se muestra como sugerencia nativa (title). */
export function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, cx(styles.icon, className))}
      aria-label={label}
      title={label}
      {...rest}
    >
      {icon}
    </button>
  );
}
