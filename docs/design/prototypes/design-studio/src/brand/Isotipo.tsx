import { useId } from 'react';
import { GRADIENTS, ISOTIPO_BOX, ISOTIPO_D } from './isotipo';

type Variant = 'principal' | 'oscuro' | 'claro' | 'auto' | 'mono';

interface Props {
  /** auto = cambia con el tema (oscuro/claro); mono = currentColor */
  variant?: Variant;
  height?: number | string;
  title?: string;
  className?: string;
}

/** Isotipo R con la geometría maestra de REF-001. Solo cambia el color, nunca la forma. */
export function Isotipo({ variant = 'auto', height = 40, title, className }: Props) {
  const id = 'iso' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const { x, y, w, h } = ISOTIPO_BOX;
  const grad = (name: keyof typeof GRADIENTS, gid: string) => (
    <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={x + w} y2={y + h}>
      {GRADIENTS[name].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
    </linearGradient>
  );
  const fill = variant === 'mono' ? 'currentColor' : `url(#${id})`;
  return (
    <svg
      className={className}
      viewBox={`${x} ${y} ${w} ${h}`}
      height={height}
      style={{ aspectRatio: `${w} / ${h}`, display: 'block', height, width: 'auto' }}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-isotipo={variant}
    >
      <defs>
        {variant === 'auto' ? <>{grad('oscuro', `${id}-d`)}{grad('claro', `${id}-l`)}</> : variant !== 'mono' && grad(variant, id)}
      </defs>
      {variant === 'auto' ? (
        <>
          <path d={ISOTIPO_D} fill={`url(#${id}-d)`} fillRule="evenodd" style={{ display: 'var(--isotipo-dark-display)' }} />
          <path d={ISOTIPO_D} fill={`url(#${id}-l)`} fillRule="evenodd" style={{ display: 'var(--isotipo-light-display)' }} />
        </>
      ) : <path d={ISOTIPO_D} fill={fill} fillRule="evenodd" />}
    </svg>
  );
}

/** Logotipo horizontal (isotipo + RONP / DEV STUDIO) en HTML, para la interfaz. */
export function Logotipo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logotipo" data-compact={compact || undefined}>
      <Isotipo height={compact ? 28 : 34} />
      <span className="logotipo__text" aria-hidden="true">
        <span className="logotipo__main">RONP</span>
        <span className="logotipo__sub">DEV STUDIO</span>
      </span>
      <span className="visually-hidden">RONP Dev Studio</span>
    </span>
  );
}
