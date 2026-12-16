import {
  AppWindow,
  Bot,
  Boxes,
  Cable,
  Cloud,
  Cog,
  Database,
  Hexagon,
  Library,
  MessagesSquare,
  Plug,
  Puzzle,
  Route,
  Server,
  ServerCog,
  ShieldCheck,
  Smartphone,
  User,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useCallback } from 'react';
import type { Locale } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { Localized } from '../../../technology/types/technology.types';
import type { ArchitectureNodeType, ImplementationStatus } from '../types/caseStudy.types';

/** Traductor de contenido localizado al idioma activo. */
export function useTr() {
  const { locale } = useI18n();
  return useCallback((value: Localized) => value[locale], [locale]);
}

/** Fecha ISO (AAAA-MM-DD) legible en el idioma activo, sin desfase de zona horaria. */
export function formatDate(iso: string, locale: Locale): string {
  const date = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(locale === 'es' ? 'es-CL' : 'en-GB', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(date);
}

/** Tono visual de un estado: construido, en curso, previsto o fuera de servicio. */
export type StatusTone = 'built' | 'progress' | 'planned' | 'off';

export const statusTone = (status: ImplementationStatus): StatusTone => {
  switch (status) {
    case 'implemented':
    case 'tested':
    case 'inProduction':
      return 'built';
    case 'inDevelopment':
    case 'inDesign':
    case 'pendingValidation':
      return 'progress';
    case 'planned':
      return 'planned';
    case 'disabled':
      return 'off';
  }
};

export const NODE_ICONS: Record<ArchitectureNodeType, LucideIcon> = {
  person: User,
  system: Boxes,
  externalSystem: Cloud,
  webApp: AppWindow,
  mobileApp: Smartphone,
  api: Server,
  module: Puzzle,
  useCase: Workflow,
  port: Plug,
  adapter: Cable,
  domain: Hexagon,
  database: Database,
  messaging: MessagesSquare,
  proxy: Route,
  infrastructure: ServerCog,
  security: ShieldCheck,
  aiAgent: Bot,
  automation: Cog,
  library: Library,
};

/** Ancla estable de una decisión técnica (la usan la sección y el panel de arquitectura). */
export const decisionAnchor = (id: string) => `decision-${id}`;
