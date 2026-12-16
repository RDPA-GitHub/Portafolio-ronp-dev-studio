import { Maximize, Minus, Plus, RotateCcw, ScanSearch, ChevronDown } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { format } from '../../../../../i18n/config';
import { prefersReducedMotion } from '../../../../../utils/motion';
import {
  availableLevels,
  clampScale,
  computeGraph,
  edgesOf,
  expandableContainers,
  fitTransform,
  nearestInDirection,
  NOT_BUILT,
  type Direction,
  type GraphLayout,
} from '../../lib/architectureGraph';
import { NODE_ICONS, statusTone, useTr } from '../../lib/presentation';
import type { ArchitectureLevel, ArchitectureModel } from '../../types/caseStudy.types';
import { ArchitectureDetailPanel } from './ArchitectureDetailPanel';
import { ArchitectureTextView } from './ArchitectureTextView';
import { DataFlowExplorer } from './DataFlowExplorer';
import { GraphNode, type GraphNodeActions } from './GraphNode';
import styles from './ArchitectureExplorer.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

export interface ArchitectureExplorerProps {
  readonly architectures: readonly ArchitectureModel[];
  readonly technologyName: (id: string) => string | undefined;
  readonly decisionTitle: (id: string) => string | undefined;
}

const KEY_DIRECTION: Record<string, Direction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};
const STEP_MS = 2200;
const ZOOM_STEP = 1.2;

/** Nivel inicial: contenedores si existe (el más informativo), si no el primero disponible. */
const initialLevel = (levels: readonly ArchitectureLevel[]): ArchitectureLevel =>
  levels.includes('containers') ? 'containers' : (levels[0] ?? 'context');

/**
 * RONP Architecture Explorer (§13–§18). Diagrama React + SVG calculado a partir de los datos:
 * niveles (contexto, contenedores, componentes), expansión de contenedores, selección con
 * resaltado de conexiones, zoom, desplazamiento, centrado, ajuste, panel de detalle, versión en
 * texto equivalente y recorridos de flujos. Se carga aparte (code splitting) solo en los casos de
 * estudio que tienen arquitectura.
 */
export default function ArchitectureExplorer({
  architectures,
  technologyName,
  decisionTitle,
}: ArchitectureExplorerProps) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const uid = useId().replace(/:/g, '');

  const [modelId, setModelId] = useState(architectures[0]?.id ?? '');
  const model = architectures.find((a) => a.id === modelId) ?? architectures[0];
  const levels = useMemo(() => (model ? availableLevels(model) : []), [model]);
  const [level, setLevel] = useState<ArchitectureLevel>(() => initialLevel(levels));
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(
    () => new Set(model ? expandableContainers(model) : []),
  );
  const [includePlanned, setIncludePlanned] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [mode, setMode] = useState<'diagram' | 'text'>('diagram');
  const [scale, setScale] = useState(1);
  const [flowId, setFlowId] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const viewport = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef(new Map<string, HTMLButtonElement>());
  /** Desplazamiento a aplicar cuando cambie la escala (zoom alrededor de un punto). */
  const pendingScroll = useRef<{ left: number; top: number } | null>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number; id: number } | null>(null);
  const panelTitleId = `${uid}-panel-title`;

  const [viewportSize, setViewportSize] = useState({ w: 0, h: 0 });
  // Dos orientaciones posibles; se usa la que se lee mejor en el visor (más escala al ajustar).
  const horizontal = useMemo(
    () => (model ? computeGraph(model, { level, expanded, includePlanned, direction: 'LR' }) : null),
    [model, level, expanded, includePlanned],
  );
  const vertical = useMemo(
    () => (model ? computeGraph(model, { level, expanded, includePlanned, direction: 'TB' }) : null),
    [model, level, expanded, includePlanned],
  );
  const fitScale = (g: GraphLayout) => Math.min(viewportSize.w / g.width, viewportSize.h / g.height, 1.1);
  const layout: GraphLayout | null =
    horizontal && vertical && viewportSize.w > 0 && fitScale(vertical) > fitScale(horizontal) * 1.15
      ? vertical
      : horizontal;

  /* ── Geometría del visor ───────────────────────────────────────────────────────────── */

  // Tamaño del visor en estado (no se leen refs durante el render).
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const measure = () => {
      setViewportSize((prev) =>
        prev.w === el.clientWidth && prev.h === el.clientHeight
          ? prev
          : { w: el.clientWidth, h: el.clientHeight },
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [mode]);

  const stageOffset = useCallback(
    (s: number) =>
      layout
        ? {
            left: Math.max(0, (viewportSize.w - layout.width * s) / 2),
            top: Math.max(0, (viewportSize.h - layout.height * s) / 2),
          }
        : { left: 0, top: 0 },
    [layout, viewportSize],
  );

  const fit = useCallback(() => {
    if (!layout || viewportSize.w === 0) return;
    const next = fitTransform(viewportSize.w, viewportSize.h, layout.width, layout.height);
    pendingScroll.current = { left: 0, top: 0 };
    setScale(next.scale);
  }, [layout, viewportSize]);

  /** Zoom manteniendo fijo un punto del visor (el centro, o el cursor con Ctrl + rueda). */
  const zoomTo = useCallback(
    (target: number, anchor?: { x: number; y: number }) => {
      const el = viewport.current;
      if (!el) return;
      const next = clampScale(target);
      const ax = anchor?.x ?? el.clientWidth / 2;
      const ay = anchor?.y ?? el.clientHeight / 2;
      const before = stageOffset(scale);
      const after = stageOffset(next);
      const contentX = (el.scrollLeft + ax - before.left) / scale;
      const contentY = (el.scrollTop + ay - before.top) / scale;
      pendingScroll.current = {
        left: contentX * next + after.left - ax,
        top: contentY * next + after.top - ay,
      };
      setScale(next);
    },
    [scale, stageOffset],
  );

  const centerOnNode = useCallback(
    (id: string | null) => {
      const el = viewport.current;
      const box = layout?.nodes.find((n) => n.node.id === id) ?? layout?.groups.find((g) => g.node.id === id);
      if (!el || !box) return;
      const off = stageOffset(scale);
      const left = off.left + (box.x + box.w / 2) * scale - el.clientWidth / 2;
      const top = off.top + (box.y + box.h / 2) * scale - el.clientHeight / 2;
      // Navegadores antiguos (y jsdom) sin scrollTo en elementos: posición directa.
      if (typeof el.scrollTo === 'function')
        el.scrollTo({ left, top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      else {
        el.scrollLeft = left;
        el.scrollTop = top;
      }
    },
    [layout, scale, stageOffset],
  );

  // Cada cambio de nivel, versión, expansión o filtro reajusta la vista al contenido.
  // (un cambio de tamaño del visor no reajusta: se respeta el zoom elegido).
  const needsFit = useRef(true);
  useLayoutEffect(() => {
    needsFit.current = true;
  }, [layout, mode]);
  useLayoutEffect(() => {
    if (mode !== 'diagram' || !needsFit.current || viewportSize.w === 0) return;
    needsFit.current = false;
    fit();
  }, [fit, mode, viewportSize.w]);

  useLayoutEffect(() => {
    const el = viewport.current;
    const target = pendingScroll.current;
    if (!el || !target) return;
    pendingScroll.current = null;
    el.scrollLeft = target.left;
    el.scrollTop = target.top;
  }, [scale, layout]);

  // Ctrl/⌘ + rueda: zoom (la rueda sola desplaza la página como siempre: sin secuestro).
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomTo(scale * Math.exp(-event.deltaY * 0.002), {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [scale, zoomTo, mode]);

  /* ── Flujos ───────────────────────────────────────────────────────────────────────── */

  const flow = model?.flows.find((f) => f.id === flowId);
  const total = flow?.steps.length ?? 0;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setStep((s) => {
        if (s + 1 >= total) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, STEP_MS);
    // Con la pestaña oculta el recorrido se pausa (no avanza sin que nadie lo vea).
    const onVisibility = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [playing, total]);

  const chooseFlow = (id: string) => {
    const next = model?.flows.find((f) => f.id === id);
    if (!model || !next) return;
    setFlowId(id);
    setStep(0);
    setPlaying(false);
    setSelectedId(null);
    setMode('diagram');
    setLevel(next.level);
    if (next.level === 'components') {
      const parents = next.steps.flatMap((s) => {
        const parent = model.nodes.find((n) => n.id === s.nodeId)?.parentId;
        return parent ? [parent] : [];
      });
      setExpanded((prev) => new Set([...prev, ...parents]));
    }
    const ids = new Set(next.steps.map((s) => s.nodeId));
    if (model.nodes.some((n) => ids.has(n.id) && NOT_BUILT.has(n.implementationStatus)))
      setIncludePlanned(true);
  };

  const exitFlow = () => {
    setFlowId(null);
    setPlaying(false);
    setStep(0);
  };

  /* ── Selección y resaltado ────────────────────────────────────────────────────────── */

  const visibleIds = useMemo(() => new Set(layout?.nodes.map((n) => n.node.id) ?? []), [layout]);
  const focus = hoverId ?? (selectedId && visibleIds.has(selectedId) ? selectedId : null);
  const litEdges = useMemo(
    () => new Set(layout && focus ? edgesOf(layout, focus).map((e) => e.id) : []),
    [layout, focus],
  );
  const litNodes = useMemo(() => {
    const set = new Set<string>();
    if (!layout || !focus) return set;
    set.add(focus);
    for (const e of edgesOf(layout, focus)) {
      set.add(e.sourceId);
      set.add(e.targetId);
    }
    return set;
  }, [layout, focus]);

  const flowState = useMemo(() => {
    if (!flow || !layout) return null;
    const nodes = new Set(flow.steps.slice(0, step + 1).map((s) => s.nodeId));
    const edges = new Map<string, 'forward' | 'reverse'>();
    let current: { id: string; dir: 'forward' | 'reverse' } | null = null;
    flow.steps.forEach((s, i) => {
      if (i === 0 || i > step || s.edgeId === undefined) return;
      const placed = layout.edges.find((e) => e.edges.some((x) => x.id === s.edgeId));
      if (!placed) return;
      const dir = placed.targetId === s.nodeId ? 'forward' : 'reverse';
      edges.set(placed.id, dir);
      if (i === step) current = { id: placed.id, dir };
    });
    return {
      nodes,
      edges,
      current: current as { id: string; dir: 'forward' | 'reverse' } | null,
      node: flow.steps[step]?.nodeId,
    };
  }, [flow, layout, step]);

  // Cada paso del recorrido lleva su componente al centro del visor (el diagrama acompaña).
  const flowNode = flowState?.node;
  useEffect(() => {
    if (flowNode === undefined) return;
    const frame = requestAnimationFrame(() => {
      centerOnNode(flowNode);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
    // Solo al cambiar de paso: el zoom del usuario no debe recentrar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowNode, flowId, layout]);

  const select = (id: string | null) => {
    setSelectedId(id);
    if (id) setFocusId(id);
  };

  const selectFromPanel = (id: string) => {
    if (!model) return;
    const node = model.nodes.find((n) => n.id === id);
    if (!node) return;
    // Si no se ve en el nivel actual, se va al nivel donde aparece (y se abre su contenedor).
    if (!node.levels.includes(level)) {
      const target = node.levels.includes('containers') ? 'containers' : (node.levels[0] ?? level);
      setLevel(target);
    }
    if (node.parentId && level === 'components')
      setExpanded((prev) => new Set([...prev, node.parentId ?? '']));
    select(id);
    requestAnimationFrame(() => {
      centerOnNode(id);
      nodeRefs.current.get(id)?.focus({ preventScroll: true });
    });
  };

  const drillDown = (id: string) => {
    setLevel('components');
    setExpanded(new Set([id]));
    setSelectedId(null);
    setFocusId(null);
  };

  const drillUp = (parentId: string) => {
    setLevel('containers');
    select(parentId);
  };

  const toggleGroup = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const changeLevel = (next: ArchitectureLevel) => {
    setLevel(next);
    if (next === 'components' && model) setExpanded(new Set(expandableContainers(model)));
  };

  const rovingId = focusId && visibleIds.has(focusId) ? focusId : (layout?.nodes[0]?.node.id ?? null);

  const onViewportKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && (selectedId || flowId)) {
      event.preventDefault();
      if (selectedId) select(null);
      else exitFlow();
      return;
    }
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomTo(scale * ZOOM_STEP);
    } else if (event.key === '-') {
      event.preventDefault();
      zoomTo(scale / ZOOM_STEP);
    } else if (event.key === '0') {
      event.preventDefault();
      fit();
    }
  };

  const onNodeKey = (event: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const direction = KEY_DIRECTION[event.key];
    if (!direction || !layout) return;
    event.preventDefault();
    const next = nearestInDirection(layout, id, direction);
    if (!next) return;
    setFocusId(next);
    const el = nodeRefs.current.get(next);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  /* ── Arrastre con el ratón (el tacto usa el desplazamiento nativo) ────────────────── */

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    if (!el || event.pointerType !== 'mouse' || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button, a')) return;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      left: el.scrollLeft,
      top: el.scrollTop,
      id: event.pointerId,
    };
    el.setPointerCapture(event.pointerId);
    el.dataset.dragging = '';
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    const d = drag.current;
    if (!el || d?.id !== event.pointerId) return;
    el.scrollLeft = d.left - (event.clientX - d.x);
    el.scrollTop = d.top - (event.clientY - d.y);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const el = viewport.current;
    if (!el || drag.current?.id !== event.pointerId) return;
    drag.current = null;
    el.releasePointerCapture(event.pointerId);
    delete el.dataset.dragging;
  };

  // Acciones de los nodos con identidad estable (los nodos memorizados no se repintan por ellas);
  // leen el estado más reciente a través de una referencia actualizada después de cada render.
  const latest = useRef({ selectedId, onNodeKey, toggleGroup, select });
  useLayoutEffect(() => {
    latest.current = { selectedId, onNodeKey, toggleGroup, select };
  });
  const nodeActions = useMemo<GraphNodeActions>(
    () => ({
      register: (id, el) => {
        if (el) nodeRefs.current.set(id, el);
        else nodeRefs.current.delete(id);
      },
      toggleSelect: (id) => {
        latest.current.select(latest.current.selectedId === id ? null : id);
      },
      focus: (id) => {
        setFocusId(id);
      },
      keyDown: (event, id) => {
        latest.current.onNodeKey(event, id);
      },
      hover: (id) => {
        setHoverId(id);
      },
      expand: (id) => {
        latest.current.toggleGroup(id);
      },
    }),
    [],
  );

  // Etiquetas de las conexiones encendidas, desplazadas si se superponen (cálculo aproximado).
  const edgeLabels: { id: string; text: string; x: number; y: number }[] = [];
  for (const e of layout?.edges ?? []) {
    if (!litEdges.has(e.id) && flowState?.current?.id !== e.id) continue;
    const first = e.edges[0];
    const text = e.aggregated
      ? format(c.aggregated, { n: e.edges.length })
      : (first?.protocol ?? (first ? c.relationship[first.relationship] : ''));
    const width = text.length * 6.6 + 18;
    let y = e.labelY;
    for (let tries = 0; tries < 6; tries++) {
      const clash = edgeLabels.find(
        (l) => Math.abs(l.x - e.labelX) < (width + l.text.length * 6.6 + 18) / 2 && Math.abs(l.y - y) < 22,
      );
      if (!clash) break;
      y = clash.y + (tries % 2 === 0 ? 24 : -24);
    }
    edgeLabels.push({ id: e.id, text, x: e.labelX, y });
  }

  if (!model || !layout) return null;
  const selectedNode = selectedId ? model.nodes.find((n) => n.id === selectedId) : undefined;
  const offset = stageOffset(scale);

  return (
    <div className={styles.explorer} data-mode={mode}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarGroup}>
          {architectures.length > 1 && (
            <label className={styles.version}>
              <span>{c.archVersion}</span>
              <select
                value={model.id}
                onChange={(event) => {
                  setModelId(event.target.value);
                  setSelectedId(null);
                  exitFlow();
                }}
              >
                {architectures.map((a) => (
                  <option key={a.id} value={a.id}>
                    {tr(a.name)} · {c.archStage[a.stage]}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className={styles.segmented} role="group" aria-label={c.archLevels}>
            {levels.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={level === l}
                title={c.levelHint[l]}
                onClick={() => {
                  changeLevel(l);
                }}
              >
                {c.level[l]}
              </button>
            ))}
          </div>
          <div className={styles.segmented} role="group" aria-label={c.viewMode}>
            {(['diagram', 'text'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={mode === m}
                onClick={() => {
                  setMode(m);
                }}
              >
                {m === 'diagram' ? c.viewDiagram : c.viewText}
              </button>
            ))}
          </div>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={includePlanned}
              onChange={(event) => {
                setIncludePlanned(event.target.checked);
              }}
            />
            <span>{c.includePlanned}</span>
          </label>
        </div>
        {mode === 'diagram' && (
          <div
            className={styles.toolbarGroup}
            role="group"
            aria-label={format(c.zoomLevel, { n: Math.round(scale * 100) })}
          >
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => {
                zoomTo(scale / ZOOM_STEP);
              }}
              aria-label={c.zoomOut}
            >
              <Minus aria-hidden="true" focusable="false" />
            </button>
            <span className={styles.zoomValue} aria-hidden="true">
              {Math.round(scale * 100)} %
            </span>
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => {
                zoomTo(scale * ZOOM_STEP);
              }}
              aria-label={c.zoomIn}
            >
              <Plus aria-hidden="true" focusable="false" />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              onClick={fit}
              aria-label={c.fit}
              title={c.fit}
            >
              <Maximize aria-hidden="true" focusable="false" />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => {
                centerOnNode(selectedId);
              }}
              disabled={!selectedId || !visibleIds.has(selectedId)}
              aria-label={c.center}
              title={c.center}
            >
              <ScanSearch aria-hidden="true" focusable="false" />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              onClick={() => {
                select(null);
                exitFlow();
                setIncludePlanned(true);
                changeLevel(initialLevel(levels));
                fit();
              }}
              aria-label={c.reset}
              title={c.reset}
            >
              <RotateCcw aria-hidden="true" focusable="false" />
            </button>
          </div>
        )}
      </div>
      <p className={styles.levelHint}>
        <span className={styles.stage}>{c.archStage[model.stage]}</span>
        {model.asOf && <span> · {format(c.archAsOf, { date: model.asOf })}</span>}
        <span> · {c.levelHint[level]}</span>
      </p>

      <div className={styles.workspace}>
        {mode === 'diagram' ? (
          <div className={styles.diagramColumn}>
            <div
              ref={viewport}
              className={styles.viewport}
              role="group"
              aria-label={format(c.diagramLabel, { level: c.level[level].toLocaleLowerCase() })}
              aria-describedby={`${uid}-help`}
              onKeyDown={onViewportKey}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              data-focus={focus ? '' : undefined}
              data-flow={flowState ? '' : undefined}
            >
              <div
                className={styles.sizer}
                style={{
                  width: Math.max(layout.width * scale + offset.left * 2, 1),
                  height: Math.max(layout.height * scale + offset.top * 2, 1),
                }}
              >
                <div
                  key={`${model.id}-${level}`}
                  className={styles.stage2}
                  style={{
                    width: layout.width,
                    height: layout.height,
                    transform: `translate(${String(offset.left)}px, ${String(offset.top)}px) scale(${String(scale)})`,
                  }}
                >
                  <svg
                    className={styles.edges}
                    width={layout.width}
                    height={layout.height}
                    aria-hidden="true"
                    focusable="false"
                  >
                    <defs>
                      {(['base', 'lit', 'planned'] as const).map((kind) => (
                        <marker
                          key={kind}
                          id={`${uid}-arrow-${kind}`}
                          viewBox="0 0 10 10"
                          refX="9"
                          refY="5"
                          markerWidth="7"
                          markerHeight="7"
                          orient="auto-start-reverse"
                        >
                          <path d="M0 1 L9 5 L0 9 z" className={styles.arrow} data-kind={kind} />
                        </marker>
                      ))}
                    </defs>
                    {layout.edges.map((e) => {
                      const lit = litEdges.has(e.id);
                      const inFlow = flowState?.edges.has(e.id) ?? false;
                      const dim = (focus !== null && !lit) || (flowState !== null && !inFlow);
                      return (
                        <path
                          key={e.id}
                          d={e.path}
                          className={styles.edge}
                          data-planned={e.planned || undefined}
                          data-aggregated={e.aggregated || undefined}
                          data-lit={lit || inFlow || undefined}
                          data-dim={dim || undefined}
                          markerEnd={`url(#${uid}-arrow-${lit || inFlow ? 'lit' : e.planned ? 'planned' : 'base'})`}
                        />
                      );
                    })}
                    {flowState?.current &&
                      (() => {
                        const current = layout.edges.find((e) => e.id === flowState.current?.id);
                        return current ? (
                          <path
                            key={`pulse-${current.id}-${String(step)}`}
                            d={current.path}
                            className={styles.pulse}
                            data-direction={flowState.current.dir}
                            pathLength={100}
                          />
                        ) : null;
                      })()}
                  </svg>

                  {layout.groups.map((g) => {
                    const Icon = NODE_ICONS[g.node.nodeType];
                    return (
                      <div
                        key={g.node.id}
                        className={styles.group}
                        style={{
                          transform: `translate(${String(g.x)}px, ${String(g.y)}px)`,
                          width: g.w,
                          height: g.h,
                        }}
                        data-tone={statusTone(g.node.implementationStatus)}
                      >
                        <div className={styles.groupHead}>
                          <Icon aria-hidden="true" focusable="false" />
                          <span className={styles.groupName}>{tr(g.node.name)}</span>
                          <span className={styles.groupType}>{c.nodeType[g.node.nodeType]}</span>
                          <button
                            type="button"
                            className={styles.groupToggle}
                            aria-expanded="true"
                            aria-label={format(c.collapse, { name: tr(g.node.name) })}
                            onClick={() => {
                              toggleGroup(g.node.id);
                            }}
                          >
                            <ChevronDown aria-hidden="true" focusable="false" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {edgeLabels.map((label) => (
                    <span
                      key={`label-${label.id}`}
                      className={styles.edgeLabel}
                      style={{
                        transform: `translate(${String(label.x)}px, ${String(label.y)}px) translate(-50%, -50%)`,
                      }}
                      aria-hidden="true"
                    >
                      {label.text}
                    </span>
                  ))}

                  {layout.nodes.map((n) => {
                    const id = n.node.id;
                    const related = litNodes.has(id);
                    const inFlow = flowState?.nodes.has(id) ?? false;
                    return (
                      <GraphNode
                        key={id}
                        placed={n}
                        selected={selectedId === id}
                        related={focus !== null && related}
                        dim={(focus !== null && !related) || (flowState !== null && !inFlow)}
                        current={flowState?.node === id}
                        tabbable={rovingId === id}
                        canExpand={level === 'components' && n.hiddenChildren > 0}
                        actions={nodeActions}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
            <p id={`${uid}-help`} className={styles.help}>
              {c.diagramHelp}
            </p>
            <ul className={styles.legend} aria-label={c.legendTitle}>
              <li data-kind="built">{c.legendBuilt}</li>
              <li data-kind="planned">{c.legendPlanned}</li>
              <li data-kind="lit">{c.legendSelected}</li>
            </ul>
          </div>
        ) : (
          <ArchitectureTextView
            layout={layout}
            level={level}
            onSelect={(id) => {
              select(id);
            }}
          />
        )}
        <aside className={styles.panel} aria-labelledby={panelTitleId} aria-live="polite">
          <ArchitectureDetailPanel
            model={model}
            node={selectedNode}
            level={level}
            technologyName={technologyName}
            decisionTitle={decisionTitle}
            onSelect={selectFromPanel}
            onClose={() => {
              const previous = selectedId;
              select(null);
              if (previous) nodeRefs.current.get(previous)?.focus({ preventScroll: true });
            }}
            onDrillDown={drillDown}
            onDrillUp={drillUp}
            titleId={panelTitleId}
          />
        </aside>
      </div>

      {model.flows.length > 0 && (
        <DataFlowExplorer
          flows={model.flows}
          activeId={flowId}
          step={step}
          playing={playing}
          onChoose={chooseFlow}
          onStep={(n) => {
            setPlaying(false);
            setStep(Math.max(0, Math.min(total - 1, n)));
          }}
          onPlay={(value) => {
            if (value && step >= total - 1) setStep(0);
            setPlaying(value);
          }}
          onExit={exitFlow}
        />
      )}
    </div>
  );
}
