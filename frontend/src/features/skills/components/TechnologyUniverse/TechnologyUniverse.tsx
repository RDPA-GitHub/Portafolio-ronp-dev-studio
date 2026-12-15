import { ChevronsDownUp, ChevronsUpDown, Maximize, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Isotipo } from '../../../../components/brand/Isotipo';
import { IconButton } from '../../../../components/ui/IconButton/IconButton';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { prefersReducedMotion } from '../../../../utils/motion';
import {
  CategoryGlyph,
  TechnologyGlyph,
} from '../../../technology/components/TechnologyGlyph/TechnologyGlyph';
import type {
  TechnologyCatalog,
  TechnologyCategoryId,
  TechnologyRelationshipType,
  TechnologyView,
} from '../../../technology/types/technology.types';
import type { Selection } from '../../lib/explorerState';
import {
  buildGraph,
  categoryKey,
  techKey,
  type TechnologyGraphEdge,
  type TechnologyGraphNode,
} from '../../lib/graph';
import {
  boundsOf,
  clampViewport,
  COMPACT_LAYOUT,
  computeLayout,
  CORE_ID,
  DESKTOP_LAYOUT,
  fitViewport,
  zoomAt,
  type Point,
  type Viewport,
} from '../../lib/layout';
import { RELATION_DASH } from '../ConnectionLegend/relationStyles';
import styles from './TechnologyUniverse.module.css';

export interface FocusRequest {
  /** Clave del nodo (`tech:<id>` o `category:<id>`) que debe quedar a la vista. */
  readonly key: string;
  readonly nonce: number;
}

interface Props {
  readonly catalog: TechnologyCatalog;
  readonly results: readonly TechnologyView[];
  readonly expanded: ReadonlySet<TechnologyCategoryId>;
  readonly selection: Selection | null;
  readonly relationTypes: readonly TechnologyRelationshipType[];
  readonly focusRequest: FocusRequest | null;
  readonly onSelect: (selection: Selection) => void;
  readonly onToggleCategory: (id: TechnologyCategoryId) => void;
  readonly onExpandAll: () => void;
  readonly onCollapseAll: () => void;
}

const DURATION = 420;
const LABEL_MARGIN = 72;
const PAN_STEP = 64;

const ease = (t: number) => 1 - (1 - t) ** 3;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Escala visual de los nodos: siguen al zoom, pero con un mínimo para que las etiquetas se lean. */
const nodeScale = (scale: number) => Math.min(1.15, Math.max(0.74, scale));

/**
 * RONP Technology Universe (§11–§13): núcleo, especialidades y tecnologías en un plano con zoom y
 * desplazamiento. Motor propio con React + SVG + HTML (sin dependencias): los nodos son botones
 * reales (teclado, lector de pantalla, foco visible) y las conexiones, trazos SVG.
 *
 * - Rueda: desplaza la PÁGINA; con Ctrl o ⌘ acerca/aleja (§13, no secuestra el scroll).
 * - Ratón o lápiz: arrastrar desplaza el mapa. Táctil: un dedo en horizontal desplaza el mapa
 *   (en vertical sigue la página: touch-action pan-y); dos dedos acercan o alejan.
 * - Teclado: Tab recorre los nodos; +/−, flechas y 0 dentro del mapa.
 * - Transiciones con requestAnimationFrame solo mientras dura el cambio; sin movimiento con
 *   «reducir movimiento». Las animaciones ambientales se pausan fuera de pantalla.
 */
export function TechnologyUniverse({
  catalog,
  results,
  expanded,
  selection,
  relationTypes,
  focusRequest,
  onSelect,
  onToggleCategory,
  onExpandAll,
  onCollapseAll,
}: Props) {
  const { t } = useI18n();
  const instructionsId = useId();
  const markerId = `arrow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const stage = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLDivElement>(null);
  useSceneActivity(section);

  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const compact = (size?.width ?? 1000) < 700;
  const params = compact ? COMPACT_LAYOUT : DESKTOP_LAYOUT;

  const graph = useMemo(
    () => buildGraph(catalog, results, expanded, relationTypes),
    [catalog, results, expanded, relationTypes],
  );
  const target = useMemo(
    () =>
      computeLayout(
        {
          categories: graph.sectors,
          expanded: new Set(graph.sectors.filter((s) => s.technologyIds.length > 0).map((s) => s.id)),
        },
        params,
      ),
    [graph.sectors, params],
  );

  const parents = useMemo(
    () =>
      new Map<string, string>(
        graph.nodes.flatMap((n) =>
          n.kind === 'technology' ? [[n.key, categoryKey(n.categoryId)] as const] : [],
        ),
      ),
    [graph.nodes],
  );

  /* ── Posiciones y encuadre animados ─────────────────────────────────────────────────── */
  const [positions, setPositions] = useState<ReadonlyMap<string, Point>>(target);
  const [viewport, setViewport] = useState<Viewport>({ scale: 1, x: 0, y: 0 });
  // Último valor pintado (origen de la próxima transición) y datos vigentes para los callbacks.
  const live = useRef({ positions: target, viewport, target, parents, size, fitted: false });
  useLayoutEffect(() => {
    live.current.positions = positions;
    live.current.viewport = viewport;
    live.current.target = target;
    live.current.parents = parents;
    live.current.size = size;
  });
  const frame = useRef(0);

  /** Transición (rAF, solo mientras dura) hacia nuevas posiciones y/o encuadre. Siempre asíncrona. */
  const animateTo = useCallback(
    (nextPositions: ReadonlyMap<string, Point> | null, nextViewport: Viewport | null) => {
      cancelAnimationFrame(frame.current);
      const fromP = live.current.positions;
      const fromV = live.current.viewport;
      const parentsNow = live.current.parents;
      const duration = prefersReducedMotion() ? 0 : DURATION;
      let start = -1;
      const step = (now: number) => {
        if (start < 0) start = now;
        const k = duration === 0 ? 1 : ease(Math.min(1, (now - start) / duration));
        if (nextPositions) {
          const p = new Map<string, Point>();
          for (const [key, to] of nextPositions) {
            // Un nodo nuevo nace en su especialidad y se despliega hacia afuera.
            const from = fromP.get(key) ?? fromP.get(parentsNow.get(key) ?? CORE_ID) ?? to;
            p.set(key, { x: lerp(from.x, to.x, k), y: lerp(from.y, to.y, k) });
          }
          setPositions(p);
        }
        if (nextViewport)
          setViewport({
            scale: lerp(fromV.scale, nextViewport.scale, k),
            x: lerp(fromV.x, nextViewport.x, k),
            y: lerp(fromV.y, nextViewport.y, k),
          });
        if (k < 1) frame.current = requestAnimationFrame(step);
      };
      frame.current = requestAnimationFrame(step);
    },
    [],
  );

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
    },
    [],
  );

  const fitTo = useCallback(
    (
      keys: Iterable<string> | null,
      points: ReadonlyMap<string, Point>,
      area: { width: number; height: number } | null,
      maxScale?: number,
    ) => {
      if (!area) return null;
      const chosen = keys ? [...keys].flatMap((k) => points.get(k) ?? []) : [...points.values()];
      return fitViewport(boundsOf(chosen), area.width, area.height, LABEL_MARGIN, maxScale);
    },
    [],
  );

  /* ── Tamaño del área: al medir (y al cambiar), todo a la vista ──────────────────────── */
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    const measure = () => {
      const rect = element.getBoundingClientRect();
      const prev = live.current.size;
      if (prev && Math.abs(prev.width - rect.width) < 1 && Math.abs(prev.height - rect.height) < 1) return;
      const area = { width: rect.width, height: rect.height };
      live.current.size = area;
      setSize(area);
      const v = fitTo(null, live.current.target, area);
      if (!live.current.fitted) {
        live.current.fitted = true;
        setPositions(live.current.target);
      }
      if (v) setViewport(v);
    };
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(measure);
      observer.observe(element);
      return () => {
        observer.disconnect();
      };
    }
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', measure);
    };
  }, [fitTo]);

  // Cambio de disposición (expandir, contraer, filtrar): transición de los nodos y reencuadre.
  const lastToggled = useRef<TechnologyCategoryId | null>(null);
  const previousTarget = useRef(target);
  useEffect(() => {
    if (previousTarget.current === target) return;
    previousTarget.current = target;
    if (!live.current.fitted) return;
    const toggled = lastToggled.current;
    lastToggled.current = null;
    const sector = toggled ? graph.sectors.find((x) => x.id === toggled) : undefined;
    // Se encuadra lo recién desplegado; si no, todas las tecnologías visibles (búsqueda, filtros).
    const shown =
      sector && sector.technologyIds.length > 0
        ? [sector]
        : graph.sectors.filter((x) => x.technologyIds.length > 0);
    const keys =
      shown.length > 0 ? shown.flatMap((x) => [categoryKey(x.id), ...x.technologyIds.map(techKey)]) : null;
    animateTo(target, fitTo(keys, target, live.current.size, keys ? 1.1 : undefined));
  }, [target, graph.sectors, animateTo, fitTo]);

  // Navegar a un nodo pedido desde fuera (búsqueda, cuadrícula, panel).
  const ready = size !== null;
  useEffect(() => {
    if (!focusRequest || !ready) return;
    const point = live.current.target.get(focusRequest.key);
    if (!point) return;
    const scale = Math.max(live.current.viewport.scale, 0.9);
    animateTo(null, { scale, x: -point.x * scale, y: -point.y * scale });
    const id = window.setTimeout(
      () => {
        stage.current
          ?.querySelector<HTMLElement>(`[data-node="${CSS.escape(focusRequest.key)}"]`)
          ?.focus({ preventScroll: true });
      },
      prefersReducedMotion() ? 0 : DURATION,
    );
    return () => {
      window.clearTimeout(id);
    };
  }, [focusRequest, ready, animateTo]);

  /* ── Controles ─────────────────────────────────────────────────────────────────────── */
  const bounds = useMemo(() => boundsOf(target.values()), [target]);
  const setClamped = useCallback(
    (v: Viewport, animate: boolean) => {
      const clamped = size ? clampViewport(v, bounds, size.width, size.height) : v;
      if (animate) animateTo(null, clamped);
      else {
        cancelAnimationFrame(frame.current);
        setViewport(clamped);
      }
    },
    [animateTo, bounds, size],
  );
  const zoomBy = (factor: number) => {
    setClamped(zoomAt(live.current.viewport, factor), true);
  };
  const fitAll = () => {
    const v = fitTo(null, target, size);
    if (v) animateTo(null, v);
  };
  const reset = () => {
    const v = fitTo(null, target, size);
    if (v) animateTo(null, { scale: Math.min(1, v.scale), x: 0, y: 0 });
  };

  /* ── Puntero: arrastre y pellizco ──────────────────────────────────────────────────── */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; moved: boolean; pinch: number | null }>({
    x: 0,
    y: 0,
    moved: false,
    pinch: null,
  });

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    drag.current = { x: event.clientX, y: event.clientY, moved: false, pinch: null };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      if (a && b) drag.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const rect = stage.current?.getBoundingClientRect();
    if (pointers.current.size === 2 && drag.current.pinch !== null && rect) {
      const [a, b] = [...pointers.current.values()];
      if (!a || !b) return;
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = {
        x: (a.x + b.x) / 2 - rect.left - rect.width / 2,
        y: (a.y + b.y) / 2 - rect.top - rect.height / 2,
      };
      setClamped(zoomAt(live.current.viewport, distance / drag.current.pinch, mid.x, mid.y), false);
      drag.current.pinch = distance;
      drag.current.moved = true;
      return;
    }
    const dx = event.clientX - previous.x;
    const dy = event.clientY - previous.y;
    if (!drag.current.moved && Math.hypot(event.clientX - drag.current.x, event.clientY - drag.current.y) < 5)
      return;
    if (!drag.current.moved) {
      drag.current.moved = true;
      stage.current?.setPointerCapture(event.pointerId);
    }
    const v = live.current.viewport;
    setClamped({ scale: v.scale, x: v.x + dx, y: v.y + dy }, false);
  };
  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) drag.current.pinch = null;
  };
  // Tras un arrastre, el clic que lo cierra no selecciona nada.
  const onClickCapture = (event: ReactMouseEvent) => {
    if (drag.current.moved) {
      event.stopPropagation();
      event.preventDefault();
      drag.current.moved = false;
    }
  };

  // Rueda: solo con Ctrl/⌘ (listener no pasivo para poder evitar el zoom del navegador).
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      const rect = element.getBoundingClientRect();
      const factor = Math.exp(-event.deltaY * 0.0018);
      setClamped(
        zoomAt(
          live.current.viewport,
          factor,
          event.clientX - rect.left - rect.width / 2,
          event.clientY - rect.top - rect.height / 2,
        ),
        false,
      );
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
    };
  }, [setClamped]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const v = live.current.viewport;
    const keys: Record<string, () => void> = {
      '+': () => {
        zoomBy(1.25);
      },
      '=': () => {
        zoomBy(1.25);
      },
      '-': () => {
        zoomBy(0.8);
      },
      '0': fitAll,
      ArrowLeft: () => {
        setClamped({ ...v, x: v.x + PAN_STEP }, true);
      },
      ArrowRight: () => {
        setClamped({ ...v, x: v.x - PAN_STEP }, true);
      },
      ArrowUp: () => {
        setClamped({ ...v, y: v.y + PAN_STEP }, true);
      },
      ArrowDown: () => {
        setClamped({ ...v, y: v.y - PAN_STEP }, true);
      },
    };
    const action = keys[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };

  // Un nodo que recibe el foco del teclado fuera del área visible se trae al centro.
  const ensureVisible = (key: string) => {
    if (!size) return;
    const p = live.current.positions.get(key);
    if (!p) return;
    const v = live.current.viewport;
    const sx = p.x * v.scale + v.x;
    const sy = p.y * v.scale + v.y;
    const mx = size.width / 2 - LABEL_MARGIN;
    const my = size.height / 2 - LABEL_MARGIN / 2;
    if (Math.abs(sx) > mx || Math.abs(sy) > my)
      animateTo(null, { scale: v.scale, x: -p.x * v.scale, y: -p.y * v.scale });
  };

  /* ── Resaltado ─────────────────────────────────────────────────────────────────────── */
  const [hovered, setHovered] = useState<string | null>(null);
  const selectedKey = selection
    ? selection.kind === 'technology'
      ? techKey(selection.id)
      : categoryKey(selection.id)
    : null;
  // Resalta lo señalado; una especialidad seleccionada no atenúa el resto (solo una tecnología).
  const focusKey = hovered ?? (selection?.kind === 'technology' ? selectedKey : null);
  const lit = useMemo(() => {
    if (!focusKey || !positions.has(focusKey)) return null;
    return new Set([focusKey, ...(graph.neighbors.get(focusKey) ?? [])]);
  }, [focusKey, graph.neighbors, positions]);

  const scale = viewport.scale;
  const ns = nodeScale(scale);
  const width = size?.width ?? 0;
  const height = size?.height ?? 0;
  const at = (key: string) => {
    const p = positions.get(key);
    return p ? { x: p.x * scale + viewport.x + width / 2, y: p.y * scale + viewport.y + height / 2 } : null;
  };

  const radius = (key: string) => (key === CORE_ID ? 46 : key.startsWith('category:') ? 34 : 20) * ns;

  const edgeElement = (edge: TechnologyGraphEdge) => {
    const a = at(edge.source);
    const b = at(edge.target);
    if (!a || !b) return null;
    const isLit = lit
      ? lit.has(edge.source) && lit.has(edge.target) && (edge.source === focusKey || edge.target === focusKey)
      : false;
    if (edge.kind === 'structure')
      return (
        <line
          key={edge.key}
          className={styles.structure}
          data-lit={isLit || undefined}
          x1={a.x}
          y1={a.y}
          x2={b.x}
          y2={b.y}
        />
      );
    // Las conexiones agregadas (hacia una especialidad contraída) solo se ven al resaltar.
    if (edge.aggregated && !isLit) return null;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = Math.hypot(dx, dy) || 1;
    const ra = radius(edge.source);
    const rb = radius(edge.target) + (edge.directed ? 6 : 0);
    if (length <= ra + rb) return null;
    const x1 = a.x + (dx / length) * ra;
    const y1 = a.y + (dy / length) * ra;
    const x2 = b.x - (dx / length) * rb;
    const y2 = b.y - (dy / length) * rb;
    // Curva suave: las conexiones se distinguen de los radios estructurales.
    const bend = Math.min(48, length * 0.14);
    const cx = (x1 + x2) / 2 - (dy / length) * bend;
    const cy = (y1 + y2) / 2 + (dx / length) * bend;
    return (
      <path
        key={edge.key}
        className={styles.relation}
        data-lit={isLit || undefined}
        data-dim={lit !== null && !isLit ? true : undefined}
        data-type={edge.type}
        d={`M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`}
        strokeDasharray={RELATION_DASH[edge.type]}
        markerEnd={edge.directed ? `url(#${markerId})` : undefined}
      />
    );
  };

  const nodeElement = (node: TechnologyGraphNode) => {
    const p = at(node.key);
    if (!p) return null;
    const state = {
      'data-lit': (lit?.has(node.key) ?? false) || undefined,
      'data-dim': lit !== null && !lit.has(node.key) ? true : undefined,
      'data-selected': node.key === selectedKey || undefined,
    };
    const place = {
      transform: `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%) scale(${ns.toFixed(3)})`,
    };
    const hover = {
      onPointerEnter: () => {
        setHovered(node.key);
      },
      onPointerLeave: () => {
        setHovered((h) => (h === node.key ? null : h));
      },
      onFocus: () => {
        setHovered(node.key);
        ensureVisible(node.key);
      },
      onBlur: () => {
        setHovered((h) => (h === node.key ? null : h));
      },
    };
    if (node.kind === 'core')
      return (
        <div key={node.key} className={styles.core} style={place} {...state} aria-hidden="true">
          <span className={styles.halo} />
          <Isotipo height={40} />
          <span className={styles.coreLabel}>{t.skills.coreLabel}</span>
        </div>
      );
    if (node.kind === 'category') {
      const c = node.category;
      return (
        <button
          key={node.key}
          type="button"
          data-node={node.key}
          className={styles.category}
          style={{ ...place, '--node-color': `var(--color-category-${c.id})` } as CSSProperties}
          {...state}
          data-empty={node.count === 0 || undefined}
          aria-expanded={node.count > 0 ? node.expanded : undefined}
          aria-pressed={node.key === selectedKey}
          onClick={() => {
            onSelect({ kind: 'category', id: c.id });
            if (node.count > 0) {
              lastToggled.current = node.expanded ? null : c.id;
              onToggleCategory(c.id);
            }
          }}
          {...hover}
        >
          <span className={styles.categoryIcon}>
            <CategoryGlyph id={c.glyph} />
          </span>
          {/* Nombre accesible = texto visible + complemento oculto (WCAG 2.5.3). */}
          <span className={styles.categoryName}>{c.short}</span>
          <span className="visually-hidden">
            {c.name !== c.short ? `: ${c.name}` : ''}
            {format(t.skills.categoryCount, { n: node.count })}
          </span>
          {/* Conteo y +/− dibujados por CSS: decorativos, fuera del nombre accesible. */}
          <span
            className={styles.count}
            aria-hidden="true"
            data-count={node.count}
            data-toggle={node.count > 0 ? (node.expanded ? '−' : '+') : ''}
          />
        </button>
      );
    }
    const tech = node.technology;
    const category = catalog.categories.find((c) => c.id === node.categoryId);
    return (
      <button
        key={node.key}
        type="button"
        data-node={node.key}
        className={styles.tech}
        style={{ ...place, '--node-color': `var(--color-category-${node.categoryId})` } as CSSProperties}
        {...state}
        data-pending={tech.knowledge[0] === 'pendingValidation' || undefined}
        aria-pressed={node.key === selectedKey}
        onClick={() => {
          onSelect({ kind: 'technology', id: tech.id });
        }}
        {...hover}
      >
        <span className={styles.techIcon} style={{ '--glyph-size': '1.125rem' } as CSSProperties}>
          <TechnologyGlyph icon={tech.icon} className={styles.techSvg} />
        </span>
        <span className={styles.techName}>{tech.name}</span>
        <span className="visually-hidden">
          {format(t.skills.technologyNode, { category: category?.short ?? '' })}
        </span>
      </button>
    );
  };

  const relationEdges = graph.edges.filter((e) => e.kind === 'relationship');
  const structureEdges = graph.edges.filter((e) => e.kind === 'structure');

  return (
    <div ref={section} className={styles.universe}>
      <div className={styles.toolbar} role="toolbar" aria-label={t.skills.controlsLabel}>
        <IconButton
          label={t.skills.zoomIn}
          icon={<Plus aria-hidden="true" />}
          size="sm"
          onClick={() => {
            zoomBy(1.25);
          }}
        />
        <IconButton
          label={t.skills.zoomOut}
          icon={<Minus aria-hidden="true" />}
          size="sm"
          onClick={() => {
            zoomBy(0.8);
          }}
        />
        <span className={styles.zoom} aria-live="polite">
          {format(t.skills.zoomLevel, { n: Math.round(scale * 100) })}
        </span>
        <IconButton label={t.skills.fit} icon={<Maximize aria-hidden="true" />} size="sm" onClick={fitAll} />
        <IconButton
          label={t.skills.reset}
          icon={<RotateCcw aria-hidden="true" />}
          size="sm"
          onClick={reset}
        />
        <span className={styles.separator} aria-hidden="true" />
        <IconButton
          label={t.skills.expandAll}
          icon={<ChevronsUpDown aria-hidden="true" />}
          size="sm"
          onClick={onExpandAll}
        />
        <IconButton
          label={t.skills.collapseAll}
          icon={<ChevronsDownUp aria-hidden="true" />}
          size="sm"
          onClick={onCollapseAll}
        />
      </div>
      <p id={instructionsId} className="visually-hidden">
        {t.skills.universeInstructions}
      </p>
      <div
        ref={stage}
        className={styles.stage}
        role="group"
        aria-label={t.skills.universeLabel}
        aria-describedby={instructionsId}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
        onKeyDown={onKeyDown}
      >
        {size && (
          <>
            <svg className={styles.edges} width={width} height={height} aria-hidden="true" focusable="false">
              <defs>
                <marker
                  id={markerId}
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M0 0 L10 5 L0 10 z" className={styles.arrow} />
                </marker>
              </defs>
              <g>{structureEdges.map(edgeElement)}</g>
              <g data-has-lit={lit ? '' : undefined}>{relationEdges.map(edgeElement)}</g>
            </svg>
            <div className={styles.nodes}>{graph.nodes.map(nodeElement)}</div>
          </>
        )}
      </div>
      <p className={styles.hint}>{t.skills.mapHint}</p>
    </div>
  );
}
