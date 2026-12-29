import {
  ArrowLeftRight,
  Copy,
  Download,
  FilePlus2,
  Link2,
  MousePointerClick,
  Pause,
  Play,
  Route as RouteIcon,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useId, useRef, useState, type CSSProperties, type ChangeEvent, type ReactNode } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectSummary } from '../../../workspace/projectsApi';
import type { ListState } from '../../../workspace/useSavedProject';
import { diagramBounds, shapeOf, toSvgPath } from './lib/geometry';
import { readingOrder, type Route } from './lib/graph';
import {
  COLOR_HEX,
  EDGE_COLORS,
  MAX_LABEL,
  MAX_NODES,
  NODE_KINDS,
  edgeHex,
  kindHex,
  nodeMap,
  type Diagram,
  type EdgeColor,
  type FlowEdge,
  type FlowNode,
  type NodeKind,
} from './lib/model';
import { SHAPE_MIME, type Selection } from './FlowCanvas';
import { TEMPLATE_IDS, type FlowTexts, type TemplateId } from './texts';
import styles from './FlowDiagramApp.module.css';

const cssColor = (hex: string) => ({ '--c': hex }) as CSSProperties;
const nodeName = (node: FlowNode | undefined, tx: FlowTexts) =>
  node ? node.label || tx.kinds[node.kind] : '—';

/* ── Formas ──────────────────────────────────────────────────────────────────────────────── */

export function ShapeIcon({ kind }: { readonly kind: NodeKind }) {
  const shape = shapeOf(kind);
  return (
    <svg viewBox="-100 -60 200 120" className={styles.shapeIcon} aria-hidden="true" focusable="false">
      <path d={toSvgPath(shape.outline)} />
      {shape.detail && <path d={toSvgPath(shape.detail)} fill="none" />}
    </svg>
  );
}

export function Palette({
  tx,
  disabled,
  onAdd,
}: {
  readonly tx: FlowTexts;
  readonly disabled: boolean;
  readonly onAdd: (kind: NodeKind) => void;
}) {
  return (
    <div className={styles.palette}>
      <p className={styles.panelHint}>{tx.shapesHint}</p>
      <ul className={styles.shapeList}>
        {NODE_KINDS.map((kind) => (
          <li key={kind}>
            <button
              type="button"
              className={styles.shapeButton}
              style={cssColor(kindHex(kind))}
              draggable={!disabled}
              disabled={disabled}
              aria-label={format(tx.addShape, { kind: tx.kinds[kind] })}
              title={tx.kindHelp[kind]}
              onDragStart={(event) => {
                event.dataTransfer.setData(SHAPE_MIME, kind);
                event.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => {
                onAdd(kind);
              }}
            >
              <ShapeIcon kind={kind} />
              <span className={styles.shapeName}>{tx.kinds[kind]}</span>
              <span className={styles.shapeHelp}>{tx.kindHelp[kind]}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Miniatura ───────────────────────────────────────────────────────────────────────────── */

export function Thumbnail({ diagram }: { readonly diagram: Diagram }) {
  const bounds = diagramBounds(diagram);
  if (!bounds)
    return <svg className={styles.thumb} viewBox="0 0 160 100" aria-hidden="true" focusable="false" />;
  const pad = 24;
  const nodes = nodeMap(diagram);
  return (
    <svg
      className={styles.thumb}
      viewBox={`${bounds.x - pad} ${bounds.y - pad} ${bounds.w + pad * 2} ${bounds.h + pad * 2}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      {diagram.edges.map((edge) => {
        const a = nodes.get(edge.from);
        const b = nodes.get(edge.to);
        return a && b ? (
          <line
            key={edge.id}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={edgeHex(edge, nodes)}
            strokeWidth={6}
          />
        ) : null;
      })}
      {diagram.nodes.map((node) => (
        <path
          key={node.id}
          d={toSvgPath(shapeOf(node.kind).outline, node.x, node.y)}
          className={styles.thumbNode}
          style={cssColor(kindHex(node.kind))}
        />
      ))}
    </svg>
  );
}

/* ── Historial ───────────────────────────────────────────────────────────────────────────── */

export function HistoryPanel({
  tx,
  items,
  listState,
  currentId,
  when,
  onOpen,
  onDuplicate,
  onDownload,
  onDelete,
  onRetry,
  onNew,
  onImport,
}: {
  readonly tx: FlowTexts;
  readonly items: readonly ProjectSummary[];
  readonly listState: ListState;
  readonly currentId: string | null;
  readonly when: (iso: string) => string;
  readonly onOpen: (id: string) => void;
  readonly onDuplicate: (id: string) => void;
  readonly onDownload: (id: string) => void;
  readonly onDelete: (id: string) => void;
  readonly onRetry: () => void;
  readonly onNew: (template: TemplateId | null) => void;
  readonly onImport: (file: File) => void;
}) {
  const { locale } = useI18n();
  const [query, setQuery] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const size = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const normalized = query.trim().toLocaleLowerCase(locale);
  const visible = normalized
    ? items.filter((d) => d.name.toLocaleLowerCase(locale).includes(normalized))
    : items;

  return (
    <div className={styles.history}>
      <div className={styles.historyHead}>
        <h2 className={styles.panelTitle}>{tx.historyTitle}</h2>
        <p className={styles.panelHint}>{tx.historyHint}</p>
      </div>
      <div className={styles.newRow}>
        <Button
          size="sm"
          variant="outline"
          iconStart={<FilePlus2 aria-hidden="true" />}
          onClick={() => {
            onNew(null);
          }}
        >
          {tx.newBlank}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          iconStart={<Upload aria-hidden="true" />}
          onClick={() => fileInput.current?.click()}
        >
          {tx.importFile}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (file) onImport(file);
            event.target.value = '';
          }}
        />
      </div>
      <div className={styles.templateRow} role="group" aria-label={tx.templates}>
        <span className={styles.templateLabel}>{tx.templates}:</span>
        {TEMPLATE_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={styles.chip}
            onClick={() => {
              onNew(id);
            }}
          >
            {tx.templateNames[id]}
          </button>
        ))}
      </div>
      {items.length > 3 && (
        <div className={styles.search}>
          <Search aria-hidden="true" />
          <label htmlFor={searchId} className={styles.srOnly}>
            {tx.historySearch}
          </label>
          <input
            id={searchId}
            type="search"
            placeholder={tx.historySearch}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </div>
      )}
      {listState === 'loading' && items.length === 0 ? (
        <p className={styles.panelHint}>{tx.historyLoading}</p>
      ) : listState === 'error' ? (
        <p className={styles.panelHint}>
          {tx.historyError}{' '}
          <button type="button" className={styles.chip} onClick={onRetry}>
            {tx.historyRetry}
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className={styles.panelHint}>{tx.historyEmpty}</p>
      ) : visible.length === 0 ? (
        <p className={styles.panelHint}>{tx.historyNoMatch}</p>
      ) : (
        <ul className={styles.historyList} aria-label={tx.historyTitle}>
          {visible.map((d) => {
            const current = d.id === currentId;
            const name = d.name || tx.untitled;
            return (
              <li key={d.id} className={styles.historyItem} data-current={current || undefined}>
                <button
                  type="button"
                  className={styles.historyOpen}
                  aria-label={format(tx.openNamed, { name })}
                  aria-current={current ? 'true' : undefined}
                  onClick={() => {
                    onOpen(d.id);
                  }}
                >
                  <span className={styles.historyText}>
                    <span className={styles.historyName}>{name}</span>
                    <span className={styles.historyMeta}>
                      {format(tx.historyMeta, { size: size.format(Math.max(0.1, d.size / 1024)) })}
                    </span>
                    <span className={styles.historyMeta}>
                      {format(tx.edited, { when: when(d.updatedAt) })}
                    </span>
                  </span>
                  {current && <span className={styles.badge}>{tx.historyCurrent}</span>}
                </button>
                <div className={styles.historyActions}>
                  <IconButton
                    label={format(tx.duplicateNamed, { name })}
                    onClick={() => {
                      onDuplicate(d.id);
                    }}
                  >
                    <Copy aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={format(tx.downloadNamed, { name })}
                    onClick={() => {
                      onDownload(d.id);
                    }}
                  >
                    <Download aria-hidden="true" />
                  </IconButton>
                  <IconButton
                    label={format(tx.deleteNamed, { name })}
                    danger
                    onClick={() => {
                      onDelete(d.id);
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function IconButton({
  label,
  danger,
  onClick,
  children,
}: {
  readonly label: string;
  readonly danger?: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={styles.iconButton}
      data-danger={danger ? '' : undefined}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

/* ── Propiedades (modo Editar) ───────────────────────────────────────────────────────────── */

interface InspectorProps {
  readonly tx: FlowTexts;
  readonly diagram: Diagram;
  readonly selection: Selection;
  readonly onSelect: (selection: Selection) => void;
  readonly onUpdateNode: (
    id: string,
    patch: Partial<Pick<FlowNode, 'kind' | 'label'>>,
    phase: EditPhase,
  ) => void;
  readonly onUpdateEdge: (
    id: string,
    patch: Partial<Pick<FlowEdge, 'label' | 'color'>>,
    phase: EditPhase,
  ) => void;
  readonly onReverse: (id: string) => void;
  readonly onConnect: (from: string, to: string) => void;
  readonly onDuplicate: (id: string) => void;
  readonly onDelete: (selection: NonNullable<Selection>) => void;
}

/**
 * Fases de una edición de texto: «start» guarda el estado para deshacer, «live» actualiza sin
 * llenar el historial de deshacer en cada tecla, «end» cierra la edición.
 */
export type EditPhase = 'once' | 'start' | 'live' | 'end';

export function Inspector(props: InspectorProps) {
  const { tx, diagram, selection } = props;
  const nodes = nodeMap(diagram);
  if (selection?.type === 'node') {
    const node = nodes.get(selection.id);
    if (node) return <NodeInspector key={node.id} {...props} node={node} />;
  }
  if (selection?.type === 'edge') {
    const edge = diagram.edges.find((e) => e.id === selection.id);
    if (edge) return <EdgeInspector key={edge.id} {...props} edge={edge} />;
  }
  return (
    <div className={styles.inspector}>
      <h2 className={styles.panelTitle}>{tx.inspector}</h2>
      <p className={styles.panelHint}>{tx.inspectorEmpty}</p>
      <p className={styles.stats}>
        {format(tx.stats, { nodes: diagram.nodes.length, edges: diagram.edges.length })}
      </p>
    </div>
  );
}

function NodeInspector({
  tx,
  diagram,
  node,
  onSelect,
  onUpdateNode,
  onConnect,
  onDuplicate,
  onDelete,
}: InspectorProps & { readonly node: FlowNode }) {
  const ids = { label: useId(), connect: useId() };
  const [target, setTarget] = useState('');
  const nodes = nodeMap(diagram);
  const outgoing = diagram.edges.filter((e) => e.from === node.id);
  const incoming = diagram.edges.filter((e) => e.to === node.id);
  const candidates = diagram.nodes.filter((n) => n.id !== node.id && !outgoing.some((e) => e.to === n.id));
  return (
    <div className={styles.inspector}>
      <h2 className={styles.panelTitle} style={cssColor(kindHex(node.kind))}>
        <span className={styles.swatch} aria-hidden="true" />
        {tx.kinds[node.kind]}
      </h2>
      <div className={styles.field}>
        <label htmlFor={ids.label}>{tx.labelField}</label>
        <textarea
          id={ids.label}
          rows={2}
          value={node.label}
          maxLength={MAX_LABEL}
          onFocus={() => {
            onUpdateNode(node.id, {}, 'start');
          }}
          onChange={(event) => {
            onUpdateNode(node.id, { label: event.target.value.replace(/\n/g, ' ') }, 'live');
          }}
          onBlur={() => {
            onUpdateNode(node.id, {}, 'end');
          }}
        />
      </div>
      <fieldset className={styles.field}>
        <legend>{tx.kindField}</legend>
        <div className={styles.kindGrid}>
          {NODE_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className={styles.kindOption}
              style={cssColor(kindHex(kind))}
              aria-pressed={node.kind === kind}
              title={tx.kindHelp[kind]}
              onClick={() => {
                onUpdateNode(node.id, { kind }, 'once');
              }}
            >
              <ShapeIcon kind={kind} />
              <span>{tx.kinds[kind]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className={styles.field}>
        <span className={styles.fieldLabel}>{tx.connections}</span>
        {outgoing.length + incoming.length === 0 ? (
          <p className={styles.panelHint}>{tx.noConnections}</p>
        ) : (
          <ul className={styles.connList}>
            {outgoing.map((edge) => (
              <li key={edge.id}>
                <button
                  type="button"
                  className={styles.connButton}
                  style={cssColor(edgeHex(edge, nodes))}
                  aria-label={format(tx.selectEdge, {
                    from: nodeName(node, tx),
                    to: nodeName(nodes.get(edge.to), tx),
                  })}
                  onClick={() => {
                    onSelect({ type: 'edge', id: edge.id });
                  }}
                >
                  <span className={styles.swatch} aria-hidden="true" />
                  <span className={styles.connDir}>{tx.goesTo}</span>
                  <span className={styles.connName}>{nodeName(nodes.get(edge.to), tx)}</span>
                  {edge.label && <span className={styles.connTag}>{edge.label}</span>}
                </button>
              </li>
            ))}
            {incoming.map((edge) => (
              <li key={edge.id}>
                <button
                  type="button"
                  className={styles.connButton}
                  style={cssColor(edgeHex(edge, nodes))}
                  aria-label={format(tx.selectEdge, {
                    from: nodeName(nodes.get(edge.from), tx),
                    to: nodeName(node, tx),
                  })}
                  onClick={() => {
                    onSelect({ type: 'edge', id: edge.id });
                  }}
                >
                  <span className={styles.swatch} aria-hidden="true" />
                  <span className={styles.connDir}>{tx.comesFrom}</span>
                  <span className={styles.connName}>{nodeName(nodes.get(edge.from), tx)}</span>
                  {edge.label && <span className={styles.connTag}>{edge.label}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {candidates.length > 0 && (
        <div className={styles.field}>
          <label htmlFor={ids.connect}>{tx.connectTo}</label>
          <div className={styles.connectRow}>
            <select
              id={ids.connect}
              value={target}
              onChange={(event) => {
                setTarget(event.target.value);
              }}
            >
              <option value="">{tx.choose}</option>
              {candidates.map((n) => (
                <option key={n.id} value={n.id}>
                  {nodeName(n, tx)}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="outline"
              iconStart={<Link2 aria-hidden="true" />}
              disabled={!target}
              onClick={() => {
                onConnect(node.id, target);
                setTarget('');
              }}
            >
              {tx.connect}
            </Button>
          </div>
        </div>
      )}
      <div className={styles.inspectorActions}>
        <Button
          size="sm"
          variant="ghost"
          iconStart={<Copy aria-hidden="true" />}
          disabled={diagram.nodes.length >= MAX_NODES}
          onClick={() => {
            onDuplicate(node.id);
          }}
        >
          {tx.duplicate}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className={styles.danger}
          iconStart={<Trash2 aria-hidden="true" />}
          onClick={() => {
            onDelete({ type: 'node', id: node.id });
          }}
        >
          {tx.delete}
        </Button>
      </div>
    </div>
  );
}

function EdgeInspector({
  tx,
  diagram,
  edge,
  onUpdateEdge,
  onReverse,
  onDelete,
  onSelect,
}: InspectorProps & { readonly edge: FlowEdge }) {
  const labelId = useId();
  const nodes = nodeMap(diagram);
  const from = nodes.get(edge.from);
  const to = nodes.get(edge.to);
  const reversible = !diagram.edges.some((e) => e.from === edge.to && e.to === edge.from);
  return (
    <div className={styles.inspector}>
      <h2 className={styles.panelTitle} style={cssColor(edgeHex(edge, nodes))}>
        <span className={styles.swatch} aria-hidden="true" />
        {tx.edgeTitle}
      </h2>
      <p className={styles.edgeRoute}>
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => {
            onSelect({ type: 'node', id: edge.from });
          }}
        >
          {nodeName(from, tx)}
        </button>
        <span aria-hidden="true"> → </span>
        <span className={styles.srOnly}> {tx.goesTo} </span>
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => {
            onSelect({ type: 'node', id: edge.to });
          }}
        >
          {nodeName(to, tx)}
        </button>
      </p>
      <div className={styles.field}>
        <label htmlFor={labelId}>{tx.edgeLabelField}</label>
        <input
          id={labelId}
          type="text"
          value={edge.label}
          maxLength={MAX_LABEL}
          onFocus={() => {
            onUpdateEdge(edge.id, {}, 'start');
          }}
          onChange={(event) => {
            onUpdateEdge(edge.id, { label: event.target.value }, 'live');
          }}
          onBlur={() => {
            onUpdateEdge(edge.id, {}, 'end');
          }}
        />
        <div className={styles.quickRow}>
          {tx.quickLabels.map((label) => (
            <button
              key={label}
              type="button"
              className={styles.chip}
              aria-pressed={edge.label === label}
              onClick={() => {
                onUpdateEdge(edge.id, { label: edge.label === label ? '' : label }, 'once');
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <fieldset className={styles.field}>
        <legend>{tx.colorField}</legend>
        <div className={styles.colorGrid}>
          {EDGE_COLORS.map((color: EdgeColor) => (
            <button
              key={color}
              type="button"
              className={styles.colorOption}
              data-auto={color === 'auto' || undefined}
              style={cssColor(
                color === 'auto' ? (from ? kindHex(from.kind) : COLOR_HEX.slate) : COLOR_HEX[color],
              )}
              aria-pressed={edge.color === color}
              aria-label={tx.colors[color]}
              title={tx.colors[color]}
              onClick={() => {
                onUpdateEdge(edge.id, { color }, 'once');
              }}
            />
          ))}
        </div>
      </fieldset>
      <div className={styles.inspectorActions}>
        <Button
          size="sm"
          variant="ghost"
          iconStart={<ArrowLeftRight aria-hidden="true" />}
          disabled={!reversible}
          onClick={() => {
            onReverse(edge.id);
          }}
        >
          {tx.reverse}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className={styles.danger}
          iconStart={<Trash2 aria-hidden="true" />}
          onClick={() => {
            onDelete({ type: 'edge', id: edge.id });
          }}
        >
          {tx.delete}
        </Button>
      </div>
    </div>
  );
}

/* ── Explorar ────────────────────────────────────────────────────────────────────────────── */

export type ReachMode = 'both' | 'up' | 'down';
export type RoutePick = 'from' | 'to' | null;

export function ExplorePanel({
  tx,
  diagram,
  focus,
  reachMode,
  reachCount,
  routeFrom,
  routeTo,
  routeResult,
  pick,
  playStep,
  playing,
  onFocus,
  onReachMode,
  onRoute,
  onPick,
  onPlay,
}: {
  readonly tx: FlowTexts;
  readonly diagram: Diagram;
  readonly focus: string | null;
  readonly reachMode: ReachMode;
  readonly reachCount: { readonly up: number; readonly down: number };
  readonly routeFrom: string;
  readonly routeTo: string;
  readonly routeResult: Route | null;
  readonly pick: RoutePick;
  readonly playStep: number | null;
  readonly playing: boolean;
  readonly onFocus: (id: string | null) => void;
  readonly onReachMode: (mode: ReachMode) => void;
  readonly onRoute: (from: string, to: string) => void;
  readonly onPick: (pick: RoutePick) => void;
  readonly onPlay: (play: boolean) => void;
}) {
  const ids = { from: useId(), to: useId() };
  const nodes = nodeMap(diagram);
  const focused = focus ? nodes.get(focus) : undefined;
  const sorted = [...diagram.nodes].sort((a, b) => a.y - b.y || a.x - b.x);
  return (
    <div className={styles.inspector}>
      <h2 className={styles.panelTitle}>{tx.explore}</h2>
      <section className={styles.exploreBlock} aria-label={tx.focusTitle}>
        {focused ? (
          <>
            <p className={styles.focusName} style={cssColor(kindHex(focused.kind))}>
              <span className={styles.swatch} aria-hidden="true" />
              <span>
                <span className={styles.fieldLabel}>{tx.kinds[focused.kind]}</span>
                <strong>{nodeName(focused, tx)}</strong>
              </span>
            </p>
            <div className={styles.segmented} role="group" aria-label={tx.reachLabel}>
              {(['both', 'up', 'down'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={reachMode === m}
                  onClick={() => {
                    onReachMode(m);
                  }}
                >
                  {tx.reach[m]}
                </button>
              ))}
            </div>
            <p className={styles.panelHint}>{format(tx.reachSummary, reachCount)}</p>
            <Button
              size="sm"
              variant="ghost"
              iconStart={<X aria-hidden="true" />}
              onClick={() => {
                onFocus(null);
              }}
            >
              {tx.clearFocus}
            </Button>
          </>
        ) : (
          <p className={styles.panelHint}>{tx.exploreEmpty}</p>
        )}
      </section>

      <section className={styles.exploreBlock} aria-labelledby={`${ids.from}-title`}>
        <h3 id={`${ids.from}-title`} className={styles.blockTitle}>
          <RouteIcon aria-hidden="true" />
          {tx.routeTitle}
        </h3>
        <div className={styles.routeFields}>
          <div className={styles.field}>
            <label htmlFor={ids.from}>{tx.routeFrom}</label>
            <select
              id={ids.from}
              value={routeFrom}
              onChange={(event) => {
                onRoute(event.target.value, routeTo);
              }}
            >
              <option value="">{tx.choose}</option>
              {sorted.map((n) => (
                <option key={n.id} value={n.id}>
                  {nodeName(n, tx)}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor={ids.to}>{tx.routeTo}</label>
            <select
              id={ids.to}
              value={routeTo}
              onChange={(event) => {
                onRoute(routeFrom, event.target.value);
              }}
            >
              <option value="">{tx.choose}</option>
              {sorted.map((n) => (
                <option key={n.id} value={n.id}>
                  {nodeName(n, tx)}
                </option>
              ))}
            </select>
          </div>
        </div>
        {pick ? (
          <div className={styles.pickRow}>
            <p className={styles.pickHint} role="status">
              {pick === 'from' ? tx.routePickFrom : tx.routePickTo}
            </p>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                onPick(null);
              }}
            >
              {tx.routeCancel}
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            iconStart={<MousePointerClick aria-hidden="true" />}
            disabled={diagram.nodes.length < 2}
            onClick={() => {
              onPick('from');
            }}
          >
            {tx.routePick}
          </Button>
        )}
        {routeFrom && routeTo && !routeResult && <p className={styles.routeNone}>{tx.routeNone}</p>}
        {routeResult && (
          <>
            <p className={styles.fieldLabel}>{format(tx.routeSteps, { count: routeResult.nodes.length })}</p>
            <ol className={styles.routeList}>
              {routeResult.nodes.map((id, i) => {
                const node = nodes.get(id);
                const edge = routeResult.edges[i - 1];
                const via = edge ? diagram.edges.find((e) => e.id === edge) : undefined;
                return (
                  <li
                    key={id}
                    data-active={playStep === i || undefined}
                    data-done={playStep !== null && i < playStep ? '' : undefined}
                    style={cssColor(node ? kindHex(node.kind) : COLOR_HEX.slate)}
                  >
                    <span className={styles.routeIndex}>{i + 1}</span>
                    <span>
                      {nodeName(node, tx)}
                      {via?.label && <span className={styles.connTag}>{via.label}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className={styles.inspectorActions}>
              <Button
                size="sm"
                variant="primary"
                iconStart={playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                onClick={() => {
                  onPlay(!playing);
                }}
              >
                {playing ? tx.routeStop : tx.routePlay}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                iconStart={<X aria-hidden="true" />}
                onClick={() => {
                  onRoute('', '');
                }}
              >
                {tx.routeClear}
              </Button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/* ── Descripción en texto (accesible) ────────────────────────────────────────────────────── */

export function TextOutline({ tx, diagram }: { readonly tx: FlowTexts; readonly diagram: Diagram }) {
  const nodes = nodeMap(diagram);
  const order = readingOrder(diagram);
  return (
    <details className={styles.outline}>
      <summary>{tx.textOutline}</summary>
      {order.length === 0 ? (
        <p>{tx.outlineEmpty}</p>
      ) : (
        <ol>
          {order.map((id) => {
            const node = nodes.get(id);
            if (!node) return null;
            const targets = diagram.edges
              .filter((e) => e.from === id)
              .map((e) => `${nodeName(nodes.get(e.to), tx)}${e.label ? ` (${e.label})` : ''}`);
            return (
              <li key={id}>
                <strong>{tx.kinds[node.kind]}:</strong> {node.label || '—'}.{' '}
                {targets.length ? format(tx.outlineGoes, { targets: targets.join(', ') }) : tx.outlineEnd}
              </li>
            );
          })}
        </ol>
      )}
    </details>
  );
}
