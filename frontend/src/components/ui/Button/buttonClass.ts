import { cx } from '../../../utils/cx';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

/** Clases de un botón del sistema (también para enlaces con aspecto de botón). */
export const buttonClass = (variant: ButtonVariant, size: ButtonSize, extra?: string) =>
  cx(styles.button, styles[variant], size !== 'md' && styles[size], extra);
