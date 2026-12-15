import { TECH_ICONS } from '../../data/techIcons';
import type { TechnologyGlyphId, TechnologyIcon } from '../../types/technology.types';
import { GLYPHS } from './glyphs';
import styles from './TechnologyGlyph.module.css';

/**
 * Ícono de una tecnología, siempre decorativo (el nombre va como texto al lado):
 * logotipo incorporado (Simple Icons, CC0; marcas de sus titulares, sin alterar), monograma
 * tipográfico para las tecnologías sin logotipo incorporado, o ícono genérico.
 */
export function TechnologyGlyph({
  icon,
  className,
}: {
  readonly icon: TechnologyIcon;
  readonly className?: string | undefined;
}) {
  if (icon.kind === 'brand')
    return (
      <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">
        <path d={TECH_ICONS[icon.id].path} />
      </svg>
    );
  if (icon.kind === 'monogram')
    return (
      <span
        className={`${styles.monogram} ${className ?? ''}`}
        aria-hidden="true"
        data-length={icon.text.length}
      >
        {icon.text}
      </span>
    );
  return <CategoryGlyph id={icon.id} className={className} />;
}

export function CategoryGlyph({
  id,
  className,
}: {
  readonly id: TechnologyGlyphId;
  readonly className?: string | undefined;
}) {
  const Icon = GLYPHS[id];
  return <Icon className={className} aria-hidden="true" focusable="false" strokeWidth={1.75} />;
}
