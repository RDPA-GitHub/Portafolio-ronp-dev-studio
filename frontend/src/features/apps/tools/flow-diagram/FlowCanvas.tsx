import { Maximize, Minus, Plus } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type Ref,
} from 'react';
import { format } from '../../../../i18n/config';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import {
  EDGE_LABEL_SIZE,
  anchor,
  diagramBounds,
  edgeGeometry,
  hitNode,
  textWidth,
  type Point,
  type Side,
} from './lib/geometry';
import { degrees } from './lib/graph';
import {
  KINDS_BY_TYPE,
  MAX_LABEL,
  NODE_KINDS,
  edgeHex,
  isUiKind,
  kindHex,
  nodeMap,
  nodeSize,
  pageType,
  snap,
  updateNode,
  type Diagram,
  type FlowNode,
  type NodeKind,
} from './lib/model';
import { DeviceFrame, NodeGraphic } from './NodeGraphic';
import type { FlowTexts } from './texts';
import styles from './FlowDiagramApp.module.css';

export type Mode = 'edit' | 'explore';
export type Selection = { readonly type: 'node' | 'edge'; readonly id: string } | null;
export type NodeState = 'focus' | 'up' | 'down' | 'route' | 'active' | 'lens';
export type EdgeState = 'up' | 'down' | 'route' | 'done' | 'lens';

export interface Highlight {
  readonly nodes: ReadonlyMap<string, NodeState>;
  readonly edges: ReadonlyMap<string, EdgeState>;
  /** Número de paso de cada forma en una ruta (1, 2, 3…). */
  readonly order?: ReadonlyMap<string, number>;
}

export interface CanvasHandle {
  readonly fit: () => void;
  /** Centro visible del lienzo en coordenadas del diagrama (donde se agregan formas). */
  readonly center: () => Point;
}

interface View {
  readonly x: number;
  readonly y: number;
  readonly k: number;
}

type Gesture =
  | { readonly type: 'pan'; readonly sx: number; readonly sy: number; readonly view: View; moved: boolean }
  | {
      readonly type: 'drag';
      readonly id: string;
      readonly dx: number;
      readonly dy: number;
      readonly base: Diagram;
      readonly sx: number;
      readonly sy: number;
      moved: boolean;
    }
  | { readonly type: 'connect'; readonly from: string }
  | {
      readonly type: 'resize';
      readonly id: string;
      readonly base: Diagram;
      readonly sx: number;
      readonly sy: number;
      readonly left: number;
      readonly top: number;
      readonly w: number;
      readonly h: number;
      moved: boolean;
    };

interface Props {
  readonly diagram: Diagram;
  readonly mode: Mode;
  readonly selection: Selection;
  readonly highlight: Highlight | null;
  readonly live: boolean;
  readonly lens: NodeKind | null;
  readonly tx: FlowTexts;
  readonly handle: Ref<CanvasHandle>;
  readonly onSelect: (selection: Selection) => void;
  readonly onChange: (next: Diagram, record: boolean, base?: Diagram) => void;
  readonly onConnect: (from: string, to: string) => void;
  readonly onAdd: (kind: NodeKind, at: Point) => void;
  readonly onDelete: (selection: NonNullable<Selection>) => void;
  readonly onActivate: (id: string) => void;
  readonly onLens: (kind: NodeKind | null) => void;
  readonly onLive: (live: boolean) => void;
  readonly onEmptyAction: () => void;
  /** Nombre de la página enlazada (vacío si no existe). */
  readonly linkName?: (pageId: string) => string;
}

export const SHAPE_MIME = 'application/x-ronp-shape';
const MIN_K = 0.25;
const MAX_K = 2.5;
const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
const DEFAULT_SIZE = { width: 800, height: 560 };

const cssColor = (hex: string) => ({ '--c': hex }) as CSSProperties;

export function FlowCanvas({
  diagram,
  mode,
  selection,
  highlight,
  live,
  lens,
  tx,
  handle,
  onSelect,
  onChange,
  onConnect,
  onAdd,
  onDelete,
  onActivate,
  onLens,
  onLive,
  onEmptyAction,
  linkName,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const legendRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const viewRef = useRef(view);
  const [link, setLink] = useState<{
    readonly from: string;
    readonly to: Point;
    readonly target?: string;
  } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const ids = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const helpId = `${ids}-help`;
  useSceneActivity(wrap);

  useEffect(() => {
    viewRef.current = view;
  }, [view]);

  const nodes = useMemo(() => nodeMap(diagram), [diagram]);
  const degree = useMemo(() => degrees(diagram), [diagram]);
  const kindsUsed = useMemo(
    () => NODE_KINDS.filter((k) => diagram.nodes.some((n) => n.kind === k)),
    [diagram],
  );

  const size = () => {
    const rect = wrap.current?.getBoundingClientRect();
    return rect?.width && rect.height ? { width: rect.width, height: rect.height } : DEFAULT_SIZE;
  };

  const diagramRef = useRef(diagram);
  useEffect(() => {
    diagramRef.current = diagram;
  }, [diagram]);

  const fit = useCallback(() => {
    const { width, height } = size();
    const bounds = diagramBounds(diagramRef.current);
    if (!bounds) {
      setView({ x: width / 2, y: height / 2, k: 1 });
      return;
    }
    // La leyenda flota abajo: el ajuste deja libre su alto para que no tape ninguna forma.
    const pad = 40;
    const legend = legendRef.current;
    const bottom = legend?.offsetHeight ? Math.max(pad, height - legend.offsetTop + 16) : pad;
    const usable = height - pad - bottom;
    const k = Math.max(MIN_K, Math.min(1.15, (width - pad * 2) / bounds.w, usable / bounds.h));
    setView({
      x: width / 2 - (bounds.x + bounds.w / 2) * k,
      y: pad + usable / 2 - (bounds.y + bounds.h / 2) * k,
      k,
    });
  }, []);

  useImperativeHandle(
    handle,
    () => ({
      fit,
      center: () => {
        const { width, height } = size();
        const v = viewRef.current;
        return { x: (width / 2 - v.x) / v.k, y: (height / 2 - v.y) / v.k };
      },
    }),
    [fit],
  );

  // Ajusta la vista al abrir otro diagrama (y al montar).
  useEffect(() => {
    const frame = requestAnimationFrame(fit);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [diagram.id, fit]);

  const zoomAt = useCallback((factor: number, at?: Point) => {
    setView((v) => {
      const k = Math.max(MIN_K, Math.min(MAX_K, v.k * factor));
      const rect = wrap.current?.getBoundingClientRect();
      const px = at?.x ?? (rect?.width ?? DEFAULT_SIZE.width) / 2;
      const py = at?.y ?? (rect?.height ?? DEFAULT_SIZE.height) / 2;
      return { k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k };
    });
  }, []);

  // Ctrl/⌘ + rueda (o el gesto de pellizco del trackpad) acerca; la rueda sola desplaza la página.
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      zoomAt(Math.exp(-event.deltaY * 0.0025), { x: event.clientX - rect.left, y: event.clientY - rect.top });
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
    };
  }, [zoomAt]);

  const toDiagram = (clientX: number, clientY: number): Point => {
    const rect = svg.current?.getBoundingClientRect();
    const v = viewRef.current;
    return { x: (clientX - (rect?.left ?? 0) - v.x) / v.k, y: (clientY - (rect?.top ?? 0) - v.y) / v.k };
  };

  const capture = (event: PointerEvent) => {
    try {
      svg.current?.setPointerCapture(event.pointerId);
    } catch {
      /* jsdom y algunos navegadores sin captura: el gesto sigue igual */
    }
  };

  /* ── Gestos ───────────────────────────────────────────────────────────────────────────── */

  const onBackgroundDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    gesture.current = {
      type: 'pan',
      sx: event.clientX,
      sy: event.clientY,
      view: viewRef.current,
      moved: false,
    };
    capture(event);
  };

  const onNodeDown = (event: PointerEvent, node: FlowNode) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    if (mode !== 'edit') {
      gesture.current = {
        type: 'pan',
        sx: event.clientX,
        sy: event.clientY,
        view: viewRef.current,
        moved: false,
      };
      capture(event);
      return;
    }
    const p = toDiagram(event.clientX, event.clientY);
    onSelect({ type: 'node', id: node.id });
    gesture.current = {
      type: 'drag',
      id: node.id,
      dx: p.x - node.x,
      dy: p.y - node.y,
      base: diagram,
      sx: event.clientX,
      sy: event.clientY,
      moved: false,
    };
    capture(event);
  };

  const onHandleDown = (event: PointerEvent, node: FlowNode) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    gesture.current = { type: 'connect', from: node.id };
    setLink({ from: node.id, to: toDiagram(event.clientX, event.clientY) });
    capture(event);
  };

  const onResizeDown = (event: PointerEvent, node: FlowNode) => {
    if (event.button !== 0) return;
    event.stopPropagation();
    const { w, h } = nodeSize(node);
    gesture.current = {
      type: 'resize',
      id: node.id,
      base: diagram,
      sx: event.clientX,
      sy: event.clientY,
      left: node.x - w / 2,
      top: node.y - h / 2,
      w,
      h,
      moved: false,
    };
    capture(event);
  };

  const onMove = (event: PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g) return;
    if (g.type === 'resize') {
      g.moved = true;
      const k = viewRef.current.k;
      const w = Math.max(24, snap(g.w + (event.clientX - g.sx) / k));
      const h = Math.max(24, snap(g.h + (event.clientY - g.sy) / k));
      onChange(updateNode(diagramRef.current, g.id, { w, h, x: g.left + w / 2, y: g.top + h / 2 }), false);
      return;
    }
    if (g.type === 'pan') {
      const dx = event.clientX - g.sx;
      const dy = event.clientY - g.sy;
      if (!g.moved && Math.hypot(dx, dy) < 4) return;
      g.moved = true;
      setView({ ...g.view, x: g.view.x + dx, y: g.view.y + dy });
    } else if (g.type === 'drag') {
      if (!g.moved && Math.hypot(event.clientX - g.sx, event.clientY - g.sy) < 3) return;
      g.moved = true;
      const p = toDiagram(event.clientX, event.clientY);
      const x = event.altKey ? p.x - g.dx : snap(p.x - g.dx);
      const y = event.altKey ? p.y - g.dy : snap(p.y - g.dy);
      onChange(updateNode(diagramRef.current, g.id, { x, y }), false);
    } else {
      const p = toDiagram(event.clientX, event.clientY);
      const target = hitNode(diagram.nodes, p);
      setLink({ from: g.from, to: p, ...(target && target.id !== g.from ? { target: target.id } : {}) });
    }
  };

  const onUp = (event: PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.type === 'pan') {
      if (!g.moved) {
        // Un toque sin arrastre: sobre una forma (explorar) la activa; sobre el fondo, limpia.
        const p = toDiagram(event.clientX, event.clientY);
        const target = hitNode(diagram.nodes, p, 0);
        if (mode === 'explore' && target) onActivate(target.id);
        else onSelect(null);
      }
    } else if (g.type === 'drag' || g.type === 'resize') {
      if (g.moved) onChange(diagramRef.current, true, g.base);
    } else {
      setLink(null);
      const target = hitNode(diagram.nodes, toDiagram(event.clientX, event.clientY));
      if (target && target.id !== g.from) onConnect(g.from, target.id);
    }
  };

  const onCancel = () => {
    const g = gesture.current;
    gesture.current = null;
    setLink(null);
    if ((g?.type === 'drag' || g?.type === 'resize') && g.moved) onChange(g.base, false);
  };

  /* ── Teclado sobre una forma ──────────────────────────────────────────────────────────── */

  const onNodeKey = (event: KeyboardEvent, node: FlowNode) => {
    if (mode === 'explore') {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onActivate(node.id);
      }
      return;
    }
    const step = event.shiftKey ? 40 : 8;
    const moves: Readonly<Record<string, Point>> = {
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      onChange(updateNode(diagram, node.id, { x: node.x + move.x, y: node.y + move.y }), true);
    } else if (event.key === 'Enter' || event.key === 'F2') {
      event.preventDefault();
      onSelect({ type: 'node', id: node.id });
      setEditing(node.id);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      onDelete({ type: 'node', id: node.id });
    } else if (event.key === 'Escape') {
      onSelect(null);
    }
  };

  /* ── Soltar una forma desde el panel ──────────────────────────────────────────────────── */

  const onDragOver = (event: DragEvent) => {
    if (mode === 'edit' && event.dataTransfer.types.includes(SHAPE_MIME)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  };

  const onDrop = (event: DragEvent) => {
    const kind = event.dataTransfer.getData(SHAPE_MIME);
    if (mode !== 'edit' || !(KINDS_BY_TYPE[type] as readonly string[]).includes(kind)) return;
    event.preventDefault();
    onAdd(kind as NodeKind, toDiagram(event.clientX, event.clientY));
  };

  /* ── Edición del texto en el lugar ────────────────────────────────────────────────────── */

  const editingNode = editing ? nodes.get(editing) : undefined;
  const commitText = (value: string) => {
    if (editingNode && value !== editingNode.label)
      onChange(updateNode(diagram, editingNode.id, { label: value }), true);
    setEditing(null);
  };

  const type = pageType(diagram);
  const selectedNode = selection?.type === 'node' ? selection.id : null;
  const selectedEdge = selection?.type === 'edge' ? selection.id : null;
  const dimmed = highlight !== null;

  return (
    <div
      ref={wrap}
      className={styles.canvasWrap}
      data-mode={mode}
      data-live={live || undefined}
      data-highlight={dimmed || undefined}
      data-connecting={link ? '' : undefined}
    >
      <p id={helpId} className={styles.srOnly}>
        {mode === 'edit' ? tx.canvasHelpEdit : tx.canvasHelpExplore}
      </p>
      <svg
        ref={svg}
        className={styles.canvas}
        role="group"
        aria-label={tx.canvasLabel}
        aria-describedby={helpId}
        onPointerDown={onBackgroundDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onDragOver={onDragOver}
        onDrop={onDrop}
        onDoubleClick={(event) => {
          if (mode !== 'edit') return;
          const target = hitNode(diagram.nodes, toDiagram(event.clientX, event.clientY), 0);
          if (target) {
            onSelect({ type: 'node', id: target.id });
            setEditing(target.id);
          }
        }}
      >
        <defs>
          <pattern
            id={`${ids}-grid`}
            patternUnits="userSpaceOnUse"
            width={24 * view.k}
            height={24 * view.k}
            x={view.x}
            y={view.y}
          >
            <circle cx={1} cy={1} r={1} className={styles.gridDot} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${ids}-grid)`} />
        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          {type === 'mockup' && <DeviceFrame device={diagram.device ?? 'mobile'} />}
          <g className={styles.edges}>
            {diagram.edges.map((edge) => {
              const from = nodes.get(edge.from);
              const to = nodes.get(edge.to);
              if (!from || !to) return null;
              const g = edgeGeometry(from, to);
              const state = highlight?.edges.get(edge.id);
              return (
                <g
                  key={edge.id}
                  className={styles.edge}
                  style={cssColor(edgeHex(edge, nodes))}
                  data-state={state ?? (dimmed ? 'dim' : undefined)}
                  data-selected={selectedEdge === edge.id || undefined}
                >
                  <path d={g.path} className={styles.edgeLine} />
                  <path d={g.path} className={styles.flow} pathLength={100} />
                  <polygon className={styles.arrow} points={g.arrow.map((p) => `${p.x},${p.y}`).join(' ')} />
                  {mode === 'edit' && (
                    <path
                      d={g.path}
                      className={styles.edgeHit}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        onSelect({ type: 'edge', id: edge.id });
                      }}
                    />
                  )}
                </g>
              );
            })}
          </g>
          {link && (
            <LinkPreview
              from={nodes.get(link.from)}
              to={link.to}
              target={link.target ? nodes.get(link.target) : undefined}
            />
          )}
          <g className={styles.nodes}>
            {diagram.nodes.map((node) => {
              const state = highlight?.nodes.get(node.id);
              const d = degree.get(node.id);
              const step = highlight?.order?.get(node.id);
              const { w, h } = nodeSize(node);
              const showHandles =
                mode === 'edit' &&
                type !== 'mockup' &&
                (selectedNode === node.id || hover === node.id || link?.from === node.id);
              const resizable = mode === 'edit' && selectedNode === node.id && isUiKind(node.kind);
              const target = node.link ? (linkName?.(node.link) ?? '') : '';
              return (
                <g
                  key={node.id}
                  className={styles.node}
                  transform={`translate(${node.x} ${node.y})`}
                  style={cssColor(kindHex(node.kind))}
                  data-kind={node.kind}
                  data-state={state ?? (dimmed ? 'dim' : undefined)}
                  data-selected={selectedNode === node.id || undefined}
                  data-target={link?.target === node.id || undefined}
                  data-lens={lens === node.kind || undefined}
                  role="button"
                  tabIndex={0}
                  aria-pressed={mode === 'edit' ? selectedNode === node.id : state === 'focus'}
                  aria-label={
                    format(tx.nodeAria, {
                      kind: tx.kinds[node.kind],
                      label: node.label || '—',
                      incoming: d?.incoming ?? 0,
                      outgoing: d?.outgoing ?? 0,
                    }) + (target ? ` ${format(tx.linksTo, { name: target })}` : '')
                  }
                  onPointerDown={(event) => {
                    onNodeDown(event, node);
                  }}
                  onPointerEnter={() => {
                    setHover(node.id);
                  }}
                  onPointerLeave={() => {
                    setHover((current) => (current === node.id ? null : current));
                  }}
                  onFocus={() => {
                    if (mode === 'edit' && selectedNode !== node.id) onSelect({ type: 'node', id: node.id });
                  }}
                  onKeyDown={(event) => {
                    onNodeKey(event, node);
                  }}
                >
                  <NodeGraphic node={node} halo linked={Boolean(target)} />
                  {step !== undefined && (
                    <g className={styles.stepBadge} transform={`translate(${-w / 2 + 4} ${-h / 2 + 2})`}>
                      <circle r={11} />
                      <text textAnchor="middle" dominantBaseline="central">
                        {step}
                      </text>
                    </g>
                  )}
                  {showHandles &&
                    SIDES.map((side) => {
                      const p = anchor({ ...node, x: 0, y: 0 }, side);
                      return (
                        <circle
                          key={side}
                          className={styles.handle}
                          cx={p.x}
                          cy={p.y}
                          r={6}
                          onPointerDown={(event) => {
                            onHandleDown(event, node);
                          }}
                        />
                      );
                    })}
                  {resizable && (
                    <rect
                      className={styles.resizeGrip}
                      x={w / 2 - 7}
                      y={h / 2 - 7}
                      width={14}
                      height={14}
                      rx={3}
                      onPointerDown={(event) => {
                        onResizeDown(event, node);
                      }}
                    />
                  )}
                </g>
              );
            })}
          </g>
          <g className={styles.edgeLabels} aria-hidden="true">
            {diagram.edges.map((edge) => {
              if (!edge.label) return null;
              const from = nodes.get(edge.from);
              const to = nodes.get(edge.to);
              if (!from || !to) return null;
              const g = edgeGeometry(from, to);
              const width = textWidth(edge.label, EDGE_LABEL_SIZE) + 14;
              const state = highlight?.edges.get(edge.id);
              return (
                <g
                  key={edge.id}
                  className={styles.edgeLabel}
                  style={cssColor(edgeHex(edge, nodes))}
                  data-state={state ?? (dimmed ? 'dim' : undefined)}
                  data-selected={selectedEdge === edge.id || undefined}
                  transform={`translate(${g.mid.x} ${g.mid.y})`}
                  onPointerDown={(event) => {
                    if (mode !== 'edit') return;
                    event.stopPropagation();
                    onSelect({ type: 'edge', id: edge.id });
                  }}
                >
                  <rect x={-width / 2} y={-10} width={width} height={20} rx={10} />
                  <text textAnchor="middle" dominantBaseline="central">
                    {edge.label}
                  </text>
                </g>
              );
            })}
          </g>
        </g>
      </svg>

      {editingNode && (
        <InlineEditor
          key={editingNode.id}
          node={editingNode}
          view={view}
          label={tx.inlineEdit}
          onDone={commitText}
          onCancel={() => {
            setEditing(null);
          }}
        />
      )}

      {diagram.nodes.length === 0 && type !== 'mockup' && (
        <div className={styles.emptyCanvas}>
          <p>{tx.emptyCanvas}</p>
          <button type="button" className={styles.linkButton} onClick={onEmptyAction}>
            {tx.emptyCanvasAction}
          </button>
        </div>
      )}

      <div
        className={styles.zoom}
        role="group"
        aria-label={format(tx.zoomLevel, { value: Math.round(view.k * 100) })}
      >
        <button
          type="button"
          onClick={() => {
            zoomAt(1 / 1.2);
          }}
          aria-label={tx.zoomOut}
          title={tx.zoomOut}
        >
          <Minus aria-hidden="true" />
        </button>
        <span className={styles.zoomValue} aria-hidden="true">
          {Math.round(view.k * 100)}%
        </span>
        <button
          type="button"
          onClick={() => {
            zoomAt(1.2);
          }}
          aria-label={tx.zoomIn}
          title={tx.zoomIn}
        >
          <Plus aria-hidden="true" />
        </button>
        <button type="button" onClick={fit} aria-label={tx.fit} title={tx.fit}>
          <Maximize aria-hidden="true" />
        </button>
      </div>

      {kindsUsed.length > 0 && type !== 'mockup' && (
        <div ref={legendRef} className={styles.legend}>
          <div className={styles.legendHead}>
            <span>{tx.legend}</span>
            <label className={styles.liveToggle} title={tx.liveHint}>
              <input
                type="checkbox"
                checked={live}
                onChange={(event) => {
                  onLive(event.target.checked);
                }}
              />
              {tx.live}
            </label>
          </div>
          <ul aria-label={tx.legendHint}>
            {kindsUsed.map((kind) => (
              <li key={kind}>
                <button
                  type="button"
                  aria-pressed={lens === kind}
                  style={cssColor(kindHex(kind))}
                  onClick={() => {
                    onLens(lens === kind ? null : kind);
                  }}
                >
                  <span className={styles.swatch} aria-hidden="true" />
                  {tx.kinds[kind]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LinkPreview({
  from,
  to,
  target,
}: {
  readonly from: FlowNode | undefined;
  readonly to: Point;
  readonly target: FlowNode | undefined;
}) {
  if (!from) return null;
  if (target) {
    const g = edgeGeometry(from, target);
    return <path d={g.path} className={styles.linkPreview} data-ready="" />;
  }
  const sides: readonly Side[] = SIDES;
  const start = sides
    .map((side) => anchor(from, side))
    .reduce((best, p) =>
      Math.hypot(p.x - to.x, p.y - to.y) < Math.hypot(best.x - to.x, best.y - to.y) ? p : best,
    );
  return <path d={`M${start.x} ${start.y}L${to.x} ${to.y}`} className={styles.linkPreview} />;
}

function InlineEditor({
  node,
  view,
  label,
  onDone,
  onCancel,
}: {
  readonly node: FlowNode;
  readonly view: View;
  readonly label: string;
  readonly onDone: (value: string) => void;
  readonly onCancel: () => void;
}) {
  const [value, setValue] = useState(node.label);
  const done = useRef(false);
  const { w, h } = nodeSize(node);
  const width = Math.max(160, w * view.k);
  const height = Math.max(56, h * view.k * 0.8);
  const style: CSSProperties = {
    left: view.x + node.x * view.k - width / 2,
    top: view.y + node.y * view.k - height / 2,
    width,
    height,
  };
  const finish = (save: boolean) => {
    if (done.current) return;
    done.current = true;
    if (save) onDone(value);
    else onCancel();
  };
  return (
    <textarea
      className={styles.inlineEditor}
      style={style}
      aria-label={label}
      value={value}
      maxLength={MAX_LABEL}
      autoFocus
      onFocus={(event) => {
        event.target.select();
      }}
      onChange={(event) => {
        setValue(event.target.value.replace(/\n/g, ' '));
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault();
          finish(true);
        } else if (event.key === 'Escape') {
          event.preventDefault();
          finish(false);
        }
        event.stopPropagation();
      }}
      onBlur={() => {
        finish(true);
      }}
    />
  );
}
