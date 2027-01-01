import type { FeatureKind } from '../lib/model';

/*
 * Contenido del manual de uso: datos puros (sin JSX), un archivo por idioma.
 * Marcado en línea dentro de los textos: **negrita** y [[Tecla]] (se muestra como tecla).
 */

export type ManualImage =
  | 'plantillas'
  | 'interfaz'
  | 'operacion'
  | 'croquis'
  | 'plano-croquis'
  | 'extrusion'
  | 'menu'
  | 'modificar'
  | 'engranaje'
  | 'seccion'
  | 'impresion'
  | 'ensamblaje'
  | 'plano'
  | 'render'
  | 'exportar';

export interface Callout {
  readonly n: number;
  /** Posición del número sobre la imagen, en % del ancho y del alto. */
  readonly x: number;
  readonly y: number;
}

export type Block =
  | { readonly type: 'p'; readonly text: string }
  | { readonly type: 'h'; readonly text: string }
  | { readonly type: 'steps'; readonly items: readonly string[] }
  | { readonly type: 'list'; readonly items: readonly string[] }
  | {
      readonly type: 'figure';
      readonly img: ManualImage;
      readonly alt: string;
      readonly caption?: string;
      /** Ancho máximo (px) para capturas pequeñas, como un panel o un menú. */
      readonly narrow?: number;
      readonly callouts?: readonly Callout[];
      readonly legend?: readonly { readonly n: number; readonly title: string; readonly text: string }[];
    }
  | { readonly type: 'tip' | 'note' | 'warn'; readonly title?: string; readonly text: string }
  | { readonly type: 'keys'; readonly rows: readonly (readonly [string, string])[] }
  | {
      readonly type: 'table';
      readonly head: readonly string[];
      readonly rows: readonly (readonly string[])[];
    }
  | {
      readonly type: 'cards';
      readonly items: readonly { readonly kind: FeatureKind; readonly text: string }[];
    }
  | { readonly type: 'holeTable' };

export type ChapterIcon =
  | 'start'
  | 'layout'
  | 'view'
  | 'tutorial'
  | 'features'
  | 'sketch'
  | 'menu'
  | 'mechanical'
  | 'assembly'
  | 'drawing'
  | 'render'
  | 'print'
  | 'save'
  | 'keys'
  | 'help';

export interface Chapter {
  readonly id: string;
  readonly icon: ChapterIcon;
  readonly title: string;
  readonly lead: string;
  readonly blocks: readonly Block[];
}

export interface ManualContent {
  readonly ui: {
    readonly title: string;
    readonly subtitle: string;
    readonly contents: string;
    readonly search: string;
    readonly noResults: string;
    readonly chapterOf: string;
    readonly previous: string;
    readonly next: string;
    readonly close: string;
    readonly enlarge: string;
    readonly holeHead: readonly string[];
    readonly tip: string;
    readonly note: string;
    readonly warn: string;
  };
  readonly chapters: readonly Chapter[];
}
