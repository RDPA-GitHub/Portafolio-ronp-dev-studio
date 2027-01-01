import {
  BookOpen,
  PencilRuler,
  ArrowLeftRight,
  ArrowUpFromLine,
  Box,
  Boxes,
  Camera,
  Combine,
  Cog,
  Cone,
  Cylinder,
  Download,
  Drill,
  FileDown,
  FileText,
  FolderOpen,
  Globe,
  Grid2x2,
  Image,
  LoaderPinwheel,
  Maximize2,
  Minimize2,
  MoveVertical,
  Octagon,
  PackageOpen,
  Pause,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Rotate3d,
  ShieldAlert,
  Sparkles,
  SquareRoundCorner,
  Torus,
  TriangleRight,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { format } from '../../../../../i18n/config';
import { FEATURE_SPECS, type FeatureGroup, type FeatureKind, type Part } from '../lib/model';
import type { CadTexts } from '../texts';
import styles from '../Cad3dApp.module.css';

export type Mode = 'part' | 'assembly' | 'drawing' | 'render';
const MODES: readonly Mode[] = ['part', 'assembly', 'drawing', 'render'];
export type ExportFormat = 'stl' | '3mf' | 'obj' | 'png' | 'json';

export const FEATURE_ICONS: Readonly<Record<FeatureKind, LucideIcon>> = {
  sketch: PencilRuler,
  box: Box,
  cylinder: Cylinder,
  cone: Cone,
  sphere: Globe,
  torus: Torus,
  extrude: ArrowUpFromLine,
  revolve: Rotate3d,
  hole: Drill,
  gear: Cog,
  linearPattern: Grid2x2,
  circularPattern: LoaderPinwheel,
  mirror: ArrowLeftRight,
  rib: TriangleRight,
  fillet: SquareRoundCorner,
  chamfer: Octagon,
  shell: PackageOpen,
  moveFace: MoveVertical,
};

const MODE_ICONS: Readonly<Record<Mode, LucideIcon>> = {
  part: Box,
  assembly: Boxes,
  drawing: FileText,
  render: Sparkles,
};
const GROUPS: readonly FeatureGroup[] = ['sketch', 'modify', 'solid', 'mechanical', 'pattern'];

interface Props {
  readonly tx: CadTexts;
  readonly mode: Mode;
  readonly onMode: (mode: Mode) => void;
  readonly onAdd: (kind: FeatureKind) => void;
  readonly parts: readonly Part[];
  readonly onInsert: (partId: string) => void;
  readonly playing: boolean;
  readonly onPlay: () => void;
  readonly onRestart: () => void;
  readonly onInterference: () => void;
  readonly onMate: () => void;
  readonly mating: boolean;
  readonly onDrawingExport: (format: 'pdf' | 'png') => void;
  readonly onCapture: () => void;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onExport: (format: ExportFormat) => void;
  readonly onImport: (file: File) => void;
  readonly exportScope: string;
  readonly busy: boolean;
  readonly fullscreen: boolean;
  readonly onFullscreen: () => void;
  readonly disabled: boolean;
  readonly onManual: () => void;
}

export function Ribbon(p: Props) {
  const { tx } = p;
  const [menu, setMenu] = useState<'insert' | 'export' | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('[data-ribbon-menu]')) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  return (
    <div className={styles.ribbon}>
      <div className={styles.modeTabs} role="tablist" aria-label={tx.modes.label}>
        {MODES.map((m) => {
          const Icon = MODE_ICONS[m];
          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={p.mode === m}
              onClick={() => {
                p.onMode(m);
              }}
            >
              <Icon aria-hidden="true" />
              <span>{tx.modes[m]}</span>
            </button>
          );
        })}
      </div>

      <div className={styles.commands} role="toolbar" aria-label={tx.modes[p.mode]}>
        {p.mode === 'part' &&
          GROUPS.map((g) => (
            <Group key={g} title={tx.groups[g]}>
              {(Object.keys(FEATURE_SPECS) as FeatureKind[])
                .filter((k) => FEATURE_SPECS[k].group === g)
                .map((k) => (
                  <Command
                    key={k}
                    icon={FEATURE_ICONS[k]}
                    label={tx.kinds[k]}
                    hint={tx.kindHints[k]}
                    onClick={() => {
                      p.onAdd(k);
                    }}
                    disabled={p.disabled}
                  />
                ))}
            </Group>
          ))}

        {p.mode === 'assembly' && (
          <>
            <Group title={tx.groups.components}>
              <div className={styles.menuAnchor} data-ribbon-menu>
                <Command
                  icon={Plus}
                  label={tx.assembly.insert}
                  onClick={() => {
                    setMenu(menu === 'insert' ? null : 'insert');
                  }}
                  expanded={menu === 'insert'}
                />
                {menu === 'insert' && (
                  <ul className={styles.menu} role="menu" aria-label={tx.assembly.insert}>
                    {p.parts.map((part) => (
                      <li key={part.id} role="none">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            p.onInsert(part.id);
                            setMenu(null);
                          }}
                        >
                          <span
                            className={styles.swatch}
                            style={{ background: part.color }}
                            aria-hidden="true"
                          />
                          <span>{format(tx.assembly.insertPart, { name: part.name })}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Group>
            <Group title={tx.mate.group}>
              <Command
                icon={Combine}
                label={tx.mate.label}
                hint={tx.mate.hint}
                onClick={p.onMate}
                pressed={p.mating}
              />
            </Group>
            <Group title={tx.groups.motion}>
              <Command
                icon={p.playing ? Pause : Play}
                label={p.playing ? tx.assembly.pause : tx.assembly.play}
                onClick={p.onPlay}
                pressed={p.playing}
              />
              <Command icon={RefreshCw} label={tx.assembly.restart} onClick={p.onRestart} />
            </Group>
            <Group title={tx.groups.analysis}>
              <Command icon={ShieldAlert} label={tx.assembly.check} onClick={p.onInterference} />
            </Group>
          </>
        )}

        {p.mode === 'drawing' && (
          <Group title={tx.drawing.title}>
            <Command
              icon={FileDown}
              label={tx.drawing.pdf}
              onClick={() => {
                p.onDrawingExport('pdf');
              }}
              disabled={p.busy}
            />
            <Command
              icon={Image}
              label={tx.drawing.png}
              onClick={() => {
                p.onDrawingExport('png');
              }}
              disabled={p.busy}
            />
          </Group>
        )}

        {p.mode === 'render' && (
          <Group title={tx.render.title}>
            <Command icon={Camera} label={tx.render.capture} onClick={p.onCapture} disabled={p.busy} />
          </Group>
        )}
      </div>

      <div className={styles.ribbonEnd}>
        <button
          type="button"
          className={styles.manualButton}
          onClick={p.onManual}
          aria-label={tx.manual.hint}
          title={tx.manual.hint}
          data-cad-manual-open
        >
          <BookOpen aria-hidden="true" />
          <span>{tx.manual.open}</span>
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={p.onUndo}
          disabled={!p.canUndo}
          aria-label={tx.undo}
          title={tx.undo}
        >
          <Undo2 aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          onClick={p.onRedo}
          disabled={!p.canRedo}
          aria-label={tx.redo}
          title={tx.redo}
        >
          <Redo2 aria-hidden="true" />
        </button>
        <div className={styles.menuAnchor} data-ribbon-menu>
          <button
            type="button"
            className={styles.exportButton}
            aria-haspopup="true"
            aria-expanded={menu === 'export'}
            onClick={() => {
              setMenu(menu === 'export' ? null : 'export');
            }}
            disabled={p.busy}
          >
            <Download aria-hidden="true" />
            <span>{tx.exporting.label}</span>
          </button>
          {menu === 'export' && (
            <ul className={styles.menu} data-align="end" role="menu" aria-label={tx.exporting.label}>
              <li role="presentation" className={styles.menuCaption}>
                {format(tx.exporting.scope, { target: p.exportScope })}
              </li>
              {(
                [
                  ['3mf', tx.exporting.threeMf],
                  ['stl', tx.exporting.stl],
                  ['obj', tx.exporting.obj],
                  ['png', tx.exporting.png],
                  ['json', tx.exporting.json],
                ] as [ExportFormat, string][]
              ).map(([f, label]) => (
                <li key={f} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenu(null);
                      p.onExport(f);
                    }}
                  >
                    <span>{label}</span>
                  </button>
                </li>
              ))}
              <li role="separator" className={styles.menuSep} />
              <li role="none">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenu(null);
                    fileInput.current?.click();
                  }}
                >
                  <FolderOpen aria-hidden="true" />
                  <span>{tx.exporting.open}</span>
                </button>
              </li>
            </ul>
          )}
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) p.onImport(file);
            }}
          />
        </div>
        <button
          type="button"
          className={styles.iconButton}
          onClick={p.onFullscreen}
          aria-label={p.fullscreen ? tx.view.exitFullscreen : tx.view.fullscreen}
          title={p.fullscreen ? tx.view.exitFullscreen : tx.view.fullscreen}
        >
          {p.fullscreen ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function Group({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <div className={styles.commandGroup} role="group" aria-label={title}>
      <div className={styles.commandRow}>{children}</div>
      <span className={styles.groupTitle} aria-hidden="true">
        {title}
      </span>
    </div>
  );
}

function Command({
  icon: Icon,
  label,
  hint,
  onClick,
  disabled,
  pressed,
  expanded,
}: {
  readonly icon: LucideIcon;
  readonly label: string;
  readonly hint?: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
  readonly pressed?: boolean;
  readonly expanded?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.command}
      onClick={onClick}
      disabled={disabled}
      title={hint ? `${label} — ${hint}` : label}
      {...(pressed !== undefined ? { 'aria-pressed': pressed } : {})}
      {...(expanded !== undefined ? { 'aria-expanded': expanded, 'aria-haspopup': 'true' as const } : {})}
    >
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
