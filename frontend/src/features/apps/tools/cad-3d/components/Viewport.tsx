import {
  Axis3d,
  Box,
  Camera,
  Check,
  Eye,
  Focus,
  Grid3x3,
  Keyboard,
  Layers,
  Loader2,
  Orbit,
  Ruler,
  Scissors,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { format } from '../../../../../i18n/config';
import type { PartMesh } from '../lib/kernel';
import type { Axis, Vec3 } from '../lib/model';
import {
  CadViewer,
  webglAvailable,
  type Appearance,
  type DisplayStyle,
  NO_MARKS,
  type Manipulator,
  type Marks,
  type PickFilter,
  type RegionDisplay,
  type PickResult,
  type PlaneDisplay,
  type PlanePick,
  type RenderSettings,
  type SceneSpec,
  type SectionState,
  type SketchOverlay,
  type ViewName,
} from '../lib/viewer';
import type { OriginPlane, Placement } from '../lib/planes';
import type { CadTexts } from '../texts';
import { formatNumber } from '../lib/numbers';
import styles from '../Cad3dApp.module.css';

export type KernelState = 'loading' | 'ready' | 'failed' | 'unavailable';

interface Props {
  readonly tx: CadTexts;
  readonly meshes: ReadonlyMap<string, PartMesh>;
  readonly scene: SceneSpec;
  readonly appearances: ReadonlyMap<string, Appearance>;
  readonly selectedFeature: string | null;
  readonly selectedInstance: string | null;
  readonly render: RenderSettings;
  readonly dark: boolean;
  readonly hidden: boolean;
  readonly playing: boolean;
  readonly simSpeed: number;
  readonly kernel: KernelState;
  readonly kernelMessage: string;
  readonly busy: boolean;
  readonly onPick: (hit: PickResult | null, plane: OriginPlane | null) => void;
  readonly onViewer: (viewer: CadViewer | null) => void;
  readonly overlay?: ReactNode;
  /** Croquis que se ven en 3D. */
  readonly sketches?: readonly SketchOverlay[];
  /** Modo «elige un plano» para un croquis nuevo. */
  readonly planePick?: boolean;
  readonly planes: PlaneDisplay;
  readonly onTogglePlanes: () => void;
  /** Plano del croquis en edición: la vista queda de frente a él. */
  readonly sketchPlane: Placement | null;
  readonly manipulator?: Manipulator | null;
  /** Aristas y caras resaltadas, qué se puede elegir y zonas del croquis en curso. */
  readonly marks?: Marks;
  readonly pickFilter?: PickFilter;
  readonly regions?: RegionDisplay | null;
  readonly onRegion?: (index: number) => void;
  readonly onPlane?: (pick: PlanePick) => void;
  readonly onContext?: (hit: PickResult | null, x: number, y: number, plane: OriginPlane | null) => void;
  readonly onManipulate?: (length: number, done: boolean) => void;
}

const NO_SKETCHES: readonly SketchOverlay[] = [];

const VIEWS: readonly ViewName[] = ['front', 'top', 'right', 'back', 'bottom', 'left', 'iso'];
const STYLES: readonly DisplayStyle[] = ['shadedEdges', 'shaded', 'wireframe', 'xray'];

const CUBE_FACES: readonly { view: ViewName; right: Vec3; up: Vec3; normal: Vec3 }[] = [
  { view: 'front', right: [1, 0, 0], up: [0, 0, 1], normal: [0, -1, 0] },
  { view: 'back', right: [-1, 0, 0], up: [0, 0, 1], normal: [0, 1, 0] },
  { view: 'right', right: [0, 1, 0], up: [0, 0, 1], normal: [1, 0, 0] },
  { view: 'left', right: [0, -1, 0], up: [0, 0, 1], normal: [-1, 0, 0] },
  { view: 'top', right: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1] },
  { view: 'bottom', right: [1, 0, 0], up: [0, -1, 0], normal: [0, 0, -1] },
];
const CUBE_HALF = 30;

/** matrix3d de una cara: columnas = derecha, −arriba (el «y» de CSS crece hacia abajo), normal, traslado. */
const faceMatrix = (f: (typeof CUBE_FACES)[number]) => {
  const [r, u, n] = [f.right, f.up, f.normal];
  const t = n.map((c) => c * CUBE_HALF);
  return `matrix3d(${r[0]},${r[1]},${r[2]},0,${-u[0]},${-u[1]},${-u[2]},0,${n[0]},${n[1]},${n[2]},0,${t[0]},${t[1]},${t[2]},1)`;
};

export function Viewport(props: Props) {
  const { tx, meshes, scene, appearances, selectedFeature, selectedInstance, render, dark, hidden } = props;
  const host = useRef<HTMLDivElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const viewer = useRef<CadViewer | null>(null);
  const [supported] = useState(webglAvailable);
  const [style, setStyle] = useState<DisplayStyle>('shadedEdges');
  const [projection, setProjection] = useState<'perspective' | 'orthographic'>('perspective');
  const [section, setSection] = useState<SectionState>({
    enabled: false,
    axis: 'x',
    offset: 0.5,
    flip: false,
  });
  const [measuring, setMeasuring] = useState(false);
  const [measure, setMeasure] = useState<readonly Vec3[]>([]);
  const [grid, setGrid] = useState(true);
  const [menu, setMenu] = useState<'views' | 'style' | 'section' | 'keys' | null>(null);
  const [showBusy, setShowBusy] = useState(false);
  const pickRef = useRef(props.onPick);
  const onViewerRef = useRef(props.onViewer);
  const planeRef = useRef(props.onPlane);
  const contextRef = useRef(props.onContext);
  const manipRef = useRef(props.onManipulate);
  const regionRef = useRef(props.onRegion);
  useLayoutEffect(() => {
    pickRef.current = props.onPick;
    onViewerRef.current = props.onViewer;
    planeRef.current = props.onPlane;
    contextRef.current = props.onContext;
    manipRef.current = props.onManipulate;
    regionRef.current = props.onRegion;
  });

  // Crear / destruir el visor.
  useEffect(() => {
    if (!supported || !host.current) return;
    const v = new CadViewer(host.current, {
      onPick: (hit, plane) => {
        pickRef.current(hit, plane);
      },
      onPlane: (pick) => {
        planeRef.current?.(pick);
      },
      onContext: (hit, x, y, plane) => {
        contextRef.current?.(hit, x, y, plane);
      },
      onRegion: (index) => {
        regionRef.current?.(index);
      },
      onManipulate: (length, done) => {
        manipRef.current?.(length, done);
      },
      onMeasure: (points) => {
        setMeasure(points);
      },
      onCamera: (m) => {
        if (!cube.current) return;
        const e = (i: number) => m[i] ?? 0;
        // S·V: vista sin traslación, con el eje Y invertido para CSS.
        cube.current.style.transform = `matrix3d(${e(0)},${-e(1)},${e(2)},0,${e(4)},${-e(5)},${e(6)},0,${e(8)},${-e(9)},${e(10)},0,0,0,0,1)`;
      },
    });
    viewer.current = v;
    onViewerRef.current(v);
    return () => {
      onViewerRef.current(null);
      v.dispose();
      viewer.current = null;
    };
  }, [supported]);

  useEffect(() => {
    const v = viewer.current;
    if (!v) return;
    for (const [id, look] of appearances) v.setAppearance(id, look);
    v.setPartMeshes(meshes);
  }, [meshes, appearances]);
  useEffect(() => viewer.current?.setScene(scene), [scene]);
  useEffect(
    () => viewer.current?.setSelection(selectedFeature, selectedInstance),
    [selectedFeature, selectedInstance],
  );
  useEffect(() => viewer.current?.setRender(render), [render]);
  const sketches = props.sketches ?? NO_SKETCHES;
  useEffect(() => viewer.current?.setSketches(sketches), [sketches]);
  useEffect(() => viewer.current?.setPlanePick(props.planePick === true), [props.planePick]);
  const { planes, sketchPlane } = props;
  useEffect(() => viewer.current?.setPlanes(planes), [planes]);
  useEffect(() => viewer.current?.setSketchPlane(sketchPlane), [sketchPlane]);
  const manipulator = props.manipulator ?? null;
  useEffect(() => viewer.current?.setManipulator(manipulator), [manipulator]);
  const marks = props.marks ?? NO_MARKS;
  const pickFilter = props.pickFilter ?? 'all';
  const regions = props.regions ?? null;
  useEffect(() => viewer.current?.setMarks(marks), [marks]);
  useEffect(() => viewer.current?.setPickFilter(pickFilter), [pickFilter]);
  useEffect(() => viewer.current?.setRegions(regions), [regions]);
  useEffect(() => viewer.current?.setTheme(dark), [dark]);
  useEffect(() => viewer.current?.setStyle(style), [style]);
  useEffect(() => viewer.current?.setProjection(projection), [projection]);
  useEffect(() => viewer.current?.setSection(section), [section]);
  useEffect(() => viewer.current?.setGrid(grid), [grid]);
  useEffect(() => viewer.current?.setMeasuring(measuring), [measuring]);
  useEffect(
    () => viewer.current?.setSimulation(props.playing, props.simSpeed),
    [props.playing, props.simSpeed],
  );
  useEffect(() => {
    const [a, b] = measure;
    if (!a || !b) {
      viewer.current?.setMeasureLabel('');
      return;
    }
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    viewer.current?.setMeasureLabel(
      format(tx.view.measureResult, {
        d: formatNumber(d, 2),
        x: formatNumber(Math.abs(b[0] - a[0]), 2),
        y: formatNumber(Math.abs(b[1] - a[1]), 2),
        z: formatNumber(Math.abs(b[2] - a[2]), 2),
      }),
    );
  }, [measure, tx]);

  // El indicador «Calculando…» solo aparece si el cálculo tarda (sin parpadeos en ediciones rápidas).
  useEffect(() => {
    if (!props.busy) return;
    const t = window.setTimeout(() => {
      setShowBusy(true);
    }, 180);
    return () => {
      window.clearTimeout(t);
      setShowBusy(false);
    };
  }, [props.busy]);

  // Atajos de la vista (cuando el foco no está en un campo).
  useEffect(() => {
    if (hidden) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (t?.closest('input, textarea, select, [contenteditable="true"], [data-sketch], dialog')) return;
      const v = viewer.current;
      if (!v) return;
      const k = e.key.toLowerCase();
      if (k === 'f') v.fit();
      else if (k === 'm') setMeasuring((m) => !m);
      else if (/^[1-7]$/.test(k)) {
        const view = VIEWS[Number(k) - 1];
        if (view) v.setView(view);
      } else if (k === 'escape' && measuring) setMeasuring(false);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [hidden, measuring]);

  // Cerrar menús con Esc o clic fuera.
  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest('[data-hud-menu]')) setMenu(null);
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

  const screenshot = async () => {
    const blob = await viewer.current?.screenshot(2, dark ? ['#1b2534', '#0d131c'] : ['#f4f7fb', '#cfd8e3']);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vista-3d.png';
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 4000);
  };

  return (
    <div
      className={styles.viewport}
      hidden={hidden}
      data-render={render.enabled ? render.environment : undefined}
      role="region"
      aria-label={tx.view.label}
    >
      <div ref={host} className={styles.canvasHost} />

      {!supported && (
        <div className={styles.viewportNotice} role="status">
          <Box aria-hidden="true" />
          <p>{tx.view.noWebgl}</p>
        </div>
      )}
      {props.kernel === 'loading' && supported && (
        <div className={styles.viewportNotice} role="status">
          <Loader2 aria-hidden="true" className={styles.spin} />
          <p>{tx.view.loadingKernel}</p>
        </div>
      )}
      {props.kernel === 'failed' && (
        <div className={styles.viewportNotice} role="alert">
          <X aria-hidden="true" />
          <p>{format(tx.view.kernelFailed, { message: props.kernelMessage })}</p>
        </div>
      )}

      {supported && (
        <>
          <div className={styles.hud} role="toolbar" aria-label={tx.view.hud}>
            <HudButton label={tx.view.fit} onClick={() => viewer.current?.fit()}>
              <Focus />
            </HudButton>
            <div className={styles.hudMenu} data-hud-menu>
              <HudButton
                label={tx.view.views}
                expanded={menu === 'views'}
                onClick={() => {
                  setMenu(menu === 'views' ? null : 'views');
                }}
              >
                <Box />
              </HudButton>
              {menu === 'views' && (
                <ul className={styles.menu} role="menu" aria-label={tx.view.views}>
                  {VIEWS.map((v, i) => (
                    <li key={v} role="none">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          viewer.current?.setView(v);
                          setMenu(null);
                        }}
                      >
                        <span>{tx.view[v]}</span>
                        <kbd>{i + 1}</kbd>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <span className={styles.hudSep} aria-hidden="true" />
            <div className={styles.hudMenu} data-hud-menu>
              <HudButton
                label={tx.view.style}
                expanded={menu === 'style'}
                onClick={() => {
                  setMenu(menu === 'style' ? null : 'style');
                }}
              >
                <Layers />
              </HudButton>
              {menu === 'style' && (
                <ul className={styles.menu} role="menu" aria-label={tx.view.style}>
                  {STYLES.map((s) => (
                    <li key={s} role="none">
                      <button
                        type="button"
                        role="menuitemradio"
                        aria-checked={style === s}
                        onClick={() => {
                          setStyle(s);
                          setMenu(null);
                        }}
                      >
                        <span>{tx.view[s]}</span>
                        {style === s && <Check aria-hidden="true" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <HudButton
              label={projection === 'perspective' ? tx.view.perspective : tx.view.orthographic}
              pressed={projection === 'orthographic'}
              onClick={() => {
                setProjection((p) => (p === 'perspective' ? 'orthographic' : 'perspective'));
              }}
            >
              {projection === 'perspective' ? <Orbit /> : <Square />}
            </HudButton>
            <span className={styles.hudSep} aria-hidden="true" />
            <div className={styles.hudMenu} data-hud-menu>
              <HudButton
                label={tx.view.section}
                pressed={section.enabled}
                expanded={menu === 'section'}
                onClick={() => {
                  if (!section.enabled) setSection((s) => ({ ...s, enabled: true }));
                  setMenu(menu === 'section' ? null : 'section');
                }}
              >
                <Scissors />
              </HudButton>
              {menu === 'section' && (
                <div className={styles.popover} role="dialog" aria-label={tx.view.section}>
                  <div className={styles.popoverHead}>
                    <strong>{tx.view.section}</strong>
                    <label className={styles.inlineToggle}>
                      <input
                        type="checkbox"
                        role="switch"
                        checked={section.enabled}
                        onChange={(e) => {
                          setSection((s) => ({ ...s, enabled: e.target.checked }));
                        }}
                      />
                      <Eye aria-hidden="true" />
                    </label>
                  </div>
                  <div className={styles.segmented} role="group" aria-label={tx.view.sectionAxis}>
                    {(['x', 'y', 'z'] as Axis[]).map((a) => (
                      <button
                        key={a}
                        type="button"
                        aria-pressed={section.axis === a}
                        onClick={() => {
                          setSection((s) => ({ ...s, axis: a, enabled: true }));
                        }}
                      >
                        {a.toUpperCase()}
                      </button>
                    ))}
                  </div>
                  <label className={styles.rangeField}>
                    <span>{tx.view.sectionOffset}</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.005}
                      value={section.offset}
                      onChange={(e) => {
                        setSection((s) => ({ ...s, offset: Number(e.target.value), enabled: true }));
                      }}
                    />
                  </label>
                  <label className={styles.inlineToggle}>
                    <input
                      type="checkbox"
                      checked={section.flip}
                      onChange={(e) => {
                        setSection((s) => ({ ...s, flip: e.target.checked }));
                      }}
                    />
                    <span>{tx.view.flip}</span>
                  </label>
                </div>
              )}
            </div>
            <HudButton
              label={tx.view.measure}
              pressed={measuring}
              onClick={() => {
                setMeasuring((m) => !m);
              }}
            >
              <Ruler />
            </HudButton>
            <HudButton
              label={tx.view.grid}
              pressed={grid}
              onClick={() => {
                setGrid((g) => !g);
              }}
            >
              <Grid3x3 />
            </HudButton>
            <HudButton label={tx.planes.show} pressed={planes.visible} onClick={props.onTogglePlanes}>
              <Axis3d />
            </HudButton>
            <span className={styles.hudSep} aria-hidden="true" />
            <HudButton label={tx.view.screenshot} onClick={() => void screenshot()}>
              <Camera />
            </HudButton>
            <div className={styles.hudMenu} data-hud-menu>
              <HudButton
                label={tx.view.shortcuts}
                expanded={menu === 'keys'}
                onClick={() => {
                  setMenu(menu === 'keys' ? null : 'keys');
                }}
              >
                <Keyboard />
              </HudButton>
              {menu === 'keys' && (
                <div className={styles.popover} data-wide role="dialog" aria-label={tx.view.shortcuts}>
                  <strong>{tx.view.shortcuts}</strong>
                  <dl className={styles.keys}>
                    {tx.view.shortcutList.map(([k, d]) => (
                      <div key={k}>
                        <dt>
                          <kbd>{k}</kbd>
                        </dt>
                        <dd>{d}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>

          <div className={styles.cubeWrap}>
            <div className={styles.cubeScene} role="group" aria-label={tx.view.cubeLabel}>
              <div ref={cube} className={styles.cube}>
                {CUBE_FACES.map((f) => (
                  <button
                    key={f.view}
                    type="button"
                    className={styles.cubeFace}
                    data-face={f.view}
                    style={{ transform: faceMatrix(f) }}
                    onClick={() => viewer.current?.setView(f.view)}
                    aria-label={tx.view[f.view]}
                    title={tx.view[f.view]}
                  >
                    {tx.view[f.view]}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className={styles.cubeHome}
              onClick={() => viewer.current?.setView('iso')}
              title={tx.view.home}
              aria-label={tx.view.home}
            >
              <Box aria-hidden="true" />
            </button>
          </div>

          {measuring && (
            <div className={styles.measureBar} role="status">
              <Ruler aria-hidden="true" />
              <span>{measure.length < 2 ? tx.view.measureHint : ''}</span>
              {measure.length > 0 && (
                <button type="button" onClick={() => viewer.current?.clearMeasure()}>
                  {tx.view.clearMeasure}
                </button>
              )}
              <button
                type="button"
                aria-label={tx.close}
                onClick={() => {
                  setMeasuring(false);
                }}
              >
                <X aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      )}

      {showBusy && props.busy && (
        <div className={styles.busyChip} role="status">
          <Loader2 aria-hidden="true" className={styles.spin} />
          {tx.view.computing}
        </div>
      )}
      {props.overlay}
    </div>
  );
}

function HudButton({
  label,
  onClick,
  children,
  pressed,
  expanded,
}: {
  readonly label: string;
  readonly onClick: () => void;
  readonly children: ReactNode;
  readonly pressed?: boolean;
  readonly expanded?: boolean;
}) {
  return (
    <button
      type="button"
      className={styles.hudButton}
      onClick={onClick}
      aria-label={label}
      title={label}
      {...(pressed !== undefined ? { 'aria-pressed': pressed } : {})}
      {...(expanded !== undefined ? { 'aria-expanded': expanded, 'aria-haspopup': 'true' as const } : {})}
    >
      {children}
    </button>
  );
}
