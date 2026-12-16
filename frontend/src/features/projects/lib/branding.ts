import type { CSSProperties } from 'react';
import type { ProjectBranding } from '../types/project.types';

/** Colores propios del producto como variables CSS (su identidad, no la del portafolio). */
export const brandStyle = (branding: ProjectBranding): CSSProperties =>
  ({
    '--project-from': branding.gradient[0],
    '--project-to': branding.gradient[1],
    '--project-accent': branding.accent,
    '--project-surface': branding.surface,
  }) as CSSProperties;

/** Nombre de la transición compartida tarjeta → Hero (único por proyecto, como exige la API). */
export const projectVisualTransition = (slug: string): string => `project-visual-${slug}`;
