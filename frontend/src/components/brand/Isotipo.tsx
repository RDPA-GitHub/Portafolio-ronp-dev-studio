import { useId } from 'react';
import { GRADIENTS, ISOTIPO_BOX, ISOTIPO_D } from './isotipo-geometry';

type Variant = 'auto' | 'principal' | 'oscuro' | 'claro' | 'mono';

interface Props {
  /** auto: cambia con el tema (también en paneles con data-theme anidado); mono: currentColor. */
  readonly variant?: Variant;
  readonly height?: number | string;
  /** Texto alternativo. Sin título, el isotipo es decorativo (aria-hidden). */
  readonly title?: string | undefined;
  readonly className?: string | undefined;
}

/** Isotipo R con la geometría maestra de REF-001 (P001). Solo cambia el color, nunca la forma. */
export function Isotipo({ variant = 'auto', height = 40, title, className }: Props) {
  const id = `iso${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { x, y, w, h } = ISOTIPO_BOX;
  const gradient = (name: keyof typeof GRADIENTS, gradientId: string) => (
    <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + w} y2={y + h}>
      {GRADIENTS[name].map(([offset, color]) => (
        <stop key={offset} offset={offset} stopColor={color} />
      ))}
    </linearGradient>
  );

  return (
    <svg
      className={className}
      viewBox={`${x} ${y} ${w} ${h}`}
      style={{ aspectRatio: `${w} / ${h}`, display: 'block', height, width: 'auto' }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {variant === 'auto' ? (
        <>
          <defs>
            {gradient('oscuro', `${id}-d`)}
            {gradient('claro', `${id}-l`)}
          </defs>
          <path
            d={ISOTIPO_D}
            fill={`url(#${id}-d)`}
            fillRule="evenodd"
            style={{ display: 'var(--isotipo-dark-display)' }}
          />
          <path
            d={ISOTIPO_D}
            fill={`url(#${id}-l)`}
            fillRule="evenodd"
            style={{ display: 'var(--isotipo-light-display)' }}
          />
        </>
      ) : variant === 'mono' ? (
        <path d={ISOTIPO_D} fill="currentColor" fillRule="evenodd" />
      ) : (
        <>
          <defs>{gradient(variant, id)}</defs>
          <path d={ISOTIPO_D} fill={`url(#${id})`} fillRule="evenodd" />
        </>
      )}
    </svg>
  );
}
