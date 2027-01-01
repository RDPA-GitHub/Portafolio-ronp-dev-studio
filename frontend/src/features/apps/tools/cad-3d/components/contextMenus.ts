import {
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpFromLine,
  Check,
  Combine,
  Copy,
  Drill,
  EyeOff,
  Focus,
  Grid2x2,
  Home,
  LoaderPinwheel,
  Minus,
  PencilRuler,
  PenTool,
  Plus,
  Redo2,
  Rotate3d,
  SquaresIntersect,
  Trash,
  Undo2,
  X,
} from 'lucide-react';
import { format } from '../../../../../i18n/config';
import { FEATURE_SPECS, type FeatureKind, type Vec3 } from '../lib/model';
import type { OriginPlane } from '../lib/planes';
import { hasDraft, type DraftKind, type FeatureDraft, type ModifyKind } from '../lib/workflow';
import type { CadTexts } from '../texts';
import type { MenuItem } from './MarkingMenu';
import { FEATURE_ICONS } from './Ribbon';

/*
 * Contenido del menú del clic derecho según el contexto (como en Inventor): sobre una operación,
 * sobre el vacío, durante la elección del plano, con una operación en curso o en el ensamblaje.
 * Funciones puras: reciben las acciones de la app y devuelven los ocho comandos radiales y la lista.
 */

export interface MenuContent {
  readonly radial: readonly (MenuItem | null)[];
  readonly list: readonly MenuItem[];
}

/** Lo mínimo de una operación que necesita su menú (sin referencias al documento). */
export interface MenuFeature {
  readonly id: string;
  readonly kind: FeatureKind;
  readonly suppressed: boolean;
}

export interface MenuActions {
  readonly fit: () => void;
  readonly home: () => void;
  readonly newSketch: () => void;
  readonly sketchOnPlane: (plane: OriginPlane) => void;
  readonly sketchOnFace: (point: Vec3, normal: Vec3) => void;
  readonly startDraft: (kind: DraftKind, fromId?: string) => void;
  readonly editOperation: (id: string) => void;
  readonly editSketch: (id: string) => void;
  readonly duplicate: (id: string) => void;
  readonly toggleSuppress: (id: string) => void;
  readonly remove: (id: string) => void;
  readonly add: (kind: FeatureKind) => void;
  readonly undo: () => void;
  readonly redo: () => void;
  /** Redondeo, chaflán, vaciado o empujar, con lo elegido en la vista. */
  readonly modify: (kind: ModifyKind) => void;
  /** Otra operación con una copia del mismo croquis. */
  readonly reuseSketch: (id: string) => void;
}

/** Comandos para la arista o las caras elegidas. */
export function pickItems(tx: CadTexts, kind: 'edge' | 'face', planar: boolean, a: MenuActions): MenuItem[] {
  const modify = (id: ModifyKind): MenuItem => ({
    id,
    label: tx.kinds[id],
    icon: FEATURE_ICONS[id],
    run: () => {
      a.modify(id);
    },
  });
  if (kind === 'edge') return [modify('fillet'), modify('chamfer')];
  return [
    modify('moveFace'),
    ...(planar
      ? [
          {
            id: 'hole',
            label: tx.modify.holeHere,
            icon: Drill,
            shortcut: 'H',
            run: () => {
              a.add('hole');
            },
          },
        ]
      : []),
    modify('shell'),
    modify('fillet'),
    modify('chamfer'),
  ];
}

export function edgeMenu(tx: CadTexts, a: MenuActions): MenuContent {
  const [fillet, chamfer] = pickItems(tx, 'edge', false, a);
  return {
    radial: [
      fillet ?? null,
      null,
      chamfer ?? null,
      null,
      { id: 'fit', label: tx.menu.fit, icon: Focus, shortcut: 'F', run: a.fit },
      null,
      { id: 'home', label: tx.menu.home, icon: Home, run: a.home },
      null,
    ],
    list: [],
  };
}

export function featureMenu(
  tx: CadTexts,
  f: MenuFeature,
  point: Vec3 | undefined,
  normal: Vec3 | undefined,
  a: MenuActions,
  picks: readonly MenuItem[] = [],
): MenuContent {
  const isOp = hasDraft(f.kind);
  const hasSketch = !!FEATURE_SPECS[f.kind].profile;
  return {
    radial: [
      point && normal
        ? {
            id: 'sketch-face',
            label: tx.menu.sketchOnFace,
            icon: PencilRuler,
            shortcut: 'S',
            run: () => {
              a.sketchOnFace(point, normal);
            },
          }
        : null,
      isOp
        ? {
            id: 'edit',
            label: format(tx.menu.edit, { kind: tx.kinds[f.kind] }),
            icon: FEATURE_ICONS[f.kind],
            run: () => {
              a.editOperation(f.id);
            },
          }
        : f.kind === 'sketch'
          ? {
              id: 'extrude',
              label: tx.featureDialog.extrudeNow,
              icon: ArrowUpFromLine,
              shortcut: 'E',
              run: () => {
                a.startDraft('extrude', f.id);
              },
            }
          : null,
      hasSketch
        ? {
            id: 'edit-sketch',
            label: tx.menu.editSketch,
            icon: PenTool,
            run: () => {
              a.editSketch(f.id);
            },
          }
        : null,
      {
        id: 'duplicate',
        label: tx.feature.duplicate,
        icon: Copy,
        run: () => {
          a.duplicate(f.id);
        },
      },
      { id: 'fit', label: tx.menu.fit, icon: Focus, shortcut: 'F', run: a.fit },
      {
        id: 'suppress',
        label: f.suppressed ? tx.feature.unsuppress : tx.feature.suppress,
        icon: EyeOff,
        run: () => {
          a.toggleSuppress(f.id);
        },
      },
      {
        id: 'remove',
        label: tx.feature.remove,
        icon: Trash,
        shortcut: 'Supr',
        danger: true,
        run: () => {
          a.remove(f.id);
        },
      },
      f.kind === 'sketch'
        ? {
            id: 'revolve',
            label: tx.featureDialog.revolveNow,
            icon: Rotate3d,
            shortcut: 'R',
            run: () => {
              a.startDraft('revolve', f.id);
            },
          }
        : null,
    ],
    list: [
      ...picks,
      ...(hasSketch && f.kind !== 'sketch'
        ? [
            {
              id: 'reuse',
              label: tx.modify.reuse,
              icon: PencilRuler,
              run: () => {
                a.reuseSketch(f.id);
              },
            },
          ]
        : []),
      { id: 'new-sketch', label: tx.menu.newSketch, icon: PencilRuler, shortcut: 'S', run: a.newSketch },
      { id: 'home', label: tx.menu.home, icon: Home, run: a.home },
    ],
  };
}

export function emptyMenu(
  tx: CadTexts,
  canUndo: boolean,
  canRedo: boolean,
  a: MenuActions,
  plane: OriginPlane | null,
): MenuContent {
  return {
    radial: [
      plane
        ? {
            id: 'sketch',
            label: format(tx.planes.sketchOn, { plane: tx.planes[plane] }),
            icon: PencilRuler,
            shortcut: 'S',
            run: () => {
              a.sketchOnPlane(plane);
            },
          }
        : { id: 'sketch', label: tx.menu.newSketch, icon: PencilRuler, shortcut: 'S', run: a.newSketch },
      {
        id: 'extrude',
        label: tx.kinds.extrude,
        icon: ArrowUpFromLine,
        shortcut: 'E',
        run: () => {
          a.startDraft('extrude');
        },
      },
      {
        id: 'revolve',
        label: tx.kinds.revolve,
        icon: Rotate3d,
        shortcut: 'R',
        run: () => {
          a.startDraft('revolve');
        },
      },
      {
        id: 'hole',
        label: tx.kinds.hole,
        icon: Drill,
        shortcut: 'H',
        run: () => {
          a.add('hole');
        },
      },
      { id: 'fit', label: tx.menu.fit, icon: Focus, shortcut: 'F', run: a.fit },
      {
        id: 'linear',
        label: tx.kinds.linearPattern,
        icon: Grid2x2,
        run: () => {
          a.add('linearPattern');
        },
      },
      { id: 'undo', label: tx.undo, icon: Undo2, shortcut: 'Ctrl+Z', disabled: !canUndo, run: a.undo },
      { id: 'home', label: tx.menu.home, icon: Home, run: a.home },
    ],
    list: [
      { id: 'redo', label: tx.redo, icon: Redo2, shortcut: 'Ctrl+Y', disabled: !canRedo, run: a.redo },
      {
        id: 'circular',
        label: tx.kinds.circularPattern,
        icon: LoaderPinwheel,
        run: () => {
          a.add('circularPattern');
        },
      },
      {
        id: 'mirror',
        label: tx.kinds.mirror,
        icon: ArrowLeftRight,
        run: () => {
          a.add('mirror');
        },
      },
    ],
  };
}

export function planeMenu(tx: CadTexts, pick: (plane: OriginPlane) => void, cancel: () => void): MenuContent {
  const item = (plane: OriginPlane): MenuItem => ({
    id: plane,
    label: tx.planes[plane],
    icon: PencilRuler,
    run: () => {
      pick(plane);
    },
  });
  return {
    radial: [
      item('xy'),
      null,
      item('yz'),
      null,
      { id: 'cancel', label: tx.planes.cancel, icon: X, shortcut: 'Esc', run: cancel },
      null,
      item('xz'),
      null,
    ],
    list: [],
  };
}

export function draftMenu(
  tx: CadTexts,
  d: FeatureDraft,
  change: (next: FeatureDraft) => void,
  accept: () => void,
  cancel: () => void,
): MenuContent {
  // Unir, cortar e invertir solo valen para las operaciones con perfil.
  const profiled = d.kind === 'extrude' || d.kind === 'revolve';
  const op = (o: 'add' | 'cut' | 'intersect', icon: MenuItem['icon']): MenuItem => ({
    id: o,
    label: tx.featureDialog[o === 'add' ? 'join' : o],
    icon,
    run: () => {
      change({
        ...d,
        op: o,
        params: o === 'add' && d.params.extent === 'through' ? { ...d.params, extent: 'distance' } : d.params,
      });
    },
  });
  return {
    radial: [
      { id: 'ok', label: tx.featureDialog.ok, icon: Check, shortcut: 'Enter', run: accept },
      profiled ? op('add', Plus) : null,
      profiled
        ? {
            id: 'flip',
            label: tx.menu.flip,
            icon: ArrowLeftRight,
            run: () => {
              change({
                ...d,
                directionSet: true,
                params: { ...d.params, flip: d.params.flip !== true, symmetric: false },
              });
            },
          }
        : null,
      profiled ? op('cut', Minus) : null,
      { id: 'cancel', label: tx.featureDialog.cancel, icon: X, shortcut: 'Esc', run: cancel },
      profiled ? op('intersect', SquaresIntersect) : null,
      d.kind === 'extrude'
        ? {
            id: 'sym',
            label: tx.featureDialog.symmetric,
            icon: ArrowUpDown,
            run: () => {
              change({
                ...d,
                directionSet: true,
                params: { ...d.params, symmetric: d.params.symmetric !== true, flip: false },
              });
            },
          }
        : null,
      null,
    ],
    list: [],
  };
}

export function assemblyMenu(
  tx: CadTexts,
  hasInstance: boolean,
  duplicate: () => void,
  remove: () => void,
  mate: () => void,
  a: Pick<MenuActions, 'fit' | 'home'>,
): MenuContent {
  return {
    radial: [
      { id: 'mate', label: tx.mate.label, icon: Combine, run: mate },
      null,
      hasInstance ? { id: 'dup', label: tx.assembly.duplicate, icon: Copy, run: duplicate } : null,
      null,
      { id: 'fit', label: tx.menu.fit, icon: Focus, shortcut: 'F', run: a.fit },
      null,
      hasInstance
        ? { id: 'remove', label: tx.assembly.remove, icon: Trash, danger: true, run: remove }
        : null,
      null,
    ],
    list: [{ id: 'home', label: tx.menu.home, icon: Home, run: a.home }],
  };
}
