import {
  Check,
  Circle,
  Focus,
  Hexagon,
  Magnet,
  MousePointer2,
  Pill,
  Projector,
  RectangleHorizontal,
  RulerDimensionLine,
  Slash,
  Spline,
  SquareMinus,
  SquarePlus,
  Trash,
  type LucideIcon,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { format } from '../../../../../i18n/config';
import {
  newId,
  newShape,
  type Profile,
  type ShapeType,
  type SketchDim,
  type SketchShape,
  type Vec2,
} from '../lib/model';
import type { PickData } from '../lib/topology';
import { evaluateExpression, formatNumber } from '../lib/numbers';
import {
  applyDim,
  cleanDims,
  contourBounds,
  dimKeys,
  dimValue,
  isDimmed,
  missingDims,
  shapeContour,
  signedArea,
  sizeKeys,
} from '../lib/sketch';
import {
  buildGuides,
  nearestSnap,
  projectAt,
  shapeSnapPoints,
  tangentPoints,
  type SnapPoint,
} from '../lib/guides';
import { niceStep, type SketchView } from '../lib/viewer';
import type { CadTexts } from '../texts';
import { NumberField, PanelSection } from './fields';
import { MarkingMenu, type MarkingMenuSpec, type MenuItem } from './MarkingMenu';
import type { Placement } from '../lib/planes';
import styles from '../Cad3dApp.module.css';

/*
 * Editor de croquis 2D al estilo de los CAD mecánicos:
 *   - se dibuja con dos clics (o arrastrando) y, mientras tanto, se pueden escribir las medidas
 *     (entrada dinámica: Tab cambia de campo, Enter confirma);
 *   - la herramienta Cota (D) acota lados, diámetros y posiciones; editar una cota cambia la figura y
 *     una medida acotada queda fija al arrastrar con el ratón;
 *   - la pieza se ve detrás del croquis, de frente al plano (la vista 3D sigue este encuadre);
 *   - cada lado de la figura elegida muestra su medida: un clic la fija y permite escribir la exacta;
 *   - la barra indica cuántas cotas faltan hasta que el croquis queda «totalmente acotado»;
 *   - clic derecho abre el menú circular con las herramientas del croquis.
 */

export type SketchTool = 'select' | 'line' | 'rect' | 'circle' | 'slot' | 'polygon' | 'project' | 'dimension';
type DrawTool = 'rect' | 'circle' | 'slot' | 'polygon';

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
  /** Nombre del plano del croquis (XY, XZ, YZ o una cara). */
  readonly plane?: string;
  readonly onSelect: (id: string | null) => void;
  readonly onChange: (profile: Profile, key: string) => void;
  readonly onExit: () => void;
  /** Encuadre actual, para que la vista 3D muestre la pieza alineada detrás. */
  readonly onView?: (view: SketchView) => void;
  /** Contorno de la pieza en el plano: encuadra un croquis que empieza vacío. */
  readonly backdrop?: readonly Vec2[] | null;
  /** Aristas de la pieza sobre el plano, para alinearse con ellas o proyectarlas. */
  readonly piece?: PickData | null;
  readonly placement?: Placement | null;
}

const ORIGIN: SnapPoint = { p: [0, 0], kind: 'center' };
const SNAP_PX = 10;

const CURVE = { edge: 0.4, maxSeg: 96 };
const TOOLS: readonly SketchTool[] = [
  'select',
  'line',
  'rect',
  'circle',
  'slot',
  'polygon',
  'project',
  'dimension',
];
const TOOL_ICONS: Readonly<Record<SketchTool, LucideIcon>> = {
  select: MousePointer2,
  line: Slash,
  rect: RectangleHorizontal,
  circle: Circle,
  slot: Pill,
  polygon: Hexagon,
  project: Projector,
  dimension: RulerDimensionLine,
};
const SHAPE_ICONS: Readonly<Record<ShapeType, LucideIcon>> = {
  rect: RectangleHorizontal,
  circle: Circle,
  polygon: Hexagon,
  slot: Pill,
  poly: Spline,
};
/** Atajos de una tecla (como en los CAD mecánicos). */
const TOOL_KEYS: Readonly<Partial<Record<SketchTool, string>>> = {
  line: 'L',
  rect: 'R',
  circle: 'C',
  project: 'P',
  dimension: 'D',
};
const CLOSE_PX = 9;
const DRAG_PX = 4;

type Drag =
  | { kind: 'pan'; x: number; y: number; view: View; button: number }
  | { kind: 'move'; id: string; start: Vec2; shape: SketchShape }
  | { kind: 'handle'; id: string; handle: string; shape: SketchShape };

/** Figura en curso: primer clic hecho, falta el segundo (o soltar el arrastre). */
interface Draft {
  readonly tool: DrawTool;
  readonly start: Vec2;
  readonly down: { x: number; y: number } | null;
}

const rad = (deg: number) => (deg * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

function toLocal(shape: SketchShape, p: Vec2): Vec2 {
  const a = rad(-shape.rotation);
  const dx = p[0] - shape.x;
  const dy = p[1] - shape.y;
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
}

function local(shape: SketchShape, lx: number, ly: number): Vec2 {
  const a = rad(shape.rotation);
  return [shape.x + lx * Math.cos(a) - ly * Math.sin(a), shape.y + lx * Math.sin(a) + ly * Math.cos(a)];
}

const rotDir = (shape: SketchShape, x: number, y: number): Vec2 => {
  const a = rad(shape.rotation);
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};

/** Medida que se acota al hacer clic en un punto de la figura (lado, diámetro, tramo). */
function dimKeyAt(shape: SketchShape, p: Vec2): string {
  const [lx, ly] = toLocal(shape, p);
  switch (shape.type) {
    case 'rect':
      return Math.abs(Math.abs(ly) - shape.h / 2) <= Math.abs(Math.abs(lx) - shape.w / 2) ? 'w' : 'h';
    case 'circle':
      return 'd';
    case 'polygon':
      return 'side';
    case 'slot':
      return Math.abs(lx) <= shape.w / 2 ? 'w' : 'width';
    case 'poly': {
      let best = 0;
      let bestD = Infinity;
      const pts = shape.points;
      pts.forEach((a, i) => {
        const b = pts[(i + 1) % pts.length] ?? a;
        const vx = b[0] - a[0];
        const vy = b[1] - a[1];
        const l2 = vx * vx + vy * vy || 1;
        const t = Math.min(1, Math.max(0, ((lx - a[0]) * vx + (ly - a[1]) * vy) / l2));
        const d = Math.hypot(lx - (a[0] + t * vx), ly - (a[1] + t * vy));
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      return `seg${String(best)}`;
    }
  }
}

/** Geometría de una cota en el croquis (mundo): lineal (a→b, desplazada hacia n) o diametral. */
type DimGeom =
  | {
      readonly type: 'linear';
      readonly a: Vec2;
      readonly b: Vec2;
      readonly n: Vec2;
      /** aligned = paralela a a→b; x / y = medida horizontal / vertical. */
      readonly axis: 'aligned' | 'x' | 'y';
      readonly clearance: number;
    }
  | { readonly type: 'diameter'; readonly c: Vec2; readonly r: number; readonly angle: number };

function dimGeom(shape: SketchShape, key: string): DimGeom | null {
  const { w, h, r } = shape;
  switch (key) {
    case 'w':
      if (shape.type === 'slot')
        return {
          type: 'linear',
          a: local(shape, -w / 2, 0),
          b: local(shape, w / 2, 0),
          n: rotDir(shape, 0, 1),
          axis: 'aligned',
          clearance: r,
        };
      return {
        type: 'linear',
        a: local(shape, -w / 2, -h / 2),
        b: local(shape, w / 2, -h / 2),
        n: rotDir(shape, 0, -1),
        axis: 'aligned',
        clearance: 0,
      };
    case 'h':
      return {
        type: 'linear',
        a: local(shape, w / 2, -h / 2),
        b: local(shape, w / 2, h / 2),
        n: rotDir(shape, 1, 0),
        axis: 'aligned',
        clearance: 0,
      };
    case 'width':
      return {
        type: 'linear',
        a: local(shape, w / 2, -r),
        b: local(shape, w / 2, r),
        n: rotDir(shape, 1, 0),
        axis: 'aligned',
        clearance: r,
      };
    case 'side': {
      const half = Math.PI / Math.min(64, Math.max(3, Math.round(shape.sides)));
      const hx = r * Math.sin(half);
      const hy = -r * Math.cos(half);
      return {
        type: 'linear',
        a: local(shape, -hx, hy),
        b: local(shape, hx, hy),
        n: rotDir(shape, 0, -1),
        axis: 'aligned',
        clearance: 0,
      };
    }
    case 'd':
      return { type: 'diameter', c: [shape.x, shape.y], r, angle: 45 + shape.rotation };
    case 'x':
      return { type: 'linear', a: [0, 0], b: [shape.x, shape.y], n: [0, -1], axis: 'x', clearance: 0 };
    case 'y':
      return { type: 'linear', a: [0, 0], b: [shape.x, shape.y], n: [-1, 0], axis: 'y', clearance: 0 };
  }
  if (!key.startsWith('seg') || shape.type !== 'poly') return null;
  const i = Number(key.slice(3));
  const pts = shape.points;
  const pa = pts[i];
  const pb = pts[(i + 1) % pts.length];
  if (!pa || !pb) return null;
  const a = local(shape, pa[0], pa[1]);
  const b = local(shape, pb[0], pb[1]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  // Normal exterior según el sentido de recorrido de la polilínea.
  const ccw = signedArea(pts) >= 0;
  const tx = (b[0] - a[0]) / len;
  const ty = (b[1] - a[1]) / len;
  return { type: 'linear', a, b, n: ccw ? [ty, -tx] : [-ty, tx], axis: 'aligned', clearance: 0 };
}

export function SketchEditor({
  tx,
  name,
  revolve,
  profile,
  selected,
  plane,
  onSelect,
  onChange,
  onExit,
  onView,
  backdrop = null,
  piece = null,
  placement = null,
}: Props) {
  const t = tx.sketch;
  const host = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const dynRef = useRef<HTMLInputElement>(null);
  const [size, setSize] = useState({ w: 800, h: 500 });
  const [view, setView] = useState<View>({ ox: 400, oy: 250, z: 4 });
  const [tool, setToolState] = useState<SketchTool>(profile.shapes.length ? 'select' : 'line');
  const [snap, setSnap] = useState(true);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [chain, setChain] = useState<Vec2[]>([]);
  const [chainDims, setChainDims] = useState<number[]>([]);
  const [cursor, setCursor] = useState<Vec2 | null>(null);
  const [dyn, setDyn] = useState<{ values: [string, string]; field: 0 | 1 }>({ values: ['', ''], field: 0 });
  const [editDim, setEditDim] = useState<{ id: string; text: string } | null>(null);
  const [selectedDim, setSelectedDim] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [menu, setMenu] = useState<MarkingMenuSpec | null>(null);
  /** Punto notable bajo el cursor (extremo, medio, centro o tangencia). */
  const [mark, setMark] = useState<SnapPoint | null>(null);
  const dimRef = useRef<HTMLInputElement>(null);
  const fittedRef = useRef(false);

  const shapes = profile.shapes;
  const dims = useMemo(() => profile.dims ?? [], [profile.dims]);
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

  const guides = useMemo(
    () => (piece && placement ? buildGuides(piece, placement) : null),
    [piece, placement],
  );
  const snapPoints = useMemo(
    () => [...shapes.flatMap(shapeSnapPoints), ...(guides?.points ?? []), ORIGIN],
    [shapes, guides],
  );
  /** Punto notable cercano: el ajuste a la geometría manda sobre la rejilla. */
  const objectSnap = (p: Vec2, from: Vec2 | null, skip?: SketchShape): SnapPoint | null => {
    const radius = SNAP_PX / view.z;
    const own = skip ? shapeSnapPoints(skip).map((s) => s.p.join()) : [];
    const list = own.length ? snapPoints.filter((s) => !own.includes(s.p.join())) : snapPoints;
    const hit = nearestSnap(p, radius, list);
    if (hit || !from) return hit;
    const circles = [
      ...shapes.filter((s) => s.type === 'circle').map((s) => ({ c: [s.x, s.y] as Vec2, r: s.r })),
      ...(guides?.circles ?? []),
    ];
    return nearestSnap(
      p,
      radius,
      circles.flatMap((c) => tangentPoints(from, c)).map((q) => ({ p: q, kind: 'tangent' as const })),
    );
  };

  const setTool = (next: SketchTool) => {
    setToolState(next);
    setDraft(null);
    setChain([]);
    setChainDims([]);
    setDyn({ values: ['', ''], field: 0 });
  };

  const fit = useCallback(() => {
    const contours = shapes.map((s) => shapeContour(s, CURVE)).filter((c) => c.length);
    const around = !contours.length && backdrop ? [[...backdrop]] : contours;
    const b = contourBounds(revolve ? [...around, [[0, 0]]] : around) ?? {
      minX: -40,
      minY: -30,
      maxX: 40,
      maxY: 30,
    };
    const w = Math.max(b.maxX - b.minX, 20);
    const h = Math.max(b.maxY - b.minY, 20);
    const z = Math.min((size.w * 0.62) / w, (size.h * 0.62) / h, 40);
    setView({
      z,
      ox: size.w / 2 - ((b.minX + b.maxX) / 2) * z,
      oy: size.h / 2 + ((b.minY + b.maxY) / 2) * z,
    });
  }, [shapes, revolve, size, backdrop]);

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
    // El primer encuadre espera el tamaño real del lienzo (el inicial es solo un valor por defecto).
    if (fittedRef.current || (host.current?.clientWidth && host.current.clientWidth !== size.w)) return;
    fittedRef.current = true;
    fit();
  }, [fit, size]);
  // La vista 3D de detrás usa el mismo origen y escala (medidos desde la esquina del visor).
  useEffect(() => {
    const el = host.current;
    if (!el || !onView) return;
    onView({ x: view.ox + el.offsetLeft, y: view.oy + el.offsetTop, z: view.z });
  }, [view, size, onView]);
  const editingId = editDim?.id;
  useEffect(() => {
    if (editingId) dimRef.current?.select();
  }, [editingId]);
  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => {
      setFlash(null);
    }, 2600);
    return () => {
      window.clearTimeout(id);
    };
  }, [flash]);

  /* ── Cambios del perfil ──────────────────────────────────────────────────────────────── */

  const commit = (nextShapes: readonly SketchShape[], nextDims: readonly SketchDim[], key: string) => {
    const clean = cleanDims(nextShapes, nextDims);
    onChange(clean.length ? { shapes: nextShapes, dims: clean } : { shapes: nextShapes }, key);
  };
  const update = (id: string, patch: Partial<SketchShape>, key: string) => {
    commit(
      shapes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      dims,
      key,
    );
  };
  const add = (shape: SketchShape, dimKeysTyped: readonly string[] = []) => {
    const newDims = dimKeysTyped.map((k) => ({ id: newId('d'), shape: shape.id, key: k }));
    commit([...shapes, shape], [...dims, ...newDims], 'sketch-add');
    onSelect(shape.id);
  };
  const remove = (id: string) => {
    commit(
      shapes.filter((s) => s.id !== id),
      dims,
      'sketch-remove',
    );
    onSelect(null);
  };
  const removeDim = (id: string) => {
    commit(
      shapes,
      dims.filter((d) => d.id !== id),
      'sketch-dim-remove',
    );
    setSelectedDim(null);
  };
  const dimmed = (shapeId: string, key: string) => {
    const s = shapes.find((x) => x.id === shapeId);
    return !!s && isDimmed(dims, s, key);
  };
  /** Acota una medida (si no lo estaba) y abre su valor para escribirlo; `base` = cotas ya añadidas. */
  const dimension = (shape: SketchShape, key: string, base: readonly SketchDim[] = dims) => {
    const existing = base.find((d) => d.shape === shape.id && d.key === key);
    const d = existing ?? { id: newId('d'), shape: shape.id, key };
    // La nueva va primero: si es otra forma de la misma medida (lado o diámetro), reemplaza a la anterior.
    if (!existing) commit(shapes, [d, ...base], 'sketch-dim-add');
    else if (base !== dims) commit(shapes, base, 'sketch-dim-add');
    setEditDim({ id: d.id, text: formatNumber(dimValue(shape, key), 3) });
    setSelectedDim(d.id);
    onSelect(shape.id);
  };
  /** Aplica el valor escrito; con `next` (Tab) pasa a la medida del lado siguiente. */
  const applyEdit = (advance = false) => {
    if (!editDim) return;
    const d = dims.find((x) => x.id === editDim.id);
    const shape = d && shapes.find((s) => s.id === d.shape);
    const value = evaluateExpression(editDim.text);
    setEditDim(null);
    if (!d || !shape || value === null) return;
    const next = applyDim(shape, d.key, value);
    let nextDims: readonly SketchDim[] = dims;
    const keys = sizeKeys(next).filter((k) => next.type !== 'polygon' || k === d.key);
    const following = advance && keys.length > 1 ? keys[(keys.indexOf(d.key) + 1) % keys.length] : undefined;
    if (following) {
      const found = dims.find((x) => x.shape === next.id && x.key === following);
      const nd = found ?? { id: newId('d'), shape: next.id, key: following };
      if (!found) nextDims = [...dims, nd];
      setEditDim({ id: nd.id, text: formatNumber(dimValue(next, following), 3) });
      setSelectedDim(nd.id);
    }
    commit(
      shapes.map((s) => (s.id === shape.id ? next : s)),
      nextDims,
      `sketch-dim-${d.id}-${String(Date.now())}`,
    );
  };

  /* ── Dibujo con entrada dinámica ─────────────────────────────────────────────────────── */

  const typed = (i: 0 | 1): number | null => {
    const v = dyn.values[i].trim();
    return v ? evaluateExpression(v) : null;
  };
  const resetDyn = () => {
    setDyn({ values: ['', ''], field: 0 });
  };

  /** Punto final del tramo de línea en curso (con las medidas escritas y el ajuste horizontal/vertical). */
  const linePoint = (from: Vec2, to: Vec2): { p: Vec2; hv: 'h' | 'v' | null; closes: boolean } => {
    const first = chain[0];
    if (
      first &&
      chain.length >= 3 &&
      Math.hypot(sx(to[0]) - sx(first[0]), sy(to[1]) - sy(first[1])) <= CLOSE_PX
    )
      return { p: first, hv: null, closes: true };
    const exact = typed(0) === null && typed(1) === null ? objectSnap(to, from) : null;
    if (exact) return { p: [round3(exact.p[0]), round3(exact.p[1])], hv: null, closes: false };
    let ang = Math.atan2(to[1] - from[1], to[0] - from[0]);
    let len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const L = typed(0);
    const A = typed(1);
    if (L !== null) len = Math.abs(L);
    if (A !== null) ang = rad(A);
    let hv: 'h' | 'v' | null = null;
    if (A === null) {
      const d = ((deg(ang) % 90) + 90) % 90;
      if (d < 4 || d > 86) {
        const q = Math.round(deg(ang) / 90) * 90;
        ang = rad(q);
        hv = Math.abs(q) % 180 === 0 ? 'h' : 'v';
      }
    }
    const raw: Vec2 = [from[0] + Math.cos(ang) * len, from[1] + Math.sin(ang) * len];
    const p: Vec2 =
      L === null && A === null && !hv ? [snapV(raw[0]), snapV(raw[1])] : [round3(raw[0]), round3(raw[1])];
    return { p, hv, closes: false };
  };

  const finishChain = (pts: Vec2[], segDims: number[]) => {
    setChain([]);
    setChainDims([]);
    resetDyn();
    // Dos puntos son una línea suelta (la de un nervio).
    if (pts.length < 2) return;
    const [ox, oy] = pts[0] ?? [0, 0];
    add(
      newShape('poly', {
        x: ox,
        y: oy,
        points: pts.map(([x, y]) => [round3(x - ox), round3(y - oy)] as Vec2),
      }),
      segDims.map((i) => `seg${String(i)}`),
    );
  };

  const addChainPoint = (to: Vec2) => {
    const last = chain.at(-1);
    if (!last) {
      setChain([to]);
      resetDyn();
      return;
    }
    const { p, closes } = linePoint(last, to);
    const segDims = typed(0) !== null ? [...chainDims, chain.length - 1] : chainDims;
    if (closes) {
      finishChain(chain, segDims);
      return;
    }
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 1e-6) return;
    setChain([...chain, p]);
    setChainDims(segDims);
    resetDyn();
  };

  /** Figura del borrador con las medidas escritas (o las del cursor). */
  const draftShape = (d: Draft, to: Vec2): { shape: SketchShape; keys: string[] } | null => {
    const [x0, y0] = d.start;
    const dx = to[0] - x0;
    const dy = to[1] - y0;
    const a = typed(0);
    const b = typed(1);
    const keys: string[] = [];
    if (d.tool === 'rect') {
      const w = a !== null ? Math.abs(a) * (dx < 0 ? -1 : 1) : dx;
      const h = b !== null ? Math.abs(b) * (dy < 0 ? -1 : 1) : dy;
      if (a !== null) keys.push('w');
      if (b !== null) keys.push('h');
      if (Math.abs(w) < 0.01 || Math.abs(h) < 0.01) return null;
      return {
        shape: newShape('rect', {
          x: round3(x0 + w / 2),
          y: round3(y0 + h / 2),
          w: round3(Math.abs(w)),
          h: round3(Math.abs(h)),
        }),
        keys,
      };
    }
    if (d.tool === 'circle' || d.tool === 'polygon') {
      const r = a !== null ? Math.abs(a) / 2 : Math.hypot(dx, dy);
      if (a !== null) keys.push('d');
      if (r < 0.01) return null;
      const sides = d.tool === 'polygon' && b !== null ? Math.min(64, Math.max(3, Math.round(b))) : 6;
      return { shape: newShape(d.tool, { x: x0, y: y0, r: round3(r), sides }), keys };
    }
    const len = a !== null ? Math.abs(a) : Math.hypot(dx, dy);
    const ang = b ?? deg(Math.atan2(dy, dx));
    if (a !== null) keys.push('w');
    if (len < 0.01) return null;
    const ex = x0 + Math.cos(rad(ang)) * len;
    const ey = y0 + Math.sin(rad(ang)) * len;
    return {
      shape: newShape('slot', {
        x: round3((x0 + ex) / 2),
        y: round3((y0 + ey) / 2),
        w: round3(len),
        r: round3(Math.max(step / 2, len / 6)),
        rotation: Math.round(ang * 10) / 10,
      }),
      keys,
    };
  };

  const finishDraft = (to: Vec2) => {
    if (!draft) return;
    const made = draftShape(draft, to);
    setDraft(null);
    resetDyn();
    if (made) add(made.shape, made.keys);
  };

  // Al empezar un borrador, el campo de medida recibe el foco: basta con escribir el número.
  const drafting = draft !== null || chain.length > 0;
  const draftKey = draft ? `${draft.tool}:${String(draft.start)}` : `chain:${String(chain.length)}`;
  useEffect(() => {
    if (drafting) dynRef.current?.focus({ preventScroll: true });
  }, [drafting, draftKey, dyn.field]);

  /* ── Puntero ─────────────────────────────────────────────────────────────────────────── */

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

  const snapped = (cx: number, cy: number): Vec2 => {
    const p = toWorld(cx, cy);
    const hit = objectSnap(p, chain.at(-1) ?? null);
    if (hit) return [round3(hit.p[0]), round3(hit.p[1])];
    return [snapV(p[0]), snapV(p[1])];
  };

  /** Copia en el croquis la arista (o el contorno de la cara) más cercana. */
  const projectGuide = (p: Vec2) => {
    const found = guides && projectAt(guides, p, (SNAP_PX + 2) / view.z);
    if (!found) {
      setFlash(guides?.lines.length || guides?.circles.length ? t.projectNone : t.projectEmpty);
      return;
    }
    if (found.type === 'circle')
      add(newShape('circle', { x: found.circle.c[0], y: found.circle.c[1], r: found.circle.r }));
    else {
      const [ox, oy] = found.points[0] ?? [0, 0];
      add(
        newShape('poly', {
          x: ox,
          y: oy,
          points: found.points.slice(0, 256).map(([x, y]): Vec2 => [round3(x - ox), round3(y - oy)]),
        }),
      );
    }
  };

  const onPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    // Sin el foco por defecto del navegador (iría al <main> y cerraría la cota o la entrada dinámica
    // recién abiertas); un campo de fuera del lienzo sí suelta el foco, para que funcionen los atajos.
    e.preventDefault();
    const active = document.activeElement;
    if (active instanceof HTMLElement && !host.current?.contains(active)) active.blur();
    if (editDim) applyEdit();
    // En Mac, Control + clic es el clic derecho.
    const button = e.button === 0 && e.ctrlKey ? 2 : e.button;
    if (button === 1 || button === 2) {
      setDrag({ kind: 'pan', x: e.clientX, y: e.clientY, view, button });
      return;
    }
    const p = toWorld(e.clientX, e.clientY);
    const target = (e.target as Element).closest(
      '[data-shape],[data-handle],[data-dim],[data-ghost],[data-center]',
    );
    const shapeId =
      target?.getAttribute('data-shape') ??
      target?.getAttribute('data-id') ??
      target?.getAttribute('data-center');
    const shape = shapes.find((s) => s.id === shapeId);
    // Al dibujar, las líneas de cota no estorban: el clic pone el punto. Su número sí se puede pulsar
    // mientras no haya una figura a medio hacer.
    const onLabel = e.target instanceof Element && ['rect', 'text'].includes(e.target.tagName);
    const dimming = tool === 'select' || tool === 'dimension' || (onLabel && !drafting);
    const dimId = dimming ? target?.getAttribute('data-dim') : null;

    // Medida de un lado aún sin acotar: el clic la fija y abre su valor.
    const ghost = dimming ? target?.getAttribute('data-ghost') : null;
    if (ghost && shape && !drafting) {
      dimension(shape, ghost);
      return;
    }
    if (dimId) {
      setSelectedDim(dimId);
      const d = dims.find((x) => x.id === dimId);
      const s = d && shapes.find((x) => x.id === d.shape);
      if (s && (tool === 'dimension' || e.detail >= 2)) dimension(s, d.key);
      return;
    }
    setSelectedDim(null);

    if (tool === 'dimension') {
      if (shape && target?.hasAttribute('data-center')) {
        // Centro: cota X e Y a la vez (posición respecto del origen); se edita primero la X.
        const base = dimmed(shape.id, 'y') ? dims : [...dims, { id: newId('d'), shape: shape.id, key: 'y' }];
        dimension(shape, 'x', base);
      } else if (shape) dimension(shape, dimKeyAt(shape, p));
      return;
    }
    if (tool === 'project') {
      projectGuide(p);
      return;
    }
    if (tool === 'line') {
      if (e.detail >= 2 && chain.length >= 3) {
        finishChain(chain, chainDims);
        return;
      }
      addChainPoint(chain.length ? toWorld(e.clientX, e.clientY) : snapped(e.clientX, e.clientY));
      return;
    }
    if (tool !== 'select') {
      if (draft) finishDraft(snapped(e.clientX, e.clientY));
      else setDraft({ tool, start: snapped(e.clientX, e.clientY), down: { x: e.clientX, y: e.clientY } });
      return;
    }
    const handle = target?.getAttribute('data-handle');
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
    setDrag({ kind: 'pan', x: e.clientX, y: e.clientY, view, button: 0 });
  };

  const locked = (msg = t.locked) => {
    setFlash(msg);
  };

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const p = toWorld(e.clientX, e.clientY);
    const drawing = tool !== 'select' && tool !== 'dimension' && tool !== 'project';
    const near = drawing && !drag ? objectSnap(p, chain.at(-1) ?? null) : null;
    setMark(near);
    setCursor(near ? [round3(near.p[0]), round3(near.p[1])] : [snapV(p[0]), snapV(p[1])]);
    if (!drag) return;
    if (drag.kind === 'pan') {
      setView({ ...drag.view, ox: drag.view.ox + e.clientX - drag.x, oy: drag.view.oy + e.clientY - drag.y });
      return;
    }
    const s = drag.shape;
    const key = `sketch-drag-${drag.id}`;
    if (drag.kind === 'move') {
      const lx = dimmed(s.id, 'x');
      const ly = dimmed(s.id, 'y');
      if (lx && ly) return;
      const at: Vec2 = [s.x + p[0] - drag.start[0], s.y + p[1] - drag.start[1]];
      const current = shapes.find((x) => x.id === drag.id);
      const near = objectSnap(at, null, current);
      setMark(near);
      update(
        drag.id,
        {
          x: lx ? s.x : near ? round3(near.p[0]) : snapV(at[0]),
          y: ly ? s.y : near ? round3(near.p[1]) : snapV(at[1]),
        },
        key,
      );
      return;
    }
    // Coordenadas locales (sin la rotación de la figura).
    const [lx, ly] = toLocal(s, p);
    if (drag.handle === 'corner') {
      const lw = dimmed(s.id, 'w');
      const lh = dimmed(s.id, 'h');
      if (lw && lh) return;
      update(
        drag.id,
        {
          w: lw ? s.w : Math.max(0.5, snapV(Math.abs(lx) * 2)),
          h: lh ? s.h : Math.max(0.5, snapV(Math.abs(ly) * 2)),
        },
        key,
      );
    } else if (drag.handle === 'radius') {
      if (!dimmed(s.id, 'd')) update(drag.id, { r: Math.max(0.25, snapV(Math.hypot(lx, ly))) }, key);
    } else if (drag.handle === 'length') {
      if (!dimmed(s.id, 'w')) update(drag.id, { w: Math.max(0, snapV(Math.abs(lx) * 2)) }, key);
    } else if (drag.handle === 'slotRadius') {
      if (!dimmed(s.id, 'width')) update(drag.id, { r: Math.max(0.25, snapV(Math.abs(ly))) }, key);
    } else if (drag.handle.startsWith('v')) {
      const i = Number(drag.handle.slice(1));
      const pts = s.points.map((pt, k) => (k === i ? ([snapV(lx), snapV(ly)] as Vec2) : pt));
      update(drag.id, { points: pts }, key);
    }
  };

  const onPointerUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag;
    setDrag(null);
    setMark(null);
    // El clic en el lienzo le quita el foco a la entrada dinámica: se devuelve para poder escribir.
    if (drafting)
      window.requestAnimationFrame(() => {
        dynRef.current?.focus({ preventScroll: true });
      });
    if (d?.kind === 'pan' && d.button === 2 && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= DRAG_PX) {
      openMenu(e.clientX, e.clientY, e.target as Element);
      return;
    }
    // Arrastre para dibujar: al soltar lejos del primer punto se termina la figura.
    if (draft?.down && Math.hypot(e.clientX - draft.down.x, e.clientY - draft.down.y) > DRAG_PX * 2)
      finishDraft(snapped(e.clientX, e.clientY));
    else if (draft?.down) setDraft({ ...draft, down: null });
  };

  // Pulsar una figura con el ratón al arrastrar una medida fija avisa del bloqueo.
  const onHandleLocked = (shape: SketchShape, handle: string) => {
    const keys =
      handle === 'corner'
        ? ['w', 'h']
        : handle === 'radius'
          ? ['d']
          : handle === 'length'
            ? ['w']
            : handle === 'slotRadius'
              ? ['width']
              : [];
    if (keys.length && keys.every((k) => dimmed(shape.id, k))) locked();
  };

  /* ── Menú circular (clic derecho) ────────────────────────────────────────────────────── */

  const openMenu = (x: number, y: number, target: Element) => {
    const shapeId = target.closest('[data-shape]')?.getAttribute('data-shape');
    const shape = shapes.find((s) => s.id === shapeId);
    const toolItem = (id: SketchTool): MenuItem => ({
      id,
      label: t[id],
      icon: TOOL_ICONS[id],
      ...(TOOL_KEYS[id] ? { shortcut: TOOL_KEYS[id] } : {}),
      run: () => {
        setTool(id);
      },
    });
    const list: MenuItem[] = [];
    if (shape) {
      list.push({
        id: 'toggle',
        label: shape.op === 'cut' ? tx.menu.toggleAdd : tx.menu.toggleCut,
        icon: shape.op === 'cut' ? SquarePlus : SquareMinus,
        run: () => {
          update(shape.id, { op: shape.op === 'cut' ? 'add' : 'cut' }, `sketch-op-${shape.id}`);
        },
      });
      list.push({
        id: 'remove',
        label: t.remove,
        icon: Trash,
        shortcut: 'Supr',
        danger: true,
        run: () => {
          remove(shape.id);
        },
      });
    }
    list.push(toolItem('polygon'));
    list.push({ id: 'fit', label: tx.menu.sketchFit, icon: Focus, run: fit });
    setMenu({
      x,
      y,
      radial: [
        toolItem('line'),
        toolItem('rect'),
        toolItem('circle'),
        toolItem('slot'),
        toolItem('dimension'),
        toolItem('project'),
        { ...toolItem('select'), shortcut: 'Esc' },
        { id: 'finish', label: tx.menu.finish, icon: Check, run: onExit },
      ],
      list,
    });
  };
  const closeMenu = useCallback(() => {
    setMenu(null);
  }, []);

  /* ── Teclado ─────────────────────────────────────────────────────────────────────────── */

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      // Dentro de un campo (o del manual) las teclas son del campo.
      if (target?.closest('input, textarea, select, dialog, [data-marking-menu]')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      // Escribir una medida mientras se dibuja la lleva a la entrada dinámica (como en Inventor).
      if (drafting && /^[\d.,-]$/.test(e.key) && dynRef.current) {
        dynRef.current.focus({ preventScroll: true });
        return;
      }
      const k = e.key.toUpperCase();
      const hot = TOOLS.find((x) => TOOL_KEYS[x] === k);
      if (e.key === 'Escape') {
        if (chain.length) finishChain(chain, chainDims);
        else if (draft) {
          setDraft(null);
          resetDyn();
        } else if (tool !== 'select') setTool('select');
        else if (selected) onSelect(null);
        else return;
      } else if (hot) setTool(hot);
      else if (e.key === 'Enter' && chain.length >= 2) finishChain(chain, chainDims);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedDim) removeDim(selectedDim);
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) remove(selected);
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
    };
  });

  const onDynKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const twoFields = draft?.tool !== 'circle';
      if (twoFields) setDyn((d) => ({ ...d, field: d.field === 0 ? 1 : 0 }));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const at = cursor ?? draft?.start ?? chain.at(-1) ?? [0, 0];
      if (draft) finishDraft(at);
      // Sin medida escrita, Enter termina la línea (dos puntos: línea suelta; más: contorno cerrado).
      else if (chain.length >= 2 && typed(0) === null && typed(1) === null) finishChain(chain, chainDims);
      else if (chain.length) addChainPoint(at);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (chain.length) finishChain(chain, chainDims);
      else setDraft(null);
      resetDyn();
    }
  };

  /* ── Dibujo ──────────────────────────────────────────────────────────────────────────── */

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
  const preview = draft && cursor ? draftShape(draft, cursor)?.shape : null;
  const lastPt = chain.at(-1);
  const seg = lastPt && cursor ? linePoint(lastPt, cursor) : null;
  const missing = missingDims(shapes, dims);
  const constrained = (s: SketchShape) => dimKeys(s).every((k) => dimmed(s.id, k));

  // Campos de la entrada dinámica: etiquetas y valores en vivo.
  const dynFields: { label: string; live: number }[] = [];
  if (draft && cursor) {
    const dx = cursor[0] - draft.start[0];
    const dy = cursor[1] - draft.start[1];
    if (draft.tool === 'rect')
      dynFields.push({ label: t.w, live: Math.abs(dx) }, { label: t.h, live: Math.abs(dy) });
    else if (draft.tool === 'slot')
      dynFields.push(
        { label: t.length, live: Math.hypot(dx, dy) },
        { label: t.angle, live: deg(Math.atan2(dy, dx)) },
      );
    else dynFields.push({ label: t.diameter, live: Math.hypot(dx, dy) * 2 });
    if (draft.tool === 'polygon') dynFields.push({ label: t.sides, live: 6 });
  } else if (lastPt && cursor) {
    dynFields.push(
      { label: t.length, live: Math.hypot(cursor[0] - lastPt[0], cursor[1] - lastPt[1]) },
      { label: t.angle, live: deg(Math.atan2(cursor[1] - lastPt[1], cursor[0] - lastPt[0])) },
    );
  }
  // Cada campo va en el lado que mide (como en Inventor); el resto, junto al cursor.
  const dynPlace = (i: number): { left: number; top: number } | null => {
    if (!cursor) return null;
    let at: readonly [number, number] | null = null;
    if (draft?.tool === 'rect' && preview) at = dimLabelPos(preview, i === 0 ? 'w' : 'h', sx, sy);
    else if (lastPt && seg && i === 0) {
      const dx = sx(seg.p[0]) - sx(lastPt[0]);
      const dy = sy(seg.p[1]) - sy(lastPt[1]);
      const l = Math.hypot(dx, dy) || 1;
      const side = dx < 0 ? -1 : 1;
      at = [
        (sx(lastPt[0]) + sx(seg.p[0])) / 2 + (dy / l) * 30 * side,
        (sy(lastPt[1]) + sy(seg.p[1])) / 2 - (dx / l) * 30 * side,
      ];
    }
    const [x, y] = at ?? [sx(cursor[0]) + 80, sy(cursor[1]) + 26 + i * 32];
    // Siempre dentro del lienzo, aunque el lado quede fuera de la vista.
    return {
      left: Math.min(Math.max(x, 70), Math.max(70, size.w - 70)),
      top: Math.min(Math.max(y, 18), Math.max(18, size.h - 18)),
    };
  };
  // Medidas sin acotar de la figura elegida, una por lado (con un tope para no saturar polilíneas largas).
  const ghosts =
    sel && !drafting && !drag
      ? sizeKeys(sel)
          .filter((k) => !isDimmed(dims, sel, k))
          .slice(0, 16)
      : [];

  const hint =
    tool === 'line'
      ? t.lineHint
      : tool === 'rect'
        ? t.rectHint
        : tool === 'circle' || tool === 'polygon'
          ? t.circleHint
          : tool === 'slot'
            ? t.slotHint
            : tool === 'project'
              ? t.projectHint
              : tool === 'dimension'
                ? t.dimensionHint
                : t.selectHint;
  const status = !shapes.length
    ? null
    : missing === 0
      ? t.fully
      : missing === 1
        ? t.missingOne
        : format(t.missing, { n: missing });

  const editing = editDim && dims.find((d) => d.id === editDim.id);
  const editShape = editing && shapes.find((s) => s.id === editing.shape);
  const editPos = editing && editShape ? dimLabelPos(editShape, editing.key, sx, sy) : null;

  return (
    <div className={styles.sketch} data-sketch>
      <div className={styles.sketchBar} role="toolbar" aria-label={t.tools}>
        <strong className={styles.sketchTitle}>{format(t.title, { name })}</strong>
        <div className={styles.segmented}>
          {TOOLS.map((x) => {
            const Icon = TOOL_ICONS[x];
            const key = TOOL_KEYS[x];
            const label = key ? `${t[x]} (${key})` : t[x];
            return (
              <button
                key={x}
                type="button"
                aria-pressed={tool === x}
                title={label}
                aria-label={label}
                data-tool={x}
                onClick={() => {
                  setTool(x);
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
          title={t.snap}
          aria-label={t.snap}
          onClick={() => {
            setSnap((v) => !v);
          }}
        >
          <Magnet aria-hidden="true" />
        </button>
        <button type="button" className={styles.iconButton} title={t.fit} aria-label={t.fit} onClick={fit}>
          <Focus aria-hidden="true" />
        </button>
        {status && (
          <span className={styles.dimStatus} data-full={missing === 0 || undefined} role="status">
            {status}
          </span>
        )}
        <span className={styles.sketchHint}>{flash ?? hint}</span>
        <button type="button" className={styles.finishButton} onClick={onExit} title={t.exitHint}>
          <Check aria-hidden="true" />
          {t.exit}
        </button>
      </div>
      <div ref={host} className={styles.sketchCanvas}>
        <svg
          ref={svg}
          width={size.w}
          height={size.h}
          role="application"
          aria-label={t.canvas}
          data-tool={tool}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={(e) => {
            // Pasar sobre la entrada dinámica o una cota en edición no es salir del lienzo.
            const to = e.relatedTarget;
            if (!(to instanceof Node && host.current?.contains(to))) {
              setCursor(null);
              setMark(null);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
          }}
        >
          <defs>
            <marker
              id="cad-arrow"
              viewBox="0 0 10 10"
              refX="10"
              refY="5"
              markerWidth="9"
              markerHeight="9"
              orient="auto-start-reverse"
            >
              <path d="M0,1.5 L10,5 L0,8.5 z" className={styles.dimArrow} />
            </marker>
          </defs>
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
                {t.axis}
              </text>
            </g>
          )}
          {guides && (
            <g className={styles.sketchGuides} data-active={tool === 'project' || undefined}>
              {guides.lines.map(([a, b], i) => (
                <line key={`l${String(i)}`} x1={sx(a[0])} y1={sy(a[1])} x2={sx(b[0])} y2={sy(b[1])} />
              ))}
              {guides.circles.map(({ c, r }, i) => (
                <circle key={`c${String(i)}`} cx={sx(c[0])} cy={sy(c[1])} r={r * view.z} />
              ))}
            </g>
          )}
          {shapes.map((s) => (
            <path
              key={s.id}
              d={path(shapeContour(s, CURVE))}
              data-shape={s.id}
              data-op={s.op}
              data-selected={s.id === selected || undefined}
              data-constrained={constrained(s) || undefined}
              className={styles.sketchShape}
            />
          ))}
          {preview && <path d={path(shapeContour(preview, CURVE))} className={styles.sketchPreview} />}
          {chain.length > 0 && (
            <polyline
              className={styles.sketchPreview}
              points={[...chain, ...(seg ? [seg.p] : [])].map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')}
            />
          )}
          {chain[0] && chain.length >= 3 && (
            <circle
              className={styles.closeTarget}
              data-hot={seg?.closes === true || undefined}
              cx={sx(chain[0][0])}
              cy={sy(chain[0][1])}
              r={CLOSE_PX - 2}
            />
          )}
          {seg?.hv && lastPt && (
            <text
              className={styles.constraintGlyph}
              x={(sx(lastPt[0]) + sx(seg.p[0])) / 2 + (seg.hv === 'v' ? 10 : 0)}
              y={(sy(lastPt[1]) + sy(seg.p[1])) / 2 - (seg.hv === 'h' ? 8 : 0)}
              aria-label={seg.hv === 'h' ? t.horizontal : t.vertical}
            >
              {seg.hv === 'h' ? '═' : '‖'}
            </text>
          )}
          {dims.map((d) => {
            const s = shapes.find((x) => x.id === d.shape);
            if (!s) return null;
            return (
              <Dimension
                key={d.id}
                id={d.id}
                shape={s}
                dimKey={d.key}
                sx={sx}
                sy={sy}
                selected={d.id === selectedDim}
                editing={d.id === editDim?.id}
              />
            );
          })}
          {sel &&
            ghosts.map((k) => (
              <Dimension
                key={`ghost-${k}`}
                id=""
                ghost
                shape={sel}
                dimKey={k}
                sx={sx}
                sy={sy}
                selected={false}
                editing={false}
              />
            ))}
          {sel && tool === 'select' && <Handles shape={sel} sx={sx} sy={sy} onLocked={onHandleLocked} />}
          {tool === 'dimension' &&
            shapes.map((s) => (
              <g key={s.id} className={styles.centerMark} data-center={s.id}>
                <circle cx={sx(s.x)} cy={sy(s.y)} r={7} />
                <path d={`M${sx(s.x) - 4},${sy(s.y)}h8M${sx(s.x)},${sy(s.y) - 4}v8`} />
              </g>
            ))}
          {mark && (
            <g
              className={styles.snapMark}
              transform={`translate(${String(sx(mark.p[0]))} ${String(sy(mark.p[1]))})`}
            >
              {mark.kind === 'mid' ? <path d="M0,-6 L6,5 L-6,5 Z" /> : <circle r={6} />}
              <text x={10} y={-9}>
                {t.snaps[mark.kind]}
              </text>
            </g>
          )}
          <g className={styles.sketchOrigin}>
            <circle cx={sx(0)} cy={sy(0)} r={3.5} />
          </g>
          {cursor && (
            <text className={styles.sketchCursor} x={size.w - 10} y={size.h - 10} textAnchor="end">
              {`X ${formatNumber(cursor[0], 2)}  Y ${formatNumber(cursor[1], 2)}  ·  ${formatNumber(step, 3)} mm`}
            </text>
          )}
        </svg>
        {cursor && dynFields.length > 0 && (
          <div className={styles.dynInput}>
            {dynFields.map((f, i) => {
              const idx = i as 0 | 1;
              const active = dyn.field === idx;
              return (
                <label key={f.label} data-active={active || undefined} style={dynPlace(i) ?? undefined}>
                  <span>{f.label}</span>
                  <input
                    ref={active ? dynRef : undefined}
                    inputMode="decimal"
                    value={dyn.values[idx]}
                    placeholder={formatNumber(f.live, 2)}
                    aria-label={f.label}
                    onFocus={() => {
                      setDyn((d) => ({ ...d, field: idx }));
                    }}
                    onChange={(e) => {
                      const v = e.target.value;
                      setDyn((d) => {
                        const values: [string, string] = [...d.values];
                        values[idx] = v;
                        return { ...d, values };
                      });
                    }}
                    onKeyDown={onDynKey}
                  />
                </label>
              );
            })}
          </div>
        )}
        {editDim && editPos && (
          <input
            ref={dimRef}
            className={styles.dimEdit}
            style={{ left: editPos[0], top: editPos[1] }}
            aria-label={t.dimEdit}
            value={editDim.text}
            // Se abre al hacer clic en una cota: el foco va al valor para escribir de inmediato.
            autoFocus
            onFocus={(e) => {
              e.target.select();
            }}
            onChange={(e) => {
              setEditDim({ ...editDim, text: e.target.value });
            }}
            onBlur={() => {
              applyEdit();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Tab') {
                e.preventDefault();
                applyEdit(e.key === 'Tab');
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                setEditDim(null);
              }
            }}
          />
        )}
        {!shapes.length && !drafting && <p className={styles.sketchEmpty}>{t.empty}</p>}
        {plane && <span className={styles.planeTag}>{format(t.plane, { plane })}</span>}
      </div>
      {menu && <MarkingMenu spec={menu} label={tx.menu.label} moreLabel={tx.menu.more} onClose={closeMenu} />}
    </div>
  );
}

const round3 = (v: number) => Math.round(v * 1000) / 1000;

/** Posición (pantalla) del texto de una cota. */
function dimLabelPos(
  shape: SketchShape,
  key: string,
  sx: (v: number) => number,
  sy: (v: number) => number,
): [number, number] | null {
  const g = dimGeom(shape, key);
  if (!g) return null;
  if (g.type === 'diameter') {
    const a = rad(g.angle);
    return [sx(g.c[0] + Math.cos(a) * g.r) + 18, sy(g.c[1] + Math.sin(a) * g.r) - 14];
  }
  const L = linearLayout(g, sx, sy);
  return [(L.A[0] + L.B[0]) / 2, (L.A[1] + L.B[1]) / 2];
}

const OFFSET_PX = 26;

/** Cota lineal en pantalla: extremos de la línea de cota (A, B) y de las líneas de referencia. */
function linearLayout(
  g: Extract<DimGeom, { type: 'linear' }>,
  sx: (v: number) => number,
  sy: (v: number) => number,
) {
  const sa: Vec2 = [sx(g.a[0]), sy(g.a[1])];
  const sb: Vec2 = [sx(g.b[0]), sy(g.b[1])];
  const nl = Math.hypot(g.n[0], g.n[1]) || 1;
  const sn: Vec2 = [g.n[0] / nl, -g.n[1] / nl];
  const z = Math.abs(sx(1) - sx(0));
  const dot = (p: Vec2) => p[0] * sn[0] + p[1] * sn[1];
  const base = Math.max(dot(sa), dot(sb)) + OFFSET_PX + g.clearance * z;
  const A: Vec2 = [sa[0] + (base - dot(sa)) * sn[0], sa[1] + (base - dot(sa)) * sn[1]];
  const B: Vec2 = [sb[0] + (base - dot(sb)) * sn[0], sb[1] + (base - dot(sb)) * sn[1]];
  // Cotas horizontales o verticales: los extremos se alinean con el eje medido.
  if (g.axis === 'x') {
    A[1] = B[1] = Math.max(sa[1], sb[1]) + OFFSET_PX;
    A[0] = sa[0];
    B[0] = sb[0];
  } else if (g.axis === 'y') {
    A[0] = B[0] = Math.min(sa[0], sb[0]) - OFFSET_PX;
    A[1] = sa[1];
    B[1] = sb[1];
  }
  return { sa, sb, A, B, sn };
}

function Dimension({
  id,
  shape,
  dimKey,
  sx,
  sy,
  selected,
  editing,
  ghost = false,
}: {
  readonly id: string;
  readonly shape: SketchShape;
  readonly dimKey: string;
  readonly sx: (v: number) => number;
  readonly sy: (v: number) => number;
  readonly selected: boolean;
  readonly editing: boolean;
  /** Medida aún sin acotar: se muestra tenue y un clic la convierte en cota. */
  readonly ghost?: boolean;
}) {
  const g = dimGeom(shape, dimKey);
  if (!g) return null;
  const value = dimValue(shape, dimKey);
  const text = `${dimKey === 'd' ? 'Ø ' : ''}${formatNumber(Math.abs(value), 2)}`;
  const mark = ghost ? { 'data-ghost': dimKey, 'data-id': shape.id } : { 'data-dim': id };
  const box = (cx: number, cy: number, angle: number) => (
    <g transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${angle.toFixed(1)})`}>
      <rect x={-(text.length * 3.6 + 6)} y={-9} width={text.length * 7.2 + 12} height={18} rx={4} />
      <text textAnchor="middle" dominantBaseline="central">
        {text}
      </text>
    </g>
  );
  if (g.type === 'diameter') {
    const a = rad(g.angle);
    const p1: Vec2 = [sx(g.c[0] - Math.cos(a) * g.r), sy(g.c[1] - Math.sin(a) * g.r)];
    const p2: Vec2 = [sx(g.c[0] + Math.cos(a) * g.r), sy(g.c[1] + Math.sin(a) * g.r)];
    const lx = p2[0] + 18;
    const ly = p2[1] - 14;
    return (
      <g
        className={styles.dim}
        {...mark}
        data-selected={selected || undefined}
        data-editing={editing || undefined}
      >
        <line
          x1={p1[0]}
          y1={p1[1]}
          x2={p2[0]}
          y2={p2[1]}
          markerStart="url(#cad-arrow)"
          markerEnd="url(#cad-arrow)"
        />
        <line x1={p2[0]} y1={p2[1]} x2={lx} y2={ly} />
        {!editing && box(lx, ly, 0)}
      </g>
    );
  }
  const { sa, sb, A, B } = linearLayout(g, sx, sy);
  const ext = (from: Vec2, to: Vec2) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const l = Math.hypot(dx, dy) || 1;
    return (
      <line
        x1={from[0] + (dx / l) * 3}
        y1={from[1] + (dy / l) * 3}
        x2={to[0] + (dx / l) * 5}
        y2={to[1] + (dy / l) * 5}
        data-ext
      />
    );
  };
  let angle = deg(Math.atan2(B[1] - A[1], B[0] - A[0]));
  if (angle > 90) angle -= 180;
  if (angle <= -90) angle += 180;
  return (
    <g
      className={styles.dim}
      {...mark}
      data-selected={selected || undefined}
      data-editing={editing || undefined}
    >
      {ext(sa, A)}
      {ext(sb, B)}
      <line
        x1={A[0]}
        y1={A[1]}
        x2={B[0]}
        y2={B[1]}
        markerStart="url(#cad-arrow)"
        markerEnd="url(#cad-arrow)"
      />
      {!editing && box((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, angle)}
    </g>
  );
}

function Handles({
  shape,
  sx,
  sy,
  onLocked,
}: {
  readonly shape: SketchShape;
  readonly sx: (v: number) => number;
  readonly sy: (v: number) => number;
  readonly onLocked: (shape: SketchShape, handle: string) => void;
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
    shape.points.forEach(([x, y], i) => hs.push({ key: `v${String(i)}`, p: local(shape, x, y) }));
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
          onPointerDown={() => {
            onLocked(shape, h.key);
          }}
        />
      ))}
    </g>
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
        // Conserva las cotas: el panel cambia la geometría, no lo que está acotado.
        { ...profile, shapes: profile.shapes.map((s) => (s.id === shape.id ? { ...s, ...patch } : s)) },
        `shape-${shape.id}-${key}`,
      );
  };
  return (
    <div className={styles.panelScroll}>
      <PanelSection title={format(tx.sketch.count, { n: profile.shapes.length })}>
        <ul className={styles.shapeList}>
          {profile.shapes.map((s) => {
            const Icon = SHAPE_ICONS[s.type];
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
                label={tx.sketch.centerLength}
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
              const shapes = profile.shapes.filter((s) => s.id !== shape.id);
              onChange({ shapes, dims: cleanDims(shapes, profile.dims ?? []) }, 'shape-remove');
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
