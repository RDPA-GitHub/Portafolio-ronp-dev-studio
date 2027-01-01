import {
  AlertTriangle,
  Axis3d,
  Copy,
  Eye,
  EyeOff,
  Minus,
  Plus,
  Square,
  SquaresIntersect,
  Trash,
} from 'lucide-react';
import { useId, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react';
import type { FeatureIssue } from '../lib/kernel';
import { ORIGIN_PLANES, type OriginPlane } from '../lib/planes';
import { FEATURE_SPECS, type Feature, type Instance, type Part } from '../lib/model';
import { hasDraft } from '../lib/workflow';
import type { CadTexts } from '../texts';
import { FEATURE_ICONS } from './Ribbon';
import styles from '../Cad3dApp.module.css';

/** Flechas ↑/↓ recorren las filas del árbol; Inicio/Fin van al extremo. */
function rovingKeys(e: KeyboardEvent<HTMLElement>) {
  if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
  const rows = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[data-row]')];
  const i = rows.indexOf(document.activeElement as HTMLButtonElement);
  const next =
    e.key === 'Home'
      ? 0
      : e.key === 'End'
        ? rows.length - 1
        : Math.min(rows.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)));
  rows[next]?.focus();
  e.preventDefault();
}

const OP_ICON = { add: Plus, cut: Minus, intersect: SquaresIntersect } as const;

interface FeatureTreeProps {
  readonly tx: CadTexts;
  readonly parts: readonly Part[];
  readonly part: Part;
  readonly selected: string | null;
  readonly issues: Readonly<Record<string, FeatureIssue>>;
  readonly onPart: (id: string) => void;
  readonly onAddPart: () => void;
  readonly onDuplicatePart: () => void;
  readonly onRemovePart: () => void;
  readonly onRenamePart: (name: string) => void;
  readonly onSelect: (id: string | null) => void;
  readonly onToggleSuppress: (id: string) => void;
  readonly onEditSketch: (id: string) => void;
  /** Doble clic en una extrusión o revolución: abre su panel (como «Editar extrusión»). */
  readonly onEditFeature: (id: string) => void;
  /** Clic derecho (o tecla de menú) en una fila: menú circular de la operación. */
  readonly onContext: (id: string, x: number, y: number) => void;
  readonly planesVisible: boolean;
  readonly selectedPlane: OriginPlane | null;
  readonly onTogglePlanes: () => void;
  readonly onPlane: (plane: OriginPlane) => void;
  /** Doble clic en un plano: croquis nuevo sobre él. */
  readonly onPlaneSketch: (plane: OriginPlane) => void;
  readonly onPlaneContext: (plane: OriginPlane, x: number, y: number) => void;
}

/** Coordenadas del menú: las del puntero, o la fila si se abrió con el teclado. */
function menuPoint(e: ReactMouseEvent<HTMLElement>): [number, number] {
  if (e.clientX || e.clientY) return [e.clientX, e.clientY];
  const r = e.currentTarget.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height / 2];
}

export function FeatureTree(p: FeatureTreeProps) {
  const { tx, part } = p;
  const selectId = useId();
  const nameId = useId();
  return (
    <nav className={styles.tree} aria-label={tx.tree.label}>
      <div className={styles.treeHead}>
        <label htmlFor={selectId} className={styles.fieldLabel}>
          {tx.tree.partLabel}
        </label>
        <div className={styles.partRow}>
          <span className={styles.swatch} style={{ background: part.color }} aria-hidden="true" />
          <select
            id={selectId}
            className={styles.select}
            value={part.id}
            onChange={(e) => {
              p.onPart(e.target.value);
            }}
          >
            {p.parts.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </div>
        <label htmlFor={nameId} className={styles.srOnly}>
          {tx.tree.renamePart}
        </label>
        <input
          id={nameId}
          className={styles.nameInput}
          value={part.name}
          maxLength={60}
          onChange={(e) => {
            p.onRenamePart(e.target.value);
          }}
          placeholder={tx.tree.renamePart}
        />
        <div className={styles.treeTools}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={p.onAddPart}
            aria-label={tx.tree.newPart}
            title={tx.tree.newPart}
          >
            <Plus aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            onClick={p.onDuplicatePart}
            aria-label={tx.tree.duplicatePart}
            title={tx.tree.duplicatePart}
          >
            <Copy aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            onClick={p.onRemovePart}
            disabled={p.parts.length <= 1}
            aria-label={tx.tree.removePart}
            title={p.parts.length <= 1 ? tx.tree.lastPart : tx.tree.removePart}
          >
            <Trash aria-hidden="true" />
          </button>
        </div>
      </div>

      <ul className={styles.treeList} onKeyDown={rovingKeys}>
        <li className={styles.treeItem}>
          <button
            type="button"
            data-row
            className={styles.treeRow}
            data-static
            aria-pressed={p.selected === null && p.selectedPlane === null}
            onClick={() => {
              p.onSelect(null);
            }}
          >
            <Axis3d aria-hidden="true" />
            <span className={styles.treeName}>{tx.tree.origin}</span>
          </button>
          <button
            type="button"
            className={styles.rowAction}
            aria-pressed={p.planesVisible}
            aria-label={tx.planes.show}
            title={tx.planes.show}
            onClick={p.onTogglePlanes}
          >
            {p.planesVisible ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
          </button>
          {ORIGIN_PLANES.map((plane) => (
            <button
              key={plane}
              type="button"
              data-row
              data-child
              data-origin-plane={plane}
              className={styles.treeRow}
              aria-pressed={p.selectedPlane === plane}
              title={tx.planes.rowHint}
              onClick={() => {
                p.onPlane(plane);
              }}
              onDoubleClick={() => {
                p.onPlaneSketch(plane);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                const [x, y] = menuPoint(e);
                p.onPlaneContext(plane, x, y);
              }}
            >
              <Square aria-hidden="true" />
              <span className={styles.treeName}>{tx.planes[plane]}</span>
            </button>
          ))}
        </li>
        {part.features.map((f, index) => (
          <FeatureRow
            {...p}
            key={f.id}
            tx={tx}
            feature={f}
            index={index}
            issue={p.issues[f.id]}
            selected={p.selected === f.id}
          />
        ))}
      </ul>
      {!part.features.length && <p className={styles.treeEmpty}>{tx.tree.empty}</p>}
    </nav>
  );
}

function FeatureRow({
  tx,
  feature: f,
  issue,
  selected,
  onSelect,
  onToggleSuppress,
  onEditSketch,
  onEditFeature,
  onContext,
}: {
  readonly tx: CadTexts;
  readonly feature: Feature;
  readonly index: number;
  readonly issue: FeatureIssue | undefined;
  readonly selected: boolean;
  readonly onSelect: (id: string | null) => void;
  readonly onToggleSuppress: (id: string) => void;
  readonly onEditSketch: (id: string) => void;
  readonly onEditFeature: (id: string) => void;
  readonly onContext: (id: string, x: number, y: number) => void;
}) {
  const Icon = FEATURE_ICONS[f.kind];
  const spec = FEATURE_SPECS[f.kind];
  const pattern = spec.group === 'pattern';
  const Op = OP_ICON[f.op];
  const SketchIcon = FEATURE_ICONS.sketch;
  const operation = hasDraft(f.kind);
  return (
    <li
      className={styles.treeItem}
      data-suppressed={f.suppressed || undefined}
      data-issue={issue}
      data-kind={f.kind}
    >
      <button
        type="button"
        data-row
        className={styles.treeRow}
        aria-pressed={selected}
        onClick={() => {
          onSelect(f.id);
        }}
        onDoubleClick={() => {
          // Como en Inventor: doble clic en la operación la edita; en un croquis, abre el croquis.
          if (operation) onEditFeature(f.id);
          else if (spec.profile) onEditSketch(f.id);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          const [x, y] = menuPoint(e);
          onContext(f.id, x, y);
        }}
        title={issue ? tx.issues[issue] : undefined}
      >
        <Icon aria-hidden="true" />
        <span className={styles.treeName}>
          {f.name}
          {f.suppressed && <span className={styles.srOnly}> ({tx.tree.suppressed})</span>}
        </span>
        {!pattern && spec.group !== 'modify' && !spec.construction && (
          <span className={styles.opBadge} data-op={f.op} title={tx.ops[f.op]}>
            <Op aria-label={tx.ops[f.op]} />
          </span>
        )}
        {issue && <AlertTriangle className={styles.issueIcon} aria-label={tx.issues[issue]} />}
      </button>
      <button
        type="button"
        className={styles.rowAction}
        onClick={() => {
          onToggleSuppress(f.id);
        }}
        aria-label={`${f.suppressed ? tx.feature.unsuppress : tx.feature.suppress}: ${f.name}`}
        title={f.suppressed ? tx.feature.unsuppress : tx.feature.suppress}
      >
        {f.suppressed ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </button>
      {f.sketch && (
        <button
          type="button"
          data-row
          className={styles.treeRow}
          data-child
          onClick={() => {
            onSelect(f.id);
          }}
          onDoubleClick={() => {
            onEditSketch(f.id);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            const [x, y] = menuPoint(e);
            onContext(f.id, x, y);
          }}
          title={tx.menu.editSketch}
        >
          <SketchIcon aria-hidden="true" />
          <span className={styles.treeName}>{f.sketch.name}</span>
        </button>
      )}
    </li>
  );
}

interface AssemblyTreeProps {
  readonly tx: CadTexts;
  readonly parts: readonly Part[];
  readonly instances: readonly Instance[];
  readonly selected: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly onToggleHidden: (id: string) => void;
}

export function AssemblyTree({
  tx,
  parts,
  instances,
  selected,
  onSelect,
  onToggleHidden,
}: AssemblyTreeProps) {
  const byId = new Map(parts.map((x) => [x.id, x]));
  return (
    <nav className={styles.tree} aria-label={tx.assembly.tree}>
      <div className={styles.treeHead}>
        <strong className={styles.treeTitle}>{tx.assembly.tree}</strong>
        <span className={styles.countBadge}>{instances.length}</span>
      </div>
      <ul className={styles.treeList} onKeyDown={rovingKeys}>
        {instances.map((inst) => {
          const part = byId.get(inst.partId);
          return (
            <li key={inst.id} className={styles.treeItem} data-suppressed={inst.hidden || undefined}>
              <button
                type="button"
                data-row
                className={styles.treeRow}
                aria-pressed={selected === inst.id}
                onClick={() => {
                  onSelect(inst.id);
                }}
              >
                <span className={styles.swatch} style={{ background: part?.color }} aria-hidden="true" />
                <span className={styles.treeName}>
                  {inst.name}
                  {inst.hidden && <span className={styles.srOnly}> ({tx.tree.hidden})</span>}
                </span>
                {inst.motion.type !== 'none' && (
                  <span className={styles.motionDot} title={tx.assembly[inst.motion.type]} />
                )}
              </button>
              <button
                type="button"
                className={styles.rowAction}
                onClick={() => {
                  onToggleHidden(inst.id);
                }}
                aria-label={`${inst.hidden ? tx.assembly.show : tx.assembly.hidden}: ${inst.name}`}
                title={inst.hidden ? tx.assembly.show : tx.assembly.hidden}
              >
                {inst.hidden ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {!instances.length && <p className={styles.treeEmpty}>{tx.assembly.empty}</p>}
    </nav>
  );
}
