import { ABOUT_ICONS, type AboutIconId } from './aboutIcons';

/** Ícono decorativo del contenido: el significado siempre lo lleva el texto que lo acompaña. */
export function AboutIcon({
  id,
  className,
}: {
  readonly id: AboutIconId;
  readonly className?: string | undefined;
}) {
  const Icon = ABOUT_ICONS[id];
  return <Icon className={className} aria-hidden="true" focusable="false" strokeWidth={1.75} />;
}
