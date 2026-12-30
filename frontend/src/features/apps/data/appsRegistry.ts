import { ArrowLeftRight, Box, FileText, Workflow, type LucideIcon } from 'lucide-react';
import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { Messages } from '../../../i18n/locales/es/common';

/** Ruta de la zona (igual en ambos idiomas, como el resto de las secciones: app/navigation.ts). */
export const APPS_PATH = 'aplicaciones';

export type AppId = keyof Messages['apps']['items'];
export type AppFeature = keyof Messages['apps']['features'];

export interface UsefulApp {
  readonly id: AppId;
  /** Segmento de URL: /aplicaciones/<slug>. Minúsculas, números y guiones. */
  readonly slug: string;
  readonly Icon: LucideIcon;
  /** Rasgos que se muestran en la tarjeta (textos en i18n: apps.features). */
  readonly features: readonly AppFeature[];
  /** La aplicación va en su propio fragmento: se descarga solo al abrirla. */
  readonly Component: LazyExoticComponent<ComponentType>;
}

/**
 * Catálogo de «Aplicaciones útiles». Agregar una aplicación:
 *   1. su carpeta en features/apps/tools/<nombre>/ con un componente por defecto (*.lazy.ts);
 *   2. una entrada aquí;
 *   3. su nombre y resumen en apps.items de ambos idiomas (i18n/locales).
 * Las pruebas (tests/unit/apps.test.tsx) validan slugs, textos y que cada una abra.
 */
export const USEFUL_APPS: readonly UsefulApp[] = [
  {
    id: 'markdownPdf',
    slug: 'markdown-a-pdf',
    Icon: FileText,
    features: ['history', 'private', 'free'],
    Component: lazy(() => import('../tools/markdown-pdf/MarkdownPdfApp.lazy')),
  },
  {
    id: 'flowDiagram',
    slug: 'diagramas-de-flujo',
    Icon: Workflow,
    features: ['history', 'private', 'free'],
    Component: lazy(() => import('../tools/flow-diagram/FlowDiagramApp.lazy')),
  },
  {
    id: 'unitConverter',
    slug: 'conversor-de-unidades',
    Icon: ArrowLeftRight,
    features: ['liveRates', 'history', 'free'],
    Component: lazy(() => import('../tools/unit-converter/UnitConverterApp.lazy')),
  },
  {
    id: 'cad3d',
    slug: 'modelado-3d',
    Icon: Box,
    features: ['print3d', 'history', 'free'],
    Component: lazy(() => import('../tools/cad-3d/Cad3dApp.lazy')),
  },
];

export const findApp = (slug: string | undefined): UsefulApp | undefined =>
  USEFUL_APPS.find((app) => app.slug === slug);

export const appPath = (app: UsefulApp) => `${APPS_PATH}/${app.slug}`;
