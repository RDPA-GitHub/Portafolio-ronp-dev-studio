import { TECH_ICONS, type TechIconId } from '../../../technology/data/techIcons';

/** Ícono de una tecnología (Simple Icons, CC0). Decorativo: el nombre siempre va como texto al lado. */
export function TechIcon({ id, className }: { readonly id: TechIconId; readonly className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="currentColor">
      <path d={TECH_ICONS[id].path} />
    </svg>
  );
}
