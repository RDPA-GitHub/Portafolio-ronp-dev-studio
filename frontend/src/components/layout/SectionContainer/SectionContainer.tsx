import { useId, type ReactNode } from 'react';
import { PageContainer, type PageWidth } from '../PageContainer/PageContainer';
import styles from './SectionContainer.module.css';
import { cx } from '../../../utils/cx';

interface Props {
  /** Ancla de la sección (#id), compatible con la altura del encabezado. */
  readonly id?: string;
  readonly eyebrow?: ReactNode;
  readonly title?: ReactNode;
  /** h1 solo para la sección principal de una página; el resto, h2. */
  readonly titleLevel?: 1 | 2;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly children?: ReactNode;
  /** default transparente · subtle superficie secundaria · elevated superficie con borde. */
  readonly variant?: 'default' | 'subtle' | 'elevated';
  readonly spacing?: 'default' | 'compact';
  readonly width?: PageWidth;
  readonly divider?: boolean;
  readonly className?: string | undefined;
}

/**
 * Bloque de contenido de una página: espaciado vertical, fondo y encabezado (antetítulo, título,
 * descripción, acciones) homogéneos. Sin alturas fijas: el contenido dinámico nunca se corta.
 */
export function SectionContainer({
  id,
  eyebrow,
  title,
  titleLevel = 2,
  description,
  actions,
  children,
  variant = 'default',
  spacing = 'default',
  width = 'default',
  divider = false,
  className,
}: Props) {
  const titleId = useId();
  const Heading = titleLevel === 1 ? 'h1' : 'h2';
  return (
    <section
      id={id}
      className={cx(styles.section, className)}
      data-variant={variant}
      data-spacing={spacing}
      data-divider={divider || undefined}
      aria-labelledby={title ? titleId : undefined}
    >
      <PageContainer width={width}>
        {(eyebrow ?? title ?? description ?? actions) && (
          <div className={styles.head}>
            <div className={styles.headText}>
              {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
              {title && (
                <Heading id={titleId} className={styles.title} data-level={titleLevel}>
                  {title}
                </Heading>
              )}
              {description && <p className={styles.description}>{description}</p>}
            </div>
            {actions && <div className={styles.actions}>{actions}</div>}
          </div>
        )}
        {children}
      </PageContainer>
    </section>
  );
}
