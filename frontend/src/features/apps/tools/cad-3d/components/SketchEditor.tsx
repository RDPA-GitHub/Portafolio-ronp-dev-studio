import {
  Circle,
  Focus,
  Hexagon,
  LogOut,
  Magnet,
  MousePointer2,
  RectangleHorizontal,
  Spline,
  SquareMinus,
  SquarePlus,
  Trash,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { format } from '../../../../../i18n/config';
import { newShape, type Profile, type ShapeType, type SketchShape, type Vec2 } from '../lib/model';
import { contourBounds, shapeContour } from '../lib/sketch';
import { niceStep } from '../lib/viewer';
import type { CadTexts } from '../texts';
import { formatNumber } from '../lib/numbers';
import { NumberField, PanelSection } from './fields';
import styles from '../Cad3dApp.module.css';

type Tool = 'select' | ShapeType;

interface View {
  ox: number;
  oy: number;
  z: number;
}

interface Props {
  readonly tx: CadTexts;
  readonly name: string;
  readonly revolve: boolean;
  readonly profile: Profile;
  readonly selected: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly onChange: (profile: Profile, key: string) => void;
  readonly onExit: () => void;
}

const CURVE = { edge: 0.4, maxSeg: 96 };
const TOOL_ICONS = {
  select: MousePointer2,
  rect: RectangleHorizontal,
  circle: Circle,
  polygon: Hexagon,
  slot: Spline,
  poly: Spline,
} as const;

type Drag =
  | { kind: 'pan'; x: number; y: number; view: View }
  | { kind: 'move'; id: string; start: Vec2; shape: SketchShape }
  | { kind: 'handle'; id: string; handle: string; shape: SketchShape }
  | { kind: 'draw'; tool: ShapeType; start: Vec2; current: Vec2 };

export function SketchEditor({ tx, name, revolve, profile, selected, onSelect, onChange, onExit }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });
  const [view, setView] = useState<View>({ ox: 400, oy: 250, z: 4 });
  const [tool, setTool] = useState<Tool>('select');
  const [snap, setSnap] = useState(true);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [poly, setPoly] = useState<Vec2[]>([]);
  const [cursor, setCursor] = useState<Vec2 | null>(null);
  const fittedRef = useRef(false);

  const shapes = profile.shapes;
  const step = niceStep(24 / view.z);
  const snapV = (v: number) => (snap ? Math.round(v / (step / 2)) * (step / 2) : Math.round(v * 100) / 100);
  const toWorld = useCallback(
    (cx: number, cy: number): Vec2 => {
      const r = svg.current?.getBoundingClientRect();
      const x = cx - (r?.left ?? 0);
      const y = cy - (r?.top ?? 0);
      return [(x - view.ox) / view.z, -(y - view.oy) / view.z];
    },
    [view],
  );
  const sx = (x: number) => x * view.z + view.ox;
  const sy = (y: number) => -y * view.z + view.oy;

  const fit = useCallback(() => {
    const contours = shapes.map((s) => shapeContour(s, CURVE)).filter((c) => c.length);
    const b = contourBounds(revolve ? [...contours, [[0, 0]]] : contours) ?? {
      minX: -40,
      minY: -30,
      maxX: 40,
      maxY: 30,
    };
    const w = Math.max(b.maxX - b.minX, 20);
    const h = Math.max(b.maxY - b.minY, 20);
    const z = Math.min((size.w * 0.72) / w, (size.h * 0.72) / h, 40);
    setView({
      z,
      ox: size.w / 2 - ((b.minX + b.maxX) / 2) * z,
      oy: size.h / 2 + ((b.minY + b.maxY) / 2) * z,
    });
  }, [shapes, revolve, size]);

  useLayoutEffect(() => {
    const el = host.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth || 800, h: el.clientHeight || 500 });
    });
    ro.observe(el);
    setSize({ w: el.clientWidth || 800, h: el.clientHeight || 500 });
    return () => {
      ro.disconnect();
    };
  }, []);
  useEffect(() => {
    if (fittedRef.current) return;
    fittedRef.current = true;
    fit();
  }, [fit]);

  const update = (id: string, patch: Partial<SketchShape>, key: string) => {
    onChange({ shapes: shapes.map((s) => (s.id === id ? { ...s, ...patch } : s)) }, key);
  };
  const add = (shape: SketchShape) => {
    onChange({ shapes: [...shapes, shape] }, 'sketch-add');
    onSelect(shape.id);
    setTool('select');
  };
  const remove = (id: string) => {
    onChange({ shapes: shapes.filter((s) => s.id !== id) }, 'sketch-remove');
    onSelect(null);
  };
  const closePoly = () => {
    if (poly.length >= 3) {
      const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
      const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
      const ox = snapV(cx);
      const oy = snapV(cy);
      add(newShape('poly', { x: ox, y: oy, points: poly.map(([x, y]) => [x - ox, y - oy] as Vec2) }));
    }
    setPoly([]);
  };

  // Teclado del croquis.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // Dentro del manual, Esc debe cerrar el diálogo y no salir del croquis.
      if (t?.closest('input, textarea, select, dialog')) return;
      if (e.key === 'Escape') {
        if (poly.length) setPoly([]);
        else if (tool !== 'select') setTool('select');
        else if (selected) onSelect(null);
        else onExit();
        e.preventDefault();
        e.stopImmediatePropagation();
      } else if (e.key === 'Enter' && poly.length) {
        closePoly();
        e.preventDefault();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
        remove(selected);
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
    };
  });

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const el = svg.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    setView((v) => {
      const z = Math.min(200, Math.max(0.05, v.z * Math.exp(-e.deltaY * 0.0015)));
      return { z, ox: x - ((x - v.ox) * z) / v.z, oy: y - ((y - v.oy) * z) / v.z };
    });
  };
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  });

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    if (e.button === 1 || e.button === 2) {
      setDrag({ kind: 'pan', x: e.clientX, y: e.clientY, view });
      return;
    }
    const p = toWorld(e.clientX, e.clientY);
    const target = (e.target as Element).closest('[data-shape],[data-handle]');
    if (tool === 'poly') {
      const pt: Vec2 = [snapV(p[0]), snapV(p[1])];
      if (e.detail >= 2) closePoly();
      else setPoly((pts) => [...pts, pt]);
      return;
    }
    if (tool !== 'select') {
      const start: Vec2 = [snapV(p[0]), snapV(p[1])];
      setDrag({ kind: 'draw', tool, start, current: start });
      return;
    }
    const handle = target?.getAttribute('data-handle');
    const id = target?.getAttribute('data-id') ?? target?.getAttribute('data-shape');
    const shape = shapes.find((s) => s.id === id);
    if (handle && shape) {
      setDrag({ kind: 'handle', id: shape.id, handle, shape });
      return;
    }
    if (shape) {
      onSelect(shape.id);
      setDrag({ kind: 'move', id: shape.id, start: p, shape });
      return;
    }
    onSelect(null);
    setDrag({ kind: 'pan', x: e.clientX, y: e.clientY, view });
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const p = toWorld(e.clientX, e.clientY);
    setCursor([snapV(p[0]), snapV(p[1])]);
    if (!drag) return;
    if (drag.kind === 'pan') {
      setView({ ...drag.view, ox: drag.view.ox + e.clientX - drag.x, oy: drag.view.oy + e.clientY - drag.y });
    } else if (drag.kind === 'move') {
      update(
        drag.id,
        { x: snapV(drag.shape.x + p[0] - drag.start[0]), y: snapV(drag.shape.y + p[1] - drag.start[1]) },
        `sketch-move-${drag.id}`,
      );
    } else if (drag.kind === 'draw') {
      setDrag({ ...drag, current: [snapV(p[0]), snapV(p[1])] });
    } else {
      const s = drag.shape;
      // Coordenadas locales (sin la rotación de la figura).
      const a = (-s.rotation * Math.PI) / 180;
      const dx = p[0] - s.x;
      const dy = p[1] - s.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a);
      const ly = dx * Math.sin(a) + dy * Math.cos(a);
      const key = `sketch-handle-${drag.id}`;
      if (drag.handle === 'corner')
        update(
          drag.id,
          { w: Math.max(0.5, snapV(Math.abs(lx) * 2)), h: Math.max(0.5, snapV(Math.abs(ly) * 2)) },
          key,
        );
      else if (drag.handle === 'radius')
        update(drag.id, { r: Math.max(0.25, snapV(Math.hypot(lx, ly))) }, key);
      else if (drag.handle === 'length') update(drag.id, { w: Math.max(0, snapV(Math.abs(lx) * 2)) }, key);
      else if (drag.handle === 'slotRadius') update(drag.id, { r: Math.max(0.25, snapV(Math.abs(ly))) }, key);
      else if (drag.handle.startsWith('v')) {
        const i = Number(drag.handle.slice(1));
        const pts = s.points.map((pt, k) => (k === i ? ([snapV(lx), snapV(ly)] as Vec2) : pt));
        update(drag.id, { points: pts }, key);
      }
    }
  };

  const onPointerUp = () => {
    if (drag?.kind === 'draw') {
      const [x0, y0] = drag.start;
      const [x1, y1] = drag.current;
      const d = Math.hypot(x1 - x0, y1 - y0);
      const tiny = d < step * 0.4;
      if (drag.tool === 'rect') {
        add(
          newShape(
            'rect',
            tiny
              ? { x: x0, y: y0, w: step * 4, h: step * 3 }
              : { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) },
          ),
        );
      } else if (drag.tool === 'circle' || drag.tool === 'polygon') {
        add(newShape(drag.tool, { x: x0, y: y0, r: tiny ? step * 2 : snapV(d) || step }));
      } else if (drag.tool === 'slot') {
        const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
        add(
          newShape(
            'slot',
            tiny
              ? { x: x0, y: y0, w: step * 4, r: step }
              : {
                  x: (x0 + x1) / 2,
                  y: (y0 + y1) / 2,
                  w: d,
                  r: Math.max(step / 2, d / 6),
                  rotation: Math.round(ang * 10) / 10,
                },
          ),
        );
      }
    }
    setDrag(null);
  };

  const gridLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number; major: boolean; axis: boolean }[] = [];
    const x0 = Math.floor(-view.ox / view.z / step) * step;
    const x1 = (size.w - view.ox) / view.z;
    for (let x = x0; x <= x1; x += step) {
      const k = Math.round(x / step);
      lines.push({ x1: x, y1: 0, x2: x, y2: 1, major: k % 5 === 0, axis: Math.abs(x) < step / 100 });
    }
    const yTop = view.oy / view.z;
    const yBottom = -(size.h - view.oy) / view.z;
    for (let y = Math.floor(yBottom / step) * step; y <= yTop; y += step) {
      const k = Math.round(y / step);
      lines.push({ x1: 0, y1: y, x2: 1, y2: y, major: k % 5 === 0, axis: Math.abs(y) < step / 100 });
    }
    return lines;
  }, [view, size, step]);

  const path = (c: readonly Vec2[]) =>
    c.length ? `M${c.map(([x, y]) => `${sx(x).toFixed(1)},${sy(y).toFixed(1)}`).join('L')}Z` : '';
  const sel = shapes.find((s) => s.id === selected) ?? null;
  const preview = drag?.kind === 'draw' ? previewShape(drag) : null;

  return (
    <div className={styles.sketch} data-sketch>
      <div className={styles.sketchBar} role="toolbar" aria-label={tx.sketch.tools}>
        <strong className={styles.sketchTitle}>{format(tx.sketch.title, { name })}</strong>
        <div className={styles.segmented}>
          {(['select', 'rect', 'circle', 'polygon', 'slot', 'poly'] as Tool[]).map((t) => {
            const Icon = TOOL_ICONS[t];
            return (
              <button
                key={t}
                type="button"
                aria-pressed={tool === t}
                title={tx.sketch[t]}
                aria-label={tx.sketch[t]}
                onClick={() => {
                  setTool(t);
                  setPoly([]);
                }}
              >
                <Icon aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className={styles.iconButton}
          aria-pressed={snap}
          title={tx.sketch.snap}
          aria-label={tx.sketch.snap}
          onClick={() => {
            setSnap((v) => !v);
          }}
        >
          <Magnet aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          title={tx.sketch.fit}
          aria-label={tx.sketch.fit}
          onClick={fit}
        >
          <Focus aria-hidden="true" />
        </button>
        <span className={styles.sketchHint}>
          {tool === 'poly'
            ? tx.sketch.polyHint
            : tool !== 'select'
              ? tx.sketch.drawHint
              : format(tx.sketch.count, { n: shapes.length })}
        </span>
        <button type="button" className={styles.primaryButton} onClick={onExit}>
          <LogOut aria-hidden="true" />
          {tx.sketch.exit}
        </button>
      </div>
      <div ref={host} className={styles.sketchCanvas}>
        <svg
          ref={svg}
          width={size.w}
          height={size.h}
          role="application"
          aria-label={tx.sketch.canvas}
          data-tool={tool}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={() => {
            setCursor(null);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
          }}
        >
          <g className={styles.sketchGrid}>
            {gridLines.map((l, i) =>
              l.x2 === 1 && l.x1 === 0 ? (
                <line
                  key={i}
                  x1={0}
                  x2={size.w}
                  y1={sy(l.y1)}
                  y2={sy(l.y1)}
                  data-major={l.major || undefined}
                  data-axis={l.axis || undefined}
                />
              ) : (
                <line
                  key={i}
                  y1={0}
                  y2={size.h}
                  x1={sx(l.x1)}
                  x2={sx(l.x1)}
                  data-major={l.major || undefined}
                  data-axis={l.axis || undefined}
                />
              ),
            )}
          </g>
          {revolve && (
            <g className={styles.revolveAxis}>
              <rect x={0} y={0} width={Math.max(0, sx(0))} height={size.h} />
              <line x1={sx(0)} x2={sx(0)} y1={0} y2={size.h} />
              <text x={sx(0) + 6} y={16}>
                {tx.sketch.axis}
              </text>
            </g>
          )}
          {shapes.map((s) => (
            <path
              key={s.id}
              d={path(shapeContour(s, CURVE))}
              data-shape={s.id}
              data-op={s.op}
              data-selected={s.id === selected || undefined}
              className={styles.sketchShape}
            />
          ))}
          {preview && <path d={path(shapeContour(preview, CURVE))} className={styles.sketchPreview} />}
          {poly.length > 0 && (
            <polyline
              className={styles.sketchPreview}
              points={[...poly, ...(cursor ? [cursor] : [])].map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
            />
          )}
          {sel && tool === 'select' && <Handles shape={sel} sx={sx} sy={sy} />}
          {sel && <DimLabel shape={sel} sx={sx} sy={sy} />}
          <g className={styles.sketchOrigin}>
            <circle cx={sx(0)} cy={sy(0)} r={3.5} />
          </g>
          {cursor && (
            <text className={styles.sketchCursor} x={size.w - 10} y={size.h - 10} textAnchor="end">
              {`X ${formatNumber(cursor[0], 2)}  Y ${formatNumber(cursor[1], 2)}  ·  ${formatNumber(step, 3)} mm`}
            </text>
          )}
        </svg>
        {!shapes.length && <p className={styles.sketchEmpty}>{tx.sketch.empty}</p>}
      </div>
    </div>
  );
}

function previewShape(drag: Extract<Drag, { kind: 'draw' }>): SketchShape | null {
  const [x0, y0] = drag.start;
  const [x1, y1] = drag.current;
  const d = Math.hypot(x1 - x0, y1 - y0);
  if (d < 0.01) return null;
  if (drag.tool === 'rect')
    return newShape('rect', {
      id: 'preview',
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      w: Math.abs(x1 - x0),
      h: Math.abs(y1 - y0),
    });
  if (drag.tool === 'circle' || drag.tool === 'polygon')
    return newShape(drag.tool, { id: 'preview', x: x0, y: y0, r: d });
  if (drag.tool === 'slot')
    return newShape('slot', {
      id: 'preview',
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      w: d,
      r: d / 6,
      rotation: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI,
    });
  return null;
}

function local(shape: SketchShape, lx: number, ly: number): Vec2 {
  const a = (shape.rotation * Math.PI) / 180;
  return [shape.x + lx * Math.cos(a) - ly * Math.sin(a), shape.y + lx * Math.sin(a) + ly * Math.cos(a)];
}

function Handles({
  shape,
  sx,
  sy,
}: {
  shape: SketchShape;
  sx: (v: number) => number;
  sy: (v: number) => number;
}) {
  const hs: { key: string; p: Vec2 }[] = [];
  if (shape.type === 'rect') hs.push({ key: 'corner', p: local(shape, shape.w / 2, shape.h / 2) });
  if (shape.type === 'circle' || shape.type === 'polygon')
    hs.push({ key: 'radius', p: local(shape, shape.r, 0) });
  if (shape.type === 'slot') {
    hs.push({ key: 'length', p: local(shape, shape.w / 2, 0) });
    hs.push({ key: 'slotRadius', p: local(shape, 0, shape.r) });
  }
  if (shape.type === 'poly')
    shape.points.forEach(([x, y], i) => hs.push({ key: `v${i}`, p: local(shape, x, y) }));
  return (
    <g>
      {hs.map((h) => (
        <rect
          key={h.key}
          data-handle={h.key}
          data-id={shape.id}
          className={styles.sketchHandle}
          x={sx(h.p[0]) - 5}
          y={sy(h.p[1]) - 5}
          width={10}
          height={10}
          rx={2}
        />
      ))}
    </g>
  );
}

function DimLabel({
  shape,
  sx,
  sy,
}: {
  shape: SketchShape;
  sx: (v: number) => number;
  sy: (v: number) => number;
}) {
  const f = (v: number) => formatNumber(v, 2);
  const text =
    shape.type === 'rect'
      ? `${f(shape.w)} × ${f(shape.h)}`
      : shape.type === 'circle'
        ? `Ø ${f(shape.r * 2)}`
        : shape.type === 'polygon'
          ? `${shape.sides} × R ${f(shape.r)}`
          : shape.type === 'slot'
            ? `${f(shape.w)} · R ${f(shape.r)}`
            : `${shape.points.length}`;
  return (
    <text
      className={styles.sketchDim}
      x={sx(shape.x)}
      y={sy(shape.y)}
      textAnchor="middle"
      dominantBaseline="middle"
    >
      {text}
    </text>
  );
}

/* ── Panel de la figura (columna de propiedades) ───────────────────────────────────────── */

export function SketchShapePanel({
  tx,
  profile,
  selected,
  onSelect,
  onChange,
}: {
  readonly tx: CadTexts;
  readonly profile: Profile;
  readonly selected: string | null;
  readonly onSelect: (id: string | null) => void;
  readonly onChange: (profile: Profile, key: string) => void;
}) {
  const shape = profile.shapes.find((s) => s.id === selected) ?? null;
  const set = (patch: Partial<SketchShape>, key: string) => {
    if (shape)
      onChange(
        { shapes: profile.shapes.map((s) => (s.id === shape.id ? { ...s, ...patch } : s)) },
        `shape-${shape.id}-${key}`,
      );
  };
  return (
    <div className={styles.panelScroll}>
      <PanelSection title={format(tx.sketch.count, { n: profile.shapes.length })}>
        <ul className={styles.shapeList}>
          {profile.shapes.map((s) => {
            const Icon = TOOL_ICONS[s.type];
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={s.id === selected}
                  onClick={() => {
                    onSelect(s.id);
                  }}
                >
                  <Icon aria-hidden="true" />
                  <span>{tx.sketch[s.type]}</span>
                  {s.op === 'cut' ? (
                    <SquareMinus aria-label={tx.sketch.cut} />
                  ) : (
                    <SquarePlus aria-label={tx.sketch.add} />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </PanelSection>
      {shape && (
        <PanelSection title={tx.sketch[shape.type]}>
          <div className={styles.segmented} role="group" aria-label={tx.sketch.op}>
            {(['add', 'cut'] as const).map((op) => (
              <button
                key={op}
                type="button"
                aria-pressed={shape.op === op}
                onClick={() => {
                  set({ op }, 'op');
                }}
              >
                {op === 'add' ? <SquarePlus aria-hidden="true" /> : <SquareMinus aria-hidden="true" />}
                {tx.sketch[op]}
              </button>
            ))}
          </div>
          <div className={styles.fieldGrid}>
            <NumberField
              label={tx.sketch.x}
              value={shape.x}
              unit="mm"
              onChange={(v) => {
                set({ x: v }, 'x');
              }}
            />
            <NumberField
              label={tx.sketch.y}
              value={shape.y}
              unit="mm"
              onChange={(v) => {
                set({ y: v }, 'y');
              }}
            />
            {shape.type === 'rect' && (
              <>
                <NumberField
                  label={tx.sketch.w}
                  value={shape.w}
                  min={0.01}
                  unit="mm"
                  onChange={(v) => {
                    set({ w: v }, 'w');
                  }}
                />
                <NumberField
                  label={tx.sketch.h}
                  value={shape.h}
                  min={0.01}
                  unit="mm"
                  onChange={(v) => {
                    set({ h: v }, 'h');
                  }}
                />
                <NumberField
                  label={tx.sketch.corner}
                  value={shape.r}
                  min={0}
                  step={0.5}
                  unit="mm"
                  onChange={(v) => {
                    set({ r: v }, 'r');
                  }}
                />
              </>
            )}
            {(shape.type === 'circle' || shape.type === 'polygon' || shape.type === 'slot') && (
              <NumberField
                label={tx.sketch.r}
                value={shape.r}
                min={0.01}
                step={0.5}
                unit="mm"
                onChange={(v) => {
                  set({ r: v }, 'r');
                }}
              />
            )}
            {shape.type === 'polygon' && (
              <NumberField
                label={tx.sketch.sides}
                value={shape.sides}
                min={3}
                max={64}
                integer
                onChange={(v) => {
                  set({ sides: v }, 'sides');
                }}
              />
            )}
            {shape.type === 'slot' && (
              <NumberField
                label={tx.sketch.length}
                value={shape.w}
                min={0}
                unit="mm"
                onChange={(v) => {
                  set({ w: v }, 'w');
                }}
              />
            )}
            <NumberField
              label={tx.sketch.rotation}
              value={shape.rotation}
              min={-360}
              max={360}
              step={5}
              unit="°"
              onChange={(v) => {
                set({ rotation: v }, 'rot');
              }}
            />
          </div>
          {shape.type === 'poly' && (
            <p className={styles.fieldHint}>{format(tx.sketch.vertices, { n: shape.points.length })}</p>
          )}
          <button
            type="button"
            className={styles.dangerButton}
            onClick={() => {
              onChange({ shapes: profile.shapes.filter((s) => s.id !== shape.id) }, 'shape-remove');
              onSelect(null);
            }}
          >
            <Trash aria-hidden="true" />
            {tx.sketch.remove}
          </button>
        </PanelSection>
      )}
    </div>
  );
}
