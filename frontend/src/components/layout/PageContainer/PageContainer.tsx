import type { ElementType, ReactNode } from 'react';
import styles from './PageContainer.module.css';
import { cx } from '../../../utils/cx';

export type PageWidth = 'default' | 'wide' | 'prose' | 'full';

interface Props {
  readonly children: ReactNode;
  /** default 1320 px · wide 1600 px (encabezado, pie) · prose 68ch (lectura) · full sin límite. */
  readonly width?: PageWidth;
  readonly as?: ElementType;
  readonly className?: string | undefined;
}

/**
 * Ancho máximo, centrado y márgenes laterales responsive (con zonas seguras).
 * Ninguna página define sus propios márgenes generales: todas usan este contenedor.
 */
export function PageContainer({ children, width = 'default', as: Tag = 'div', className }: Props) {
  return (
    <Tag className={cx(styles.container, className)} data-width={width}>
      {children}
    </Tag>
  );
}
