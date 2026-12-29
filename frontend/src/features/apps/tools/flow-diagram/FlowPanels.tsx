import {
  ArrowLeftRight,
  Copy,
  CornerDownRight,
  Database,
  Download,
  ExternalLink,
  FilePlus2,
  Layers,
  Link2,
  Monitor,
  Plus,
  Smartphone,
  Workflow,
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
import { DeviceFrame } from './NodeGraphic';
import { readingOrder, type Route } from './lib/graph';
import {
  COLOR_HEX,
  EDGE_COLORS,
  KEY_TYPES,
  KINDS_BY_TYPE,
  MAX_FIELDS,
  MAX_FIELD_TEXT,
  MAX_LABEL,
  MAX_NODES,
  NODE_SIZE,
  edgeHex,
  isLinkable,
  isUiKind,
  kindHex,
  nodeMap,
  nodeSize,
  pageType,
  type Device,
  type Diagram,
  type EdgeColor,
  type FlowEdge,
  type FlowNode,
  type KeyType,
  type NodeKind,
  type NodePatch,
  type PageType,
  type TableField,
} from './lib/model';
import { MAX_PAGES, linkTargets, pageById, pageTree, pagePath, type FlowProject } from './lib/project';
import { SHAPE_MIME, type Selection } from './FlowCanvas';
import { TEMPLATE_IDS, type FlowTexts, type TemplateId } from './texts';
import styles from './FlowDiagramApp.module.css';

const cssColor = (hex: string) => ({ '--c': hex }) as CSSProperties;
const nodeName = (node: FlowNode | undefined, tx: FlowTexts) =>
  node ? node.label || tx.kinds[node.kind] : '—';

/* ── Formas ──────────────────────────────────────────────────────────────────────────────── */

/** Tamaño del ícono: las formas anchas (pantallas, tablas) se reducen para caber en la paleta. */
function iconSize(kind: NodeKind) {
  if (kind === 'table') return { w: 180, h: 104 };
  const { w, h } = NODE_SIZE[kind];
  if (w <= 200) return { w, h };
  const f = 180 / w;
  return { w: 180, h: Math.max(28, Math.min(110, h * f * 1.6)) };
}

export function ShapeIcon({ kind }: { readonly kind: NodeKind }) {
  const shape = shapeOf(kind, iconSize(kind), kind === 'ui-list' ? 'a|b|c' : '');
  return (
    <svg
      viewBox="-100 -60 200 120"
      className={styles.shapeIcon}
      data-fill={shape.fill}
      aria-hidden="true"
      focusable="false"
    >
      <path d={toSvgPath(shape.outline)} />
      {shape.detail && <path d={toSvgPath(shape.detail)} fill="none" />}
    </svg>
  );
}

export function Palette({
  tx,
  kinds,
  disabled,
  onAdd,
}: {
  readonly tx: FlowTexts;
  readonly kinds: readonly NodeKind[];
  readonly disabled: boolean;
  readonly onAdd: (kind: NodeKind) => void;
}) {
  return (
    <div className={styles.palette}>
      <p className={styles.panelHint}>{tx.shapesHint}</p>
      <ul className={styles.shapeList}>
        {kinds.map((kind) => (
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
      {pageType(diagram) === 'mockup' && <DeviceFrame device={diagram.device ?? 'mobile'} />}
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
          d={toSvgPath(shapeOf(node.kind, nodeSize(node), node.label).outline, node.x, node.y)}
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
  readonly project: FlowProject;
  readonly selection: Selection;
  readonly onSelect: (selection: Selection) => void;
  readonly onUpdateNode: (id: string, patch: NodePatch, phase: EditPhase) => void;
  readonly onGoTo: (pageId: string) => void;
  readonly onSubprocess: (nodeId: string) => void;
  readonly onNewScreen: (nodeId: string) => void;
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
  project,
  node,
  onSelect,
  onUpdateNode,
  onConnect,
  onDuplicate,
  onDelete,
  onGoTo,
  onSubprocess,
  onNewScreen,
}: InspectorProps & { readonly node: FlowNode }) {
  const ids = { label: useId(), connect: useId(), link: useId(), w: useId(), h: useId() };
  const type = pageType(diagram);
  const linked = node.link ? pageById(project, node.link) : undefined;
  const size = nodeSize(node);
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
          rows={node.kind === 'note' || node.kind === 'ui-card' ? 3 : 2}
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
        {(node.kind === 'ui-list' || node.kind === 'ui-nav') && (
          <p className={styles.panelHint}>{tx.itemsHint}</p>
        )}
      </div>
      {node.kind === 'table' && <FieldsEditor tx={tx} node={node} onUpdateNode={onUpdateNode} />}
      {isUiKind(node.kind) && (
        <fieldset className={styles.field}>
          <legend>{tx.sizeTitle}</legend>
          <div className={styles.sizeRow}>
            {(['w', 'h'] as const).map((dim) => (
              <span key={dim} className={styles.sizeField}>
                <label htmlFor={ids[dim]}>{dim === 'w' ? tx.width : tx.height}</label>
                <input
                  id={ids[dim]}
                  type="number"
                  min={24}
                  max={dim === 'w' ? 1600 : 1200}
                  step={8}
                  value={Math.round(size[dim])}
                  onFocus={() => {
                    onUpdateNode(node.id, {}, 'start');
                  }}
                  onChange={(event) => {
                    const value = Number(event.target.value);
                    if (!Number.isFinite(value) || value <= 0) return;
                    // El borde izquierdo y el superior quedan fijos al cambiar el tamaño.
                    const delta = (value - size[dim]) / 2;
                    onUpdateNode(
                      node.id,
                      dim === 'w' ? { w: value, x: node.x + delta } : { h: value, y: node.y + delta },
                      'live',
                    );
                  }}
                  onBlur={() => {
                    onUpdateNode(node.id, {}, 'end');
                  }}
                />
              </span>
            ))}
          </div>
        </fieldset>
      )}
      {isLinkable(node.kind) && (
        <div className={styles.field}>
          <label htmlFor={ids.link}>{tx.link.field}</label>
          <select
            id={ids.link}
            value={linked ? linked.id : ''}
            onChange={(event) => {
              onUpdateNode(node.id, { link: event.target.value || null }, 'once');
            }}
          >
            <option value="">{tx.link.none}</option>
            {linkTargets(project, diagram).map((page) => (
              <option key={page.id} value={page.id}>
                {page.name || tx.untitled}
              </option>
            ))}
          </select>
          <p className={styles.panelHint}>{tx.link.hint}</p>
          <div className={styles.inspectorActions}>
            {linked && (
              <Button
                size="sm"
                variant="outline"
                iconStart={<ExternalLink aria-hidden="true" />}
                onClick={() => {
                  onGoTo(linked.id);
                }}
              >
                {tx.link.go}
              </Button>
            )}
            {!linked && type === 'mockup' && (
              <Button
                size="sm"
                variant="ghost"
                iconStart={<Plus aria-hidden="true" />}
                disabled={project.pages.length >= MAX_PAGES}
                onClick={() => {
                  onNewScreen(node.id);
                }}
              >
                {tx.link.newScreen}
              </Button>
            )}
          </div>
        </div>
      )}
      {type === 'flow' && !linked && (
        <div className={styles.field}>
          <Button
            size="sm"
            variant="outline"
            iconStart={<CornerDownRight aria-hidden="true" />}
            disabled={project.pages.length >= MAX_PAGES}
            onClick={() => {
              onSubprocess(node.id);
            }}
          >
            {tx.subprocess.create}
          </Button>
          <p className={styles.panelHint}>{tx.subprocess.hint}</p>
        </div>
      )}
      <fieldset className={styles.field}>
        <legend>{tx.kindField}</legend>
        <div className={styles.kindGrid}>
          {KINDS_BY_TYPE[type].map((kind) => (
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
      {type !== 'mockup' && (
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
      )}
      {candidates.length > 0 && type !== 'mockup' && (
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
          {(pageType(diagram) === 'database' ? tx.dbQuickLabels : tx.quickLabels).map((label) => (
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
  linkName,
  onGoTo,
}: {
  readonly tx: FlowTexts;
  readonly diagram: Diagram;
  readonly linkName: (pageId: string) => string;
  readonly onGoTo: (pageId: string) => void;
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
            {focused.link && linkName(focused.link) && (
              <Button
                size="sm"
                variant="outline"
                iconStart={<ExternalLink aria-hidden="true" />}
                onClick={() => {
                  if (focused.link) onGoTo(focused.link);
                }}
              >
                {format(tx.linksTo, { name: linkName(focused.link) })}
              </Button>
            )}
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

export function TextOutline({
  tx,
  diagram,
  linkName,
}: {
  readonly tx: FlowTexts;
  readonly diagram: Diagram;
  readonly linkName: (pageId: string) => string;
}) {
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
                {node.fields?.length
                  ? `${tx.fields.title}: ${node.fields
                      .map(
                        (f) =>
                          `${f.name}${f.type ? ` ${f.type}` : ''}${f.key ? ` (${f.key.toUpperCase()})` : ''}`,
                      )
                      .join(', ')}. `
                  : ''}
                {node.link && linkName(node.link)
                  ? `${format(tx.linksTo, { name: linkName(node.link) })} `
                  : ''}
                {targets.length
                  ? format(tx.outlineGoes, { targets: targets.join(', ') })
                  : pageType(diagram) === 'flow'
                    ? tx.outlineEnd
                    : ''}
              </li>
            );
          })}
        </ol>
      )}
    </details>
  );
}

/* ── Columnas de una tabla ───────────────────────────────────────────────────────────────── */

function FieldsEditor({
  tx,
  node,
  onUpdateNode,
}: {
  readonly tx: FlowTexts;
  readonly node: FlowNode;
  readonly onUpdateNode: (id: string, patch: NodePatch, phase: EditPhase) => void;
}) {
  const base = useId();
  const fields = node.fields ?? [];
  const change = (index: number, patch: Partial<TableField>, phase: EditPhase) => {
    onUpdateNode(node.id, { fields: fields.map((f, i) => (i === index ? { ...f, ...patch } : f)) }, phase);
  };
  return (
    <fieldset className={styles.field}>
      <legend>{tx.fields.title}</legend>
      <ol className={styles.fieldList}>
        {fields.map((field, i) => {
          const row = format(tx.fields.row, { n: i + 1 });
          return (
            <li key={i} className={styles.fieldRow}>
              <input
                aria-label={`${row}: ${tx.fields.name}`}
                placeholder={tx.fields.name}
                value={field.name}
                maxLength={MAX_FIELD_TEXT}
                onFocus={() => {
                  onUpdateNode(node.id, {}, 'start');
                }}
                onChange={(event) => {
                  change(i, { name: event.target.value }, 'live');
                }}
                onBlur={() => {
                  onUpdateNode(node.id, {}, 'end');
                }}
              />
              <input
                aria-label={`${row}: ${tx.fields.type}`}
                placeholder={tx.fields.type}
                value={field.type}
                maxLength={MAX_FIELD_TEXT}
                list={`${base}-types`}
                onFocus={() => {
                  onUpdateNode(node.id, {}, 'start');
                }}
                onChange={(event) => {
                  change(i, { type: event.target.value }, 'live');
                }}
                onBlur={() => {
                  onUpdateNode(node.id, {}, 'end');
                }}
              />
              <select
                aria-label={`${row}: ${tx.fields.key}`}
                value={field.key}
                onChange={(event) => {
                  change(i, { key: event.target.value as KeyType }, 'once');
                }}
              >
                {KEY_TYPES.map((key) => (
                  <option key={key} value={key}>
                    {tx.fields.keys[key]}
                  </option>
                ))}
              </select>
              <IconButton
                label={format(tx.fields.remove, { name: field.name || row })}
                danger
                onClick={() => {
                  onUpdateNode(node.id, { fields: fields.filter((_, j) => j !== i) }, 'once');
                }}
              >
                <Trash2 aria-hidden="true" />
              </IconButton>
            </li>
          );
        })}
      </ol>
      <datalist id={`${base}-types`}>
        {[
          'int',
          'bigint',
          'varchar(255)',
          'text',
          'boolean',
          'date',
          'timestamp',
          'numeric(12,2)',
          'uuid',
          'json',
        ].map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <Button
        size="sm"
        variant="ghost"
        iconStart={<Plus aria-hidden="true" />}
        disabled={fields.length >= MAX_FIELDS}
        onClick={() => {
          onUpdateNode(node.id, { fields: [...fields, { name: '', type: 'varchar(255)', key: '' }] }, 'once');
        }}
      >
        {tx.fields.add}
      </Button>
      {fields.length >= MAX_FIELDS && (
        <p className={styles.panelHint}>{format(tx.fields.limit, { max: MAX_FIELDS })}</p>
      )}
    </fieldset>
  );
}

/* ── Páginas del proyecto ────────────────────────────────────────────────────────────────── */

export type NewPageKind = PageType | Device;

const PAGE_ICON = {
  flow: Workflow,
  database: Database,
  mobile: Smartphone,
  web: Monitor,
} as const;

const pageIconKey = (page: Diagram): keyof typeof PAGE_ICON =>
  pageType(page) === 'mockup'
    ? (page.device ?? 'mobile')
    : pageType(page) === 'database'
      ? 'database'
      : 'flow';

export function PageIcon({ page }: { readonly page: Diagram }) {
  const Icon = PAGE_ICON[pageIconKey(page)];
  return <Icon aria-hidden="true" className={styles.pageIcon} />;
}

export function PagesPanel({
  tx,
  project,
  currentId,
  onOpen,
  onAdd,
  onRemove,
}: {
  readonly tx: FlowTexts;
  readonly project: FlowProject;
  readonly currentId: string;
  readonly onOpen: (id: string) => void;
  readonly onAdd: (kind: 'flow' | 'database' | 'mobile' | 'web') => void;
  readonly onRemove: (id: string) => void;
}) {
  const full = project.pages.length >= MAX_PAGES;
  const mainId = project.pages[0]?.id;
  const incoming = (id: string) =>
    project.pages.reduce((sum, p) => sum + p.nodes.filter((n) => n.link === id).length, 0);
  return (
    <div className={styles.pages}>
      <div className={styles.historyHead}>
        <h2 className={styles.panelTitle}>
          <Layers aria-hidden="true" className={styles.titleIcon} />
          {tx.pages.title}
        </h2>
        <p className={styles.panelHint}>{tx.pages.hint}</p>
      </div>
      <ul className={styles.pageList} aria-label={tx.pages.title}>
        {pageTree(project).map((page) => {
          const depth = Math.min(4, pagePath(project, page.id).length - 1);
          const current = page.id === currentId;
          const name = page.name || tx.untitled;
          const links = incoming(page.id);
          const kind =
            pageType(page) === 'mockup'
              ? tx.pages.devices[page.device ?? 'mobile']
              : tx.pages.types[pageType(page)];
          return (
            <li
              key={page.id}
              className={styles.pageItem}
              data-current={current || undefined}
              style={{ '--depth': depth } as CSSProperties}
            >
              <button
                type="button"
                className={styles.pageOpen}
                aria-label={format(tx.pages.open, { name })}
                aria-current={current ? 'page' : undefined}
                onClick={() => {
                  onOpen(page.id);
                }}
              >
                {depth > 0 && <CornerDownRight aria-hidden="true" className={styles.pageBranch} />}
                <PageIcon page={page} />
                <span className={styles.historyText}>
                  <span className={styles.historyName}>{name}</span>
                  <span className={styles.historyMeta}>
                    {kind}
                    {page.id === mainId ? ` · ${tx.pages.main}` : ''}
                    {links === 1
                      ? ` · ${tx.pages.linksInOne}`
                      : links
                        ? ` · ${format(tx.pages.linksIn, { count: links })}`
                        : ''}
                  </span>
                </span>
              </button>
              {page.id !== mainId && (
                <div className={styles.historyActions}>
                  <IconButton
                    label={format(tx.pages.remove, { name })}
                    danger
                    onClick={() => {
                      onRemove(page.id);
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </IconButton>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className={styles.addPages} role="group" aria-label={tx.pages.add}>
        <span className={styles.templateLabel}>{tx.pages.add}:</span>
        {(['flow', 'database', 'mobile', 'web'] as const).map((kind) => {
          const Icon = PAGE_ICON[kind];
          return (
            <button
              key={kind}
              type="button"
              className={styles.addPage}
              disabled={full}
              onClick={() => {
                onAdd(kind);
              }}
            >
              <Icon aria-hidden="true" />
              {kind === 'mobile' || kind === 'web' ? tx.pages.devices[kind] : tx.pages.types[kind]}
            </button>
          );
        })}
      </div>
      {full && <p className={styles.panelHint}>{format(tx.pages.limit, { max: MAX_PAGES })}</p>}
    </div>
  );
}
