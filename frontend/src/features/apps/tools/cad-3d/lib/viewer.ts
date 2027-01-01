import {
  ACESFilmicToneMapping,
  BackSide,
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EdgesGeometry,
  Euler,
  GridHelper,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  MeshNormalMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  MOUSE,
  NeutralToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  RGBADepthPacking,
  Scene,
  ShaderMaterial,
  ShadowMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { PartMesh } from './kernel';
import type { Axis, EdgeRef, FaceRef, Instance, Vec2, Vec3 } from './model';
import { rotate, type OriginPlane, type Placement } from './planes';

/*
 * Vista 3D (three.js) con el comportamiento de un CAD:
 *   - render bajo demanda: solo se dibuja cuando algo cambia (cámara, modelo, selección), nunca en bucle
 *     salvo durante transiciones, simulación o tornamesa → fluida y sin gastar batería;
 *   - geometría compartida entre componentes (un ensamblaje de 60 tornillos usa una sola malla);
 *   - preselección (hover) y selección por cara → operación del árbol, como en SolidWorks/Inventor;
 *   - vistas estándar animadas, perspectiva/ortográfica, sección con «tapa» coloreada, medición;
 *   - modo render: materiales físicos, entorno de estudio (PMREM), sombras suaves y tono ACES;
 *   - vistas técnicas para planos: detección de aristas por normales + profundidad (líneas de dibujo).
 */

export type DisplayStyle = 'shadedEdges' | 'shaded' | 'wireframe' | 'xray';
export type ViewName = 'front' | 'back' | 'top' | 'bottom' | 'right' | 'left' | 'iso';
export type Environment = 'studio' | 'dark' | 'neutral';

export interface SectionState {
  readonly enabled: boolean;
  readonly axis: Axis;
  /** Posición del corte, de 0 a 1 dentro de la caja del modelo. */
  readonly offset: number;
  readonly flip: boolean;
}

export interface RenderSettings {
  readonly enabled: boolean;
  readonly environment: Environment;
  readonly exposure: number;
  readonly shadows: boolean;
  readonly turntable: boolean;
}

export interface Appearance {
  readonly color: string;
  readonly metalness: number;
  readonly roughness: number;
}

export type SceneSpec =
  | { readonly mode: 'part'; readonly partId: string }
  | {
      readonly mode: 'assembly';
      readonly instances: readonly Instance[];
      /** 0 = armado; 1 = completamente explosionado. */
      readonly explode: number;
    };

/** Arista elegida: su referencia para el documento y sus segmentos para dibujarla. */
export interface PickedEdge {
  readonly kind: 'edge';
  readonly ref: EdgeRef;
  readonly lines: readonly number[];
}
/** Cara elegida, con las aristas de su borde. */
export interface PickedFace {
  readonly kind: 'face';
  readonly ref: FaceRef;
  readonly tris: readonly number[];
  readonly planar: boolean;
  readonly borders: readonly PickedEdge[];
}
export type Picked = PickedEdge | PickedFace;

/** Qué se puede elegir en la vista, según el comando en curso. */
export type PickFilter = 'all' | 'edge' | 'face';

/** Aristas y caras resaltadas (xyz seguidos, una lista por elemento). */
export interface Marks {
  readonly edges: readonly (readonly number[])[];
  readonly faces: readonly (readonly number[])[];
}
export const NO_MARKS: Marks = { edges: [], faces: [] };

/** Zonas del croquis que se pueden incluir o no en la extrusión. */
export interface RegionDisplay {
  readonly placement: Placement;
  readonly items: readonly { readonly tris: readonly number[]; readonly on: boolean }[];
}

export interface PickResult {
  readonly partId: string;
  readonly featureId: string | null;
  readonly instanceId: string | null;
  /** Punto y normal (en el mundo) de la cara tocada: sirven para croquizar sobre ella. */
  readonly point?: Vec3;
  readonly normal?: Vec3;
  /** Arista o cara bajo el puntero (solo al modelar una pieza). */
  readonly sub?: Picked;
  /** Con Mayús o ⌘ se suma a la selección. */
  readonly additive?: boolean;
  /** Se tocó algo ya resaltado (índice en `Marks`). */
  readonly marked?: { readonly kind: 'edge' | 'face'; readonly index: number };
}

/** Croquis dibujado en la vista 3D (líneas sobre su plano). */
export interface SketchOverlay {
  readonly id: string;
  readonly position: Vec3;
  readonly rotation: Vec3;
  readonly loops: readonly (readonly Vec2[])[];
  readonly active: boolean;
}

/** Plano elegido para un croquis nuevo: uno de origen o una cara de la pieza. */
export type PlanePick =
  | { readonly kind: 'origin'; readonly plane: OriginPlane }
  | { readonly kind: 'face'; readonly point: Vec3; readonly normal: Vec3 };

/** Encuadre del editor de croquis (px del visor): origen del croquis en pantalla y px por mm. */
export interface SketchView {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Planos de origen a la vista, con su nombre. */
export interface PlaneDisplay {
  readonly visible: boolean;
  readonly selected: OriginPlane | null;
  readonly labels: Readonly<Record<OriginPlane, string>>;
}

/** Flecha de la extrusión: se arrastra a lo largo de la normal del croquis para cambiar la distancia. */
export interface Manipulator {
  readonly origin: Vec3;
  readonly direction: Vec3;
  readonly length: number;
  /** Admite distancias negativas (empujar una cara hacia dentro). */
  readonly signed?: boolean;
}

export interface ViewerCallbacks {
  /** `plane`: plano de origen bajo el puntero, cuando los planos están a la vista. */
  onPick(hit: PickResult | null, plane: OriginPlane | null): void;
  onMeasure(points: readonly Vec3[]): void;
  /** Matriz de vista (para orientar el cubo de vistas), en cada cuadro dibujado. */
  onCamera(view: readonly number[]): void;
  /** Clic derecho sin arrastrar (el arrastre con el botón derecho desplaza la vista). */
  onContext?(hit: PickResult | null, x: number, y: number, plane: OriginPlane | null): void;
  onPlane?(pick: PlanePick): void;
  /** Clic en una zona del croquis (índice en `RegionDisplay.items`). */
  onRegion?(index: number): void;
  /** Distancia nueva de la flecha; `done` al soltar. */
  onManipulate?(length: number, done: boolean): void;
}

export const VIEW_DIRECTIONS: Readonly<Record<ViewName, Vec3>> = {
  front: [0, -1, 0],
  back: [0, 1, 0],
  right: [1, 0, 0],
  left: [-1, 0, 0],
  // Casi en el polo: los controles de órbita mantienen Z arriba y la vista queda con +Y hacia arriba.
  top: [0, -0.0005, 1],
  bottom: [0, -0.0005, -1],
  iso: [1, -1, 0.82],
};

interface PartGeometry {
  key: string;
  mesh: PartMesh;
  geometry: BufferGeometry;
  edges: BufferGeometry;
  colors: Float32Array;
  box: Box3;
}

interface Tween {
  from: Vec3;
  to: Vec3;
  targetFrom: Vector3;
  targetTo: Vector3;
  zoomFrom: number;
  zoomTo: number;
  start: number;
  duration: number;
}

const DEG = Math.PI / 180;
const SELECT = new Color('#1e88ff');
/** Aristas y caras elegidas: cian, para que se distinga también en una pieza azul. */
const MARK = new Color('#00e0ff');
const HOVER = new Color('#ff9a1f');
const SKETCH = new Color('#0b7a75');
const SKETCH_ACTIVE = new Color('#1e88ff');
/** Flecha de la extrusión: naranja, para destacar sobre la pieza (azul por defecto). */
const MANIP = new Color('#ff7a1a');
const PLANE = new Color('#f59e0b');
const REGION = new Color('#16a34a');
/** Distancia (px) a la que el puntero toma una arista. */
const EDGE_PX = 8;

function disposeTree(group: Group): void {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse((o) => {
      if (o instanceof Sprite) {
        o.material.map?.dispose();
        o.material.dispose();
      } else if (o instanceof Mesh || o instanceof LineSegments || o instanceof LineLoop) {
        (o.geometry as BufferGeometry).dispose();
        const mat = o.material as Material | Material[];
        for (const m of Array.isArray(mat) ? mat : [mat]) m.dispose();
      }
    });
  }
}

export function webglAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || typeof WebGLRenderingContext === 'undefined') return false;
    const canvas = document.createElement('canvas');
    return !!canvas.getContext('webgl2');
  } catch {
    return false;
  }
}

/** Las aristas no participan en la selección. */
const noRaycast = (): void => undefined;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const eulerOf = (r: Vec3) => new Euler(r[0] * DEG, r[1] * DEG, r[2] * DEG, 'ZYX');

export class CadViewer {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly perspective = new PerspectiveCamera(35, 1, 0.1, 20000);
  private readonly ortho = new OrthographicCamera(-1, 1, 1, -1, -20000, 20000);
  private camera: PerspectiveCamera | OrthographicCamera = this.perspective;
  private readonly controls: OrbitControls;
  private readonly model = new Group();
  private readonly overlay = new Group();
  private readonly sketchLayer = new Group();
  private readonly planeLayer = new Group();
  private readonly manipLayer = new Group();
  private readonly markLayer = new Group();
  private readonly hoverLayer = new Group();
  private readonly regionLayer = new Group();
  private marks: Marks = NO_MARKS;
  private pickFilter: PickFilter = 'all';
  private hoverSub = '';
  private hoverRegion = -1;
  private planePicking = false;
  private hoverPlane: OriginPlane | null = null;
  private planes: PlaneDisplay = { visible: false, selected: null, labels: { xy: 'XY', xz: 'XZ', yz: 'YZ' } };
  /** Croquis en edición: la vista queda de frente a su plano, alineada con el editor 2D. */
  private sketchPlacement: Placement | null = null;
  private sketchView: SketchView | null = null;
  private sketchCam: OrthographicCamera | null = null;
  private beforeSketch: Vec3 | null = null;
  private manip: Manipulator | null = null;
  /** Arrastre de la flecha: `offset` = dónde se tomó respecto de la punta (sin saltos al empezar). */
  private manipDrag: { pointerId: number; length: number; offset: number } | null = null;
  private readonly hemi = new HemisphereLight(0xffffff, 0x8a96a3, 1.15);
  private readonly key = new DirectionalLight(0xffffff, 1.5);
  private readonly sun = new DirectionalLight(0xffffff, 2.2);
  private readonly ground = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ opacity: 0.22 }));
  private grid: GridHelper | null = null;
  private readonly raycaster = new Raycaster();
  private readonly pointer = new Vector2();
  private readonly geometries = new Map<string, PartGeometry>();
  private readonly appearance = new Map<string, Appearance>();
  private readonly materials: Material[] = [];
  private readonly clip = new Plane(new Vector3(0, 0, -1), 0);
  private readonly resize: ResizeObserver;
  private envTexture: Texture | null = null;
  private frame = 0;
  private needsRender = true;
  private tween: Tween | null = null;
  private spec: SceneSpec | null = null;
  private style: DisplayStyle = 'shadedEdges';
  private render: RenderSettings = {
    enabled: false,
    environment: 'studio',
    exposure: 1,
    shadows: true,
    turntable: false,
  };
  private section: SectionState = { enabled: false, axis: 'x', offset: 0.5, flip: false };
  private selectedFeature: string | null = null;
  private selectedInstance: string | null = null;
  private hoverInstance: string | null = null;
  private measuring = false;
  private measurePoints: Vec3[] = [];
  private playing = false;
  private simSpeed = 1;
  private simTime = 0;
  private lastTick = 0;
  private dark = false;
  private showGrid = true;
  private needsCompile = true;
  private compiling = false;
  private downAt: { x: number; y: number; t: number; secondary: boolean } | null = null;
  private hoverQueued = false;
  private disposed = false;
  private fitted = false;
  private readonly label: HTMLDivElement;

  constructor(
    private readonly container: HTMLElement,
    private readonly callbacks: ViewerCallbacks,
  ) {
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.localClippingEnabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.setClearColor(0x000000, 0);
    // Comprobar errores de shader obliga a esperar cada compilación (getProgramInfoLog): solo en desarrollo.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    canvas.setAttribute('aria-hidden', 'true');
    container.appendChild(canvas);

    this.label = document.createElement('div');
    this.label.dataset.cadLabel = '';
    this.label.hidden = true;
    container.appendChild(this.label);

    for (const cam of [this.perspective, this.ortho]) cam.up.set(0, 0, 1);
    this.perspective.position.set(160, -200, 140);
    this.ortho.position.copy(this.perspective.position);
    this.perspective.add(this.key);
    this.key.position.set(0.4, 0.6, 1);
    this.scene.add(
      this.perspective,
      this.ortho,
      this.hemi,
      this.sun,
      this.model,
      this.overlay,
      this.sketchLayer,
      this.planeLayer,
      this.regionLayer,
      this.markLayer,
      this.hoverLayer,
      this.manipLayer,
      this.ground,
    );
    this.ortho.add(this.key.clone());
    this.sun.visible = false;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.radius = 6;
    this.ground.visible = false;
    this.ground.receiveShadow = true;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = false;
    this.controls.zoomToCursor = true;
    this.controls.screenSpacePanning = true;
    this.controls.rotateSpeed = 0.9;
    this.controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.PAN, RIGHT: MOUSE.PAN };
    this.controls.addEventListener('change', () => {
      this.requestRender();
    });
    this.controls.addEventListener('start', () => {
      this.tween = null;
    });

    // En captura: así la flecha de la extrusión se toma antes de que la órbita empiece a girar.
    canvas.addEventListener('pointerdown', this.onPointerDown, { capture: true });
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('webglcontextlost', this.onContextLost);

    this.resize = new ResizeObserver(() => {
      this.onResize();
    });
    this.resize.observe(container);
    this.warmUp();
    this.onResize();
    this.updateGrid();
  }

  /* ── Datos ───────────────────────────────────────────────────────────────────────────── */

  /** Actualiza las mallas de las piezas que cambiaron (las demás conservan su geometría en la GPU). */
  setPartMeshes(meshes: ReadonlyMap<string, PartMesh>): void {
    let changed = false;
    for (const [partId, mesh] of meshes) {
      const prev = this.geometries.get(partId);
      if (prev?.key === mesh.key && prev.mesh === mesh) continue;
      if (prev?.key === mesh.key) {
        prev.mesh = mesh;
        continue;
      }
      prev?.geometry.dispose();
      prev?.edges.dispose();
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new BufferAttribute(mesh.positions, 3));
      geometry.setAttribute('normal', new BufferAttribute(mesh.normals, 3));
      const colors = new Float32Array(mesh.positions.length).fill(1);
      geometry.setAttribute('color', new BufferAttribute(colors, 3));
      geometry.computeBoundingSphere();
      geometry.computeBoundingBox();
      const edges = new BufferGeometry();
      edges.setAttribute('position', new BufferAttribute(mesh.edges, 3));
      const box = geometry.boundingBox?.clone() ?? new Box3();
      this.geometries.set(partId, { key: mesh.key, mesh, geometry, edges, colors, box });
      this.paint(partId);
      changed = true;
    }
    for (const id of [...this.geometries.keys()]) {
      if (meshes.has(id)) continue;
      const g = this.geometries.get(id)!;
      g.geometry.dispose();
      g.edges.dispose();
      this.geometries.delete(id);
      changed = true;
    }
    if (changed) {
      // La cara o arista bajo el puntero era de la malla anterior.
      this.setHoverSub(null, '');
      this.rebuild();
    }
    // Primera geometría de la pieza: se encuadra (antes la vista quedaba donde estaba).
    if (changed && !this.fitted && !this.sketchPlacement && this.modelBox()) {
      this.fitted = true;
      this.fit();
    }
  }

  setAppearance(partId: string, appearance: Appearance): void {
    const prev = this.appearance.get(partId);
    if (
      prev?.color === appearance.color &&
      prev.metalness === appearance.metalness &&
      prev.roughness === appearance.roughness
    )
      return;
    this.appearance.set(partId, appearance);
    this.paint(partId);
    this.rebuild();
  }

  setScene(spec: SceneSpec): void {
    const prev = this.spec;
    this.spec = spec;
    const modeChanged =
      prev?.mode !== spec.mode ||
      (prev.mode === 'part' && spec.mode === 'part' && prev.partId !== spec.partId);
    this.rebuild();
    if (modeChanged) this.fitted = false;
    if (!this.fitted && this.modelBox()) {
      this.fit(false);
      this.fitted = true;
    } else if (modeChanged && !this.fitted) {
      // Pieza vacía: vista isométrica centrada en el origen, con los planos a la vista.
      this.flyTo(VIEW_DIRECTIONS.iso, null, false);
    }
  }

  /* ── Estado visual ───────────────────────────────────────────────────────────────────── */

  setSelection(featureId: string | null, instanceId: string | null): void {
    if (featureId === this.selectedFeature && instanceId === this.selectedInstance) return;
    this.selectedFeature = featureId;
    this.selectedInstance = instanceId;
    this.repaintAll();
  }

  setStyle(style: DisplayStyle): void {
    if (style === this.style) return;
    this.style = style;
    this.rebuild();
  }

  setRender(settings: RenderSettings): void {
    const gridChanged = settings.enabled !== this.render.enabled;
    this.render = settings;
    if (gridChanged) this.updateGrid();
    this.renderer.toneMapping = settings.enabled ? ACESFilmicToneMapping : NeutralToneMapping;
    this.renderer.toneMappingExposure = settings.enabled ? settings.exposure : 1;
    this.renderer.shadowMap.enabled = settings.enabled && settings.shadows;
    if (settings.enabled && !this.envTexture) {
      const pmrem = new PMREMGenerator(this.renderer);
      this.envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }
    this.scene.environment = settings.enabled ? this.envTexture : null;
    this.scene.environmentIntensity =
      settings.environment === 'dark' ? 0.55 : settings.environment === 'neutral' ? 0.85 : 1;
    this.hemi.intensity = settings.enabled ? (settings.environment === 'dark' ? 0.15 : 0.35) : 1.15;
    this.key.intensity = settings.enabled ? 0.5 : 1.5;
    this.sun.visible = settings.enabled;
    this.sun.intensity = settings.environment === 'dark' ? 2.8 : 2.0;
    this.controls.autoRotate = settings.enabled && settings.turntable;
    this.controls.autoRotateSpeed = 1.6;
    this.rebuild();
    this.kick();
  }

  setSection(section: SectionState): void {
    this.section = section;
    this.updateClip();
    this.rebuild();
  }

  setTheme(dark: boolean): void {
    if (dark === this.dark) return;
    this.dark = dark;
    this.updateGrid();
    this.rebuild();
  }

  setGrid(visible: boolean): void {
    this.showGrid = visible;
    this.updateGrid();
    this.requestRender();
  }

  setProjection(kind: 'perspective' | 'orthographic'): void {
    const next = kind === 'perspective' ? this.perspective : this.ortho;
    if (next === this.camera) return;
    const target = this.controls.target.clone();
    const prev = this.camera;
    const dist = prev.position.distanceTo(target);
    next.position.copy(prev.position);
    next.quaternion.copy(prev.quaternion);
    if (next === this.ortho) {
      // Mismo tamaño aparente que la perspectiva a la distancia del objetivo.
      const h = 2 * dist * Math.tan((this.perspective.fov * DEG) / 2);
      this.ortho.zoom = 1;
      this.orthoHeight = h;
    } else if (prev === this.ortho) {
      const h = this.orthoHeight / this.ortho.zoom;
      const d = h / (2 * Math.tan((this.perspective.fov * DEG) / 2));
      const dir = prev.position.clone().sub(target).normalize();
      next.position.copy(target).addScaledVector(dir, d);
    }
    this.camera = next;
    this.controls.object = next;
    this.onResize();
    this.controls.update();
    this.requestRender();
  }

  setMeasuring(on: boolean): void {
    this.measuring = on;
    if (!on) this.clearMeasure();
    this.renderer.domElement.style.cursor = on ? 'crosshair' : '';
  }

  clearMeasure(): void {
    this.measurePoints = [];
    this.drawMeasure();
    this.callbacks.onMeasure([]);
  }

  setMeasureLabel(text: string): void {
    this.label.textContent = text;
    this.label.hidden = !text;
    this.positionLabel();
  }

  setSimulation(playing: boolean, speed: number): void {
    this.simSpeed = speed;
    if (playing === this.playing) return;
    this.playing = playing;
    this.lastTick = performance.now();
    this.kick();
  }

  resetSimulation(): void {
    this.simTime = 0;
    this.applyMotion();
    this.requestRender();
  }

  /* ── Croquis, planos y flecha de extrusión ───────────────────────────────────────────── */

  /** Croquis visibles en 3D: líneas siempre por delante del modelo, como en un CAD. */
  setSketches(list: readonly SketchOverlay[]): void {
    disposeTree(this.sketchLayer);
    for (const sk of list) {
      const m = new Matrix4().compose(
        new Vector3(...sk.position),
        new Quaternion().setFromEuler(eulerOf(sk.rotation)),
        new Vector3(1, 1, 1),
      );
      for (const loop of sk.loops) {
        if (loop.length < 2) continue;
        const geo = new BufferGeometry();
        geo.setAttribute(
          'position',
          new Float32BufferAttribute(
            loop.flatMap(([x, y]) => [x, y, 0]),
            3,
          ),
        );
        const line = new LineLoop(
          geo,
          new LineBasicMaterial({
            color: sk.active ? SKETCH_ACTIVE : SKETCH,
            depthTest: false,
            transparent: true,
            opacity: sk.active ? 1 : 0.85,
          }),
        );
        line.applyMatrix4(m);
        line.renderOrder = 8;
        line.raycast = noRaycast;
        this.sketchLayer.add(line);
      }
    }
    this.needsCompile = true;
    this.requestRender();
  }

  /** Modo «elige un plano»: resalta los planos de origen y acepta también caras de la pieza. */
  setPlanePick(on: boolean): void {
    if (on === this.planePicking) return;
    this.planePicking = on;
    this.hoverPlane = null;
    this.drawPlanes();
    this.renderer.domElement.style.cursor = on ? 'crosshair' : '';
  }

  /** Planos de origen permanentes (pieza vacía o «Mostrar planos»), con su nombre y selección. */
  setPlanes(display: PlaneDisplay): void {
    this.planes = display;
    this.drawPlanes();
  }

  private get planesShown(): boolean {
    return (this.planePicking || this.planes.visible) && this.spec?.mode === 'part' && !this.render.enabled;
  }

  private planeOpacity(plane: OriginPlane): number {
    if (plane === this.hoverPlane) return 0.42;
    if (plane === this.planes.selected) return 0.36;
    return this.planePicking ? 0.2 : 0.13;
  }

  private drawPlanes(): void {
    disposeTree(this.planeLayer);
    this.needsCompile = true;
    this.requestRender();
    if (!this.planesShown) return;
    const box = this.modelBox();
    const span = box ? box.getSize(new Vector3()).length() * 0.75 : 80;
    const size = Math.max(40, niceStep(span / 2) * 2);
    const orient: Record<OriginPlane, (m: Mesh) => void> = {
      xy: () => undefined,
      xz: (mesh) => mesh.rotateX(Math.PI / 2),
      yz: (mesh) => {
        mesh.rotateZ(Math.PI / 2);
        mesh.rotateX(Math.PI / 2);
      },
    };
    for (const plane of ['xy', 'xz', 'yz'] as const) {
      const geo = new PlaneGeometry(size, size);
      const mesh = new Mesh(
        geo,
        new MeshBasicMaterial({
          color: PLANE,
          transparent: true,
          opacity: this.planeOpacity(plane),
          side: DoubleSide,
          depthWrite: false,
        }),
      );
      orient[plane](mesh);
      mesh.userData.plane = plane;
      mesh.renderOrder = 6;
      const edge = new LineSegments(
        new EdgesGeometry(geo),
        new LineBasicMaterial({ color: PLANE, transparent: true, opacity: 0.95 }),
      );
      edge.raycast = noRaycast;
      const tag = planeTag(this.planes.labels[plane], size * 0.075);
      // Esquina superior izquierda de cada plano, por dentro del borde.
      tag.position.set(-size / 2, size / 2, 0);
      mesh.add(edge, tag);
      this.planeLayer.add(mesh);
    }
  }

  /* ── Croquis sobre el modelo ─────────────────────────────────────────────────────────── */

  /**
   * Empieza a editar un croquis: la cámara gira hasta quedar de frente a su plano y después sigue el
   * encuadre del editor 2D, con la pieza detrás. `null` = terminar y volver a la vista 3D anterior.
   */
  setSketchPlane(placement: Placement | null): void {
    if (placement) {
      if (!this.sketchPlacement) {
        const d = this.camera.position.clone().sub(this.controls.target).normalize();
        this.beforeSketch = [d.x, d.y, d.z];
      }
      this.sketchPlacement = placement;
      const n = rotate([0, 0, 1], placement.rotation);
      this.sketchCam = null;
      // En los polos la órbita necesita una inclinación mínima (ver VIEW_DIRECTIONS).
      this.flyTo(Math.abs(n[2]) > 0.999 ? [0, -0.0005, n[2]] : n, this.contentBox(), true);
      this.updateSketchCam();
      return;
    }
    if (!this.sketchPlacement) return;
    this.sketchPlacement = null;
    this.sketchView = null;
    this.sketchCam = null;
    const back = this.beforeSketch;
    this.beforeSketch = null;
    this.flyTo(back ?? VIEW_DIRECTIONS.iso, this.contentBox(), true);
  }

  setSketchView(view: SketchView): void {
    this.sketchView = view;
    this.updateSketchCam();
  }

  /** Cámara ortográfica que hace coincidir cada mm del croquis con el mismo píxel del editor 2D. */
  private updateSketchCam(): void {
    const p = this.sketchPlacement;
    const v = this.sketchView;
    // Mientras gira hacia el plano manda la animación; al terminar se llama de nuevo.
    if (!p || !v || this.tween) return;
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    const reach = 20000;
    const cam = (this.sketchCam ??= new OrthographicCamera(-1, 1, 1, -1, 1, 2 * reach));
    cam.left = -v.x / v.z;
    cam.right = (w - v.x) / v.z;
    cam.top = v.y / v.z;
    cam.bottom = -(h - v.y) / v.z;
    const n = rotate([0, 0, 1], p.rotation);
    cam.position.set(
      p.position[0] + n[0] * reach,
      p.position[1] + n[1] * reach,
      p.position[2] + n[2] * reach,
    );
    cam.quaternion.setFromEuler(eulerOf(p.rotation));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    this.requestRender();
  }

  /** Modelo más croquis visibles: así también se encuadra un croquis sin sólido. */
  private contentBox(): Box3 | null {
    const box = this.modelBox() ?? new Box3();
    this.sketchLayer.updateMatrixWorld(true);
    if (this.sketchLayer.children.length) box.expandByObject(this.sketchLayer);
    return box.isEmpty() ? null : box;
  }

  /* ── Selección de caras, aristas y zonas ─────────────────────────────────────────────── */

  setPickFilter(filter: PickFilter): void {
    this.pickFilter = filter;
    this.setHoverSub(null, '');
  }

  /** Resalta las aristas y caras elegidas. */
  setMarks(marks: Marks): void {
    const had = this.marks.edges.length + this.marks.faces.length > 0;
    this.marks = marks;
    disposeTree(this.markLayer);
    marks.faces.forEach((tris) => {
      if (tris.length) this.markLayer.add(faceOverlay(tris, MARK, 0.55));
    });
    marks.edges.forEach((lines) => {
      if (lines.length) this.markLayer.add(edgeOverlay(lines, MARK, 5));
    });
    this.needsCompile = true;
    if (had !== marks.edges.length + marks.faces.length > 0) this.repaintAll();
    else this.requestRender();
  }

  setRegions(display: RegionDisplay | null): void {
    disposeTree(this.regionLayer);
    this.hoverRegion = -1;
    display?.items.forEach(({ tris, on }, i) => {
      const flat: number[] = [];
      for (let k = 0; k < tris.length; k += 2) flat.push(tris[k]!, tris[k + 1]!, 0);
      const mesh = faceOverlay(flat, on ? REGION : SKETCH_ACTIVE, on ? 0.5 : 0.14);
      const mat = mesh.material as MeshBasicMaterial;
      // Siempre a la vista, aunque la vista previa del sólido lo cubra.
      mat.depthTest = false;
      mesh.userData = { region: i, opacity: mat.opacity };
      mesh.renderOrder = 7;
      mesh.position.set(...display.placement.position);
      mesh.quaternion.setFromEuler(eulerOf(display.placement.rotation));
      mesh.updateMatrixWorld(true);
      this.regionLayer.add(mesh);
    });
    this.needsCompile = true;
    this.requestRender();
  }

  private regionAt(event: PointerEvent): number {
    if (!this.regionLayer.children.length) return -1;
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(this.regionLayer.children, false)[0];
    return hit ? (hit.object.userData.region as number) : -1;
  }

  private setHoverRegion(index: number): void {
    if (index === this.hoverRegion) return;
    this.hoverRegion = index;
    for (const child of this.regionLayer.children) {
      if (!(child instanceof Mesh)) continue;
      const { region, opacity } = child.userData as { region: number; opacity: number };
      (child.material as MeshBasicMaterial).opacity = opacity + (region === index ? 0.25 : 0);
    }
    this.renderer.domElement.style.cursor = index >= 0 ? 'pointer' : '';
    this.requestRender();
  }

  /** Segmentos a menos de `EDGE_PX` del puntero, del más cercano al más lejano. */
  private nearSegments(event: PointerEvent, lines: ArrayLike<number>): { index: number; point: Vector3 }[] {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    const e = new Matrix4().multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse,
    ).elements;
    const project = (i: number) => {
      const [x, y, z] = [lines[i]!, lines[i + 1]!, lines[i + 2]!];
      const w = e[3] * x + e[7] * y + e[11] * z + e[15];
      return {
        w,
        x: (((e[0] * x + e[4] * y + e[8] * z + e[12]) / w + 1) / 2) * rect.width,
        y: ((1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) / 2) * rect.height,
      };
    };
    const found: { d: number; index: number; t: number }[] = [];
    for (let i = 0; i + 5 < lines.length; i += 6) {
      const a = project(i);
      const b = project(i + 3);
      if (a.w <= 0 || b.w <= 0) continue; // detrás de la cámara
      const l2 = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
      const s = l2 ? Math.min(1, Math.max(0, ((px - a.x) * (b.x - a.x) + (py - a.y) * (b.y - a.y)) / l2)) : 0;
      const d = Math.hypot(a.x + (b.x - a.x) * s - px, a.y + (b.y - a.y) * s - py);
      // El punto de la pantalla corresponde a otro punto del segmento por la perspectiva.
      if (d <= EDGE_PX) found.push({ d, index: i / 6, t: s / b.w / ((1 - s) / a.w + s / b.w) });
    }
    return found
      .sort((a, b) => a.d - b.d)
      .map(({ index, t }) => {
        const at = (k: number) =>
          lines[index * 6 + k]! + (lines[index * 6 + k + 3]! - lines[index * 6 + k]!) * t;
        return { index, point: new Vector3(at(0), at(1), at(2)) };
      });
  }

  /** ¿Se ve el punto desde la cámara, o lo tapa la pieza? */
  private visible(point: Vector3): boolean {
    if (this.section.enabled && this.clip.distanceToPoint(point) < -1e-6) return false;
    const ndc = point.clone().project(this.camera);
    this.raycaster.setFromCamera(new Vector2(ndc.x, ndc.y), this.camera);
    const { origin, direction } = this.raycaster.ray;
    const reach = point.clone().sub(origin).dot(direction);
    const box = this.modelBox();
    const slack = Math.max(0.02, (box?.getSize(new Vector3()).length() ?? 10) * 0.004);
    const first = this.firstHit();
    return !first || first.distance >= reach - slack;
  }

  /** Arista visible bajo el puntero (índice de cadena), o −1. */
  private edgeAt(event: PointerEvent): number {
    const data = this.partGeometry()?.mesh.pick;
    if (!data || this.pickFilter === 'face') return -1;
    const tried = new Set<number>();
    for (const { index, point } of this.nearSegments(event, data.segments)) {
      const chain = data.segChain[index]!;
      if (tried.has(chain)) continue;
      if (tried.size >= 4) break;
      tried.add(chain);
      if (this.visible(point)) return chain;
    }
    return -1;
  }

  private partGeometry(): PartGeometry | undefined {
    return this.spec?.mode === 'part' ? this.geometries.get(this.spec.partId) : undefined;
  }

  private pickedEdge(chain: number): PickedEdge | null {
    const data = this.partGeometry()?.mesh.pick;
    const ref = data?.edges[chain];
    if (!data || !ref) return null;
    const lines: number[] = [];
    data.segChain.forEach((c, i) => {
      if (c === chain) for (let k = 0; k < 6; k++) lines.push(data.segments[i * 6 + k]!);
    });
    return { kind: 'edge', ref, lines };
  }

  private faceTriangles(face: number): number[] {
    const g = this.partGeometry();
    const out: number[] = [];
    g?.mesh.pick.triFace.forEach((f, t) => {
      if (f === face) for (let k = 0; k < 9; k++) out.push(g.mesh.positions[t * 9 + k]!);
    });
    return out;
  }

  private pickedFace(face: number, hit: PickResult): PickedFace | null {
    const data = this.partGeometry()?.mesh.pick;
    if (!data || face < 0 || !hit.point || !hit.normal) return null;
    const chains = new Set<number>();
    data.segChain.forEach((c, i) => {
      if (data.segFaces[i * 2] === face || data.segFaces[i * 2 + 1] === face) chains.add(c);
    });
    return {
      kind: 'face',
      ref: { p: hit.point, n: hit.normal, ...(hit.featureId ? { f: hit.featureId } : {}) },
      tris: this.faceTriangles(face),
      planar: data.planar[face] === 1,
      borders: [...chains].map((c) => this.pickedEdge(c)).filter((x) => x !== null),
    };
  }

  /** ¿El puntero está sobre algo ya resaltado? */
  private markAt(event: PointerEvent, reach: number): PickResult['marked'] {
    for (const [index, lines] of this.marks.edges.entries())
      if (this.nearSegments(event, lines).length) return { kind: 'edge', index };
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const { ray } = this.raycaster;
    const v = [new Vector3(), new Vector3(), new Vector3()] as const;
    for (const [index, tris] of this.marks.faces.entries())
      for (let i = 0; i < tris.length; i += 9) {
        v.forEach((p, k) => p.set(tris[i + k * 3]!, tris[i + k * 3 + 1]!, tris[i + k * 3 + 2]));
        const at = ray.intersectTriangle(v[0], v[1], v[2], false, new Vector3());
        if (at && at.distanceTo(ray.origin) <= reach + 0.05) return { kind: 'face', index };
      }
    return undefined;
  }

  /** Resalta lo que se elegiría con un clic. */
  private setHoverSub(overlay: (() => Mesh) | null, key: string): void {
    if (key === this.hoverSub) return;
    this.hoverSub = key;
    disposeTree(this.hoverLayer);
    if (overlay) {
      this.hoverLayer.add(overlay());
      this.needsCompile = true;
    }
    this.requestRender();
  }

  setManipulator(manip: Manipulator | null): void {
    this.manip = manip;
    if (this.manipDrag) return; // durante el arrastre la flecha ya sigue al puntero
    this.drawManipulator();
  }

  private drawManipulator(length?: number): void {
    disposeTree(this.manipLayer);
    const m = this.manip;
    if (!m) {
      this.requestRender();
      return;
    }
    const box = this.modelBox();
    const scale = Math.max(box ? box.getSize(new Vector3()).length() * 0.05 : 3, 1.5);
    const dir = new Vector3(...m.direction).normalize();
    const origin = new Vector3(...m.origin);
    const len = length ?? m.length;
    const tip = origin.clone().addScaledVector(dir, len);
    const shaftGeo = new BufferGeometry();
    shaftGeo.setAttribute('position', new Float32BufferAttribute([...origin.toArray(), ...tip.toArray()], 3));
    const shaft = new LineSegments(
      shaftGeo,
      new LineBasicMaterial({ color: MANIP, depthTest: false, transparent: true }),
    );
    shaft.raycast = noRaycast;
    shaft.renderOrder = 9;
    const head = new Mesh(
      new ConeGeometry(scale * 0.45, scale * 1.4, 20),
      new MeshBasicMaterial({ color: MANIP, depthTest: false, transparent: true }),
    );
    // El cono de three apunta a +Y y está centrado: se orienta con la extrusión y su base queda en la cara.
    const out = dir.clone().multiplyScalar(Math.sign(len) || 1);
    head.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), out);
    head.position.copy(tip).addScaledVector(out, scale * 0.7);
    head.renderOrder = 10;
    // Zona de agarre más grande e invisible.
    const grip = new Mesh(
      new CylinderGeometry(scale * 1.2, scale * 1.2, scale * 2.6, 12),
      new MeshBasicMaterial({ visible: false }),
    );
    grip.userData.grip = true;
    head.add(grip);
    this.manipLayer.add(shaft, head);
    this.needsCompile = true;
    this.requestRender();
  }

  /** Distancia a lo largo del eje de la flecha del punto del eje más cercano al rayo del puntero. */
  private axisParam(event: PointerEvent): number | null {
    const m = this.manip;
    if (!m) return null;
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const r = this.raycaster.ray;
    const d = new Vector3(...m.direction).normalize();
    const w0 = new Vector3(...m.origin).sub(r.origin);
    const b = d.dot(r.direction);
    const denom = 1 - b * b;
    if (denom < 1e-6) return null; // mirando justo a lo largo del eje
    return (b * r.direction.dot(w0) - d.dot(w0)) / denom;
  }

  /* ── Cámara ──────────────────────────────────────────────────────────────────────────── */

  private orthoHeight = 300;

  fit(animate = true): void {
    const box = this.contentBox();
    // Con un giro en curso cuenta la orientación de destino, no la de mitad de camino.
    const tw = this.tween;
    const dir = tw
      ? new Vector3(...tw.to).sub(tw.targetTo).normalize()
      : this.camera.position.clone().sub(this.controls.target).normalize();
    this.flyTo(dir.lengthSq() ? [dir.x, dir.y, dir.z] : VIEW_DIRECTIONS.iso, box, animate);
  }

  setView(view: ViewName): void {
    this.flyTo(VIEW_DIRECTIONS[view], this.contentBox(), true);
  }

  private flyTo(direction: Vec3, box: Box3 | null, animate: boolean): void {
    const b = box ?? new Box3(new Vector3(-45, -45, -45), new Vector3(45, 45, 45));
    const center = b.getCenter(new Vector3());
    const radius = Math.max(b.getSize(new Vector3()).length() / 2, 1);
    const dir = new Vector3(...direction).normalize();
    const fov = this.perspective.fov * DEG;
    const distance = (radius / Math.sin(fov / 2)) * 1.22;
    this.perspective.near = Math.max(distance / 500, 0.05);
    this.perspective.far = distance * 40 + radius * 10;
    this.perspective.updateProjectionMatrix();
    const to: Vec3 = [center.x + dir.x * distance, center.y + dir.y * distance, center.z + dir.z * distance];
    const height = radius * 2.5;
    const zoomTo = this.camera === this.ortho ? this.orthoHeight / height : 1;
    if (!animate || reducedMotion()) {
      this.camera.position.set(...to);
      this.controls.target.copy(center);
      if (this.camera === this.ortho) this.ortho.zoom = zoomTo;
      this.onResize();
      this.controls.update();
      this.tween = null;
      this.updateSketchCam();
      this.requestRender();
      return;
    }
    const p = this.camera.position;
    this.tween = {
      from: [p.x, p.y, p.z],
      to,
      targetFrom: this.controls.target.clone(),
      targetTo: center,
      zoomFrom: this.ortho.zoom,
      zoomTo,
      start: performance.now(),
      duration: 520,
    };
    this.kick();
  }

  /* ── Exportación de imagen ───────────────────────────────────────────────────────────── */

  /** Imagen PNG de la vista actual (con fondo), a `scale` veces la resolución en pantalla. */
  async screenshot(
    scale = 1,
    background: readonly [string, string] = ['#eef2f7', '#c9d3df'],
  ): Promise<Blob | null> {
    const canvas = this.renderer.domElement;
    const ratio = this.renderer.getPixelRatio();
    if (scale !== 1) this.renderer.setPixelRatio(Math.min(ratio * scale, 4));
    this.draw();
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const ctx = out.getContext('2d');
    if (!ctx) return null;
    const gradient = ctx.createLinearGradient(0, 0, 0, out.height);
    gradient.addColorStop(0, background[0]);
    gradient.addColorStop(1, background[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, 0, 0);
    if (scale !== 1) {
      this.renderer.setPixelRatio(ratio);
      this.onResize();
    }
    return new Promise((resolve) => {
      out.toBlob((b) => {
        resolve(b);
      }, 'image/png');
    });
  }

  /**
   * Vista técnica para planos: líneas negras de contorno y aristas sobre fondo blanco, proyección
   * ortográfica exacta. Devuelve la imagen y su tamaño real en mm (para ubicarla a escala en la hoja).
   */
  technicalView(
    spec: SceneSpec,
    view: 'front' | 'top' | 'right' | 'iso',
    pxPerMm: number,
    maxPx = 2200,
  ): { canvas: HTMLCanvasElement; widthMm: number; heightMm: number } | null {
    const group = new Group();
    const normalMat = new MeshNormalMaterial();
    const depthMat = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    this.populate(group, spec, normalMat, null, true);
    if (!group.children.length) return null;
    group.updateMatrixWorld(true);

    const dir = new Vector3(...(view === 'top' ? ([0, 0, 1] as Vec3) : VIEW_DIRECTIONS[view])).normalize();
    const cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    cam.up.set(...(view === 'top' ? ([0, 1, 0] as Vec3) : ([0, 0, 1] as Vec3)));
    const box = new Box3().setFromObject(group);
    const center = box.getCenter(new Vector3());
    const radius = Math.max(box.getSize(new Vector3()).length(), 1);
    cam.position.copy(center).addScaledVector(dir, radius * 2);
    cam.lookAt(center);
    cam.updateMatrixWorld(true);

    // Extensión exacta en el espacio de la cámara (todos los vértices: encuadre ajustado en la isométrica).
    const inv = cam.matrixWorldInverse;
    const min = new Vector3(Infinity, Infinity, Infinity);
    const max = new Vector3(-Infinity, -Infinity, -Infinity);
    const v = new Vector3();
    group.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const pos = (o.geometry as BufferGeometry).getAttribute('position');
      const step = Math.max(1, Math.floor(pos.count / 60000));
      for (let i = 0; i < pos.count; i += step) {
        v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv);
        min.min(v);
        max.max(v);
      }
    });
    const widthMm = max.x - min.x;
    const heightMm = max.y - min.y;
    if (!(widthMm > 0 && heightMm > 0)) return null;
    const margin = Math.max(widthMm, heightMm) * 0.01;
    cam.left = min.x - margin;
    cam.right = max.x + margin;
    cam.bottom = min.y - margin;
    cam.top = max.y + margin;
    cam.near = -max.z - radius * 0.05;
    cam.far = -min.z + radius * 0.05;
    cam.updateProjectionMatrix();

    const wMm = widthMm + 2 * margin;
    const hMm = heightMm + 2 * margin;
    let ppm = pxPerMm;
    if (Math.max(wMm, hMm) * ppm > maxPx) ppm = maxPx / Math.max(wMm, hMm);
    const w = Math.max(2, Math.round(wMm * ppm));
    const h = Math.max(2, Math.round(hMm * ppm));

    const scene = new Scene();
    scene.add(group);
    const normals = new WebGLRenderTarget(w, h);
    const depth = new WebGLRenderTarget(w, h);
    const result = new WebGLRenderTarget(w, h);
    const prevClear = this.renderer.getClearColor(new Color());
    const prevAlpha = this.renderer.getClearAlpha();
    const prevTone = this.renderer.toneMapping;
    this.renderer.toneMapping = NeutralToneMapping;
    try {
      this.renderer.setClearColor(0x8080ff, 1);
      this.renderer.setRenderTarget(normals);
      this.renderer.clear();
      this.renderer.render(scene, cam);
      scene.overrideMaterial = depthMat;
      this.renderer.setClearColor(0xffffff, 1);
      this.renderer.setRenderTarget(depth);
      this.renderer.clear();
      this.renderer.render(scene, cam);
      scene.overrideMaterial = null;

      const quad = new Mesh(
        new PlaneGeometry(2, 2),
        edgeMaterial(normals.texture, depth.texture, w, h, cam.far - cam.near, view === 'iso'),
      );
      const quadScene = new Scene();
      quadScene.add(quad);
      const quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.renderer.setRenderTarget(result);
      this.renderer.render(quadScene, quadCam);
      const pixels = new Uint8Array(w * h * 4);
      this.renderer.readRenderTargetPixels(result, 0, 0, w, h, pixels);
      quad.geometry.dispose();
      (quad.material as Material).dispose();

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      const image = ctx.createImageData(w, h);
      const row = w * 4;
      for (let y = 0; y < h; y++) image.data.set(pixels.subarray((h - 1 - y) * row, (h - y) * row), y * row);
      ctx.putImageData(image, 0, 0);
      return { canvas, widthMm: wMm, heightMm: hMm };
    } finally {
      this.renderer.setRenderTarget(null);
      this.renderer.setClearColor(prevClear, prevAlpha);
      this.renderer.toneMapping = prevTone;
      normals.dispose();
      depth.dispose();
      result.dispose();
      normalMat.dispose();
      depthMat.dispose();
      this.requestRender();
    }
  }

  /* ── Ciclo de vida ───────────────────────────────────────────────────────────────────── */

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown, { capture: true });
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('pointerleave', this.onPointerLeave);
    canvas.removeEventListener('webglcontextlost', this.onContextLost);
    this.controls.dispose();
    this.clearModel();
    disposeTree(this.sketchLayer);
    disposeTree(this.planeLayer);
    disposeTree(this.manipLayer);
    disposeTree(this.markLayer);
    disposeTree(this.hoverLayer);
    disposeTree(this.regionLayer);
    for (const g of this.geometries.values()) {
      g.geometry.dispose();
      g.edges.dispose();
    }
    this.geometries.clear();
    this.grid?.geometry.dispose();
    this.envTexture?.dispose();
    this.ground.geometry.dispose();
    (this.ground.material as Material).dispose();
    this.renderer.dispose();
    canvas.remove();
    this.label.remove();
  }

  requestRender(): void {
    this.needsRender = true;
    this.kick();
  }

  /* ── Internos: escena ────────────────────────────────────────────────────────────────── */

  private kick(): void {
    if (this.frame || this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number) => {
    this.frame = 0;
    if (this.disposed) return;
    let again = false;
    if (this.tween) {
      const t = Math.min(1, (now - this.tween.start) / this.tween.duration);
      const e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      const tw = this.tween;
      // Interpolación esférica de la dirección (giro natural) y lineal de la distancia.
      const target = tw.targetFrom.clone().lerp(tw.targetTo, e);
      const a = new Vector3(...tw.from).sub(tw.targetFrom);
      const b = new Vector3(...tw.to).sub(tw.targetTo);
      const qa = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), a.clone().normalize());
      const qb = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), b.clone().normalize());
      const dir = new Vector3(0, 0, 1).applyQuaternion(qa.slerp(qb, e));
      const dist = a.length() + (b.length() - a.length()) * e;
      this.camera.position.copy(target).addScaledVector(dir, dist);
      this.controls.target.copy(target);
      if (this.camera === this.ortho) {
        this.ortho.zoom = tw.zoomFrom + (tw.zoomTo - tw.zoomFrom) * e;
        this.ortho.updateProjectionMatrix();
      }
      this.controls.update();
      if (t >= 1) {
        this.tween = null;
        this.updateSketchCam();
      } else again = true;
      this.needsRender = true;
    }
    if (this.playing && this.spec?.mode === 'assembly') {
      this.simTime += ((now - this.lastTick) / 1000) * this.simSpeed;
      this.lastTick = now;
      this.applyMotion();
      again = true;
      this.needsRender = true;
    } else {
      this.lastTick = now;
    }
    if (this.controls.autoRotate) {
      this.controls.update();
      again = true;
    }
    if (this.needsRender) this.draw();
    if (again) this.kick();
  };

  private draw(): void {
    this.needsRender = false;
    const camera = this.sketchCam ?? this.camera;
    // Luz de sombra ligada al modelo; el plano de sombra en la base.
    const box = this.modelBox();
    if (box && this.render.enabled) {
      const c = box.getCenter(new Vector3());
      const r = Math.max(box.getSize(new Vector3()).length(), 10);
      this.sun.position.set(c.x + r * 0.6, c.y - r * 0.4, c.z + r * 1.4);
      this.sun.target.position.copy(c);
      this.sun.target.updateMatrixWorld();
      const cam = this.sun.shadow.camera;
      cam.left = -r;
      cam.right = r;
      cam.top = r;
      cam.bottom = -r;
      cam.near = 0.1;
      cam.far = r * 4;
      cam.updateProjectionMatrix();
      this.ground.position.set(c.x, c.y, box.min.z - 0.01);
      this.ground.scale.set(r * 6, r * 6, 1);
    }
    const ground = this.render.enabled && this.render.shadows;
    if (ground !== this.ground.visible) this.needsCompile = true;
    this.ground.visible = ground;
    // Shaders nuevos: se compilan en segundo plano y mientras tanto queda el cuadro anterior
    // (renderer.render los compilaría en el acto y congelaría la página).
    if (this.compiling) {
      this.needsRender = true;
      return;
    }
    if (this.needsCompile) {
      this.needsCompile = false;
      this.compiling = true;
      const finish = () => {
        this.compiling = false;
        this.requestRender();
      };
      this.renderer.compileAsync(this.scene, camera).then(finish, finish);
      this.needsRender = true;
      return;
    }
    this.renderer.render(this.scene, camera);
    camera.updateMatrixWorld();
    this.callbacks.onCamera(camera.matrixWorldInverse.elements);
    this.positionLabel();
  }

  private onResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.perspective.aspect = w / h;
    this.perspective.updateProjectionMatrix();
    const oh = this.orthoHeight;
    this.ortho.left = (-oh * (w / h)) / 2;
    this.ortho.right = (oh * (w / h)) / 2;
    this.ortho.top = oh / 2;
    this.ortho.bottom = -oh / 2;
    this.ortho.updateProjectionMatrix();
    this.updateSketchCam();
    this.requestRender();
  }

  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
  };

  private modelBox(): Box3 | null {
    const box = new Box3();
    this.model.updateMatrixWorld(true);
    let found = 0;
    for (const child of this.model.children) {
      child.traverse((o) => {
        if (o instanceof Mesh && o.userData.primary) {
          const g = o.geometry as BufferGeometry;
          if (!g.boundingBox) g.computeBoundingBox();
          if (g.boundingBox && !g.boundingBox.isEmpty()) {
            box.union(g.boundingBox.clone().applyMatrix4(o.matrixWorld));
            found++;
          }
        }
      });
    }
    return found > 0 ? box : null;
  }

  private updateGrid(): void {
    if (this.grid) {
      this.scene.remove(this.grid);
      this.grid.geometry.dispose();
      (this.grid.material as Material).dispose();
      this.grid = null;
    }
    // En render la escena queda limpia: solo el suelo de sombras.
    this.needsCompile = true;
    if (!this.showGrid || this.render.enabled) return;
    const box = this.modelBox();
    const span = box ? Math.max(box.max.x - box.min.x, box.max.y - box.min.y) : 100;
    const step = niceStep(Math.max(span, 20) / 8);
    const size = step * 24;
    const grid = new GridHelper(size, 24, this.dark ? 0x4b5a6e : 0x9aa8b8, this.dark ? 0x2b3646 : 0xd5dde7);
    grid.rotation.x = Math.PI / 2;
    const mat = grid.material;
    mat.transparent = true;
    mat.opacity = this.dark ? 0.55 : 0.7;
    mat.depthWrite = false;
    grid.renderOrder = -1;
    if (box) grid.position.set(0, 0, Math.min(0, box.min.z));
    this.grid = grid;
    this.scene.add(grid);
  }

  private updateClip(): void {
    const box = this.modelBox();
    const axis = this.section.axis;
    const n = new Vector3(axis === 'x' ? 1 : 0, axis === 'y' ? 1 : 0, axis === 'z' ? 1 : 0);
    const lo = box ? box.min.getComponent(axis === 'x' ? 0 : axis === 'y' ? 1 : 2) : -50;
    const hi = box ? box.max.getComponent(axis === 'x' ? 0 : axis === 'y' ? 1 : 2) : 50;
    const at = lo + (hi - lo) * this.section.offset;
    // Se conserva el lado negativo (o el positivo si se invierte).
    if (this.section.flip) this.clip.set(n, -at);
    else this.clip.set(n.negate(), at);
  }

  private clearModel(): void {
    for (const child of [...this.model.children]) this.model.remove(child);
    for (const m of this.materials) m.dispose();
    this.materials.length = 0;
  }

  /** Reconstruye los objetos de la escena (barato: la geometría se comparte; solo cambian materiales). */
  private rebuild(): void {
    this.needsCompile = true;
    this.clearModel();
    if (this.spec) this.populate(this.model, this.spec, null, this.materials, false);
    this.updateClip();
    this.applyMotion();
    this.updateGrid();
    this.drawPlanes();
    this.requestRender();
  }

  private populate(
    target: Group,
    spec: SceneSpec,
    override: Material | null,
    pool: Material[] | null,
    technical: boolean,
  ): void {
    const add = (partId: string, instanceId: string | null, parent: Object3D) => {
      const g = this.geometries.get(partId);
      if (!g?.mesh.positions.length) return;
      const mat = override ?? this.surfaceMaterial(partId, instanceId, pool!);
      const mesh = new Mesh(g.geometry, mat);
      mesh.userData = { primary: true, partId, instanceId };
      mesh.castShadow = !technical;
      mesh.receiveShadow = !technical;
      parent.add(mesh);
      if (technical) return;
      if (this.section.enabled) {
        const cap = new MeshBasicMaterial({
          color: this.dark ? 0xff7a66 : 0xe4573f,
          side: BackSide,
          clippingPlanes: [this.clip],
        });
        pool!.push(cap);
        const capMesh = new Mesh(g.geometry, cap);
        capMesh.userData = { partId, instanceId };
        parent.add(capMesh);
      }
      if (this.style !== 'shaded' && !this.render.enabled && g.mesh.edges.length) {
        const lineMat = new LineBasicMaterial({
          color:
            this.style === 'wireframe' ? (this.dark ? 0xd6e2ee : 0x1d2a3a) : this.dark ? 0x0b1118 : 0x16202c,
          transparent: this.style === 'xray',
          opacity: this.style === 'xray' ? 0.55 : 1,
          clippingPlanes: this.section.enabled ? [this.clip] : null,
        });
        pool!.push(lineMat);
        const lines = new LineSegments(g.edges, lineMat);
        lines.raycast = noRaycast;
        parent.add(lines);
      }
    };

    if (spec.mode === 'part') {
      add(spec.partId, null, target);
      return;
    }
    const centers = this.instanceCenters(spec.instances);
    for (const inst of spec.instances) {
      if (inst.hidden) continue;
      const group = new Group();
      group.userData = { instance: inst, explode: centers.get(inst.id) ?? new Vector3() };
      group.position.set(...inst.position);
      group.quaternion.setFromEuler(eulerOf(inst.rotation));
      add(inst.partId, inst.id, group);
      target.add(group);
    }
    if (spec.explode > 0) {
      for (const child of target.children) {
        const offset = child.userData.explode as Vector3 | undefined;
        if (offset) child.position.addScaledVector(offset, spec.explode);
      }
    }
    if (technical) {
      // En los planos, el ensamblaje sin movimiento ni explosión.
      for (const child of target.children) {
        const inst = child.userData.instance as Instance | undefined;
        if (inst) child.position.set(...inst.position);
      }
    }
  }

  /** Vectores de explosión: desde el centro del ensamblaje hacia el centro de cada componente. */
  private instanceCenters(instances: readonly Instance[]): Map<string, Vector3> {
    const centers = new Map<string, Vector3>();
    const all = new Box3();
    for (const inst of instances) {
      const g = this.geometries.get(inst.partId);
      if (!g || inst.hidden) continue;
      const c = g.box
        .getCenter(new Vector3())
        .applyEuler(eulerOf(inst.rotation))
        .add(new Vector3(...inst.position));
      centers.set(inst.id, c);
      all.expandByPoint(c);
    }
    const center = all.isEmpty() ? new Vector3() : all.getCenter(new Vector3());
    const span = all.isEmpty() ? 100 : Math.max(all.getSize(new Vector3()).length(), 60);
    let i = 0;
    for (const [id, c] of centers) {
      const d = c.clone().sub(center);
      if (d.length() < span * 0.05) d.set(0, 0, 1).multiplyScalar(span * 0.4 * (i % 2 ? -1 : 1));
      else d.normalize().multiplyScalar(span * 0.6);
      centers.set(id, d);
      i++;
    }
    return centers;
  }

  /**
   * Compila en segundo plano los shaders del modelado mientras el usuario elige plantilla:
   * con KHR_parallel_shader_compile no bloquea, y el primer dibujo de la pieza ya no espera.
   */
  private warmUp(): void {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
    geometry.setAttribute('normal', new Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
    geometry.setAttribute('color', new Float32BufferAttribute([1, 1, 1, 1, 1, 1, 1, 1, 1], 3));
    const surface = new MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.2,
      roughness: 0.5,
      polygonOffset: true,
    });
    const edges = new LineBasicMaterial({ color: 0x16202c });
    const group = new Group();
    group.add(new Mesh(geometry, surface), new LineSegments(geometry, edges));
    this.scene.add(group);
    const done = () => {
      this.scene.remove(group);
      geometry.dispose();
      surface.dispose();
      edges.dispose();
    };
    this.renderer.compileAsync(this.scene, this.camera).then(done, done);
  }

  private surfaceMaterial(partId: string, instanceId: string | null, pool: Material[]): Material {
    const look = this.appearance.get(partId) ?? { color: '#9aa4b0', metalness: 0, roughness: 0.5 };
    const physical = this.render.enabled;
    const clipping = this.section.enabled ? [this.clip] : null;
    const selected =
      instanceId !== null && (instanceId === this.selectedInstance || instanceId === this.hoverInstance);
    // Modelado: material estándar (shader más corto, compila y dibuja antes); render: físico con laca.
    const options = {
      color: 0xffffff,
      vertexColors: true,
      metalness: physical ? look.metalness : Math.min(look.metalness, 0.35),
      roughness: physical ? look.roughness : Math.max(look.roughness, 0.45),
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      clippingPlanes: clipping,
      transparent: this.style === 'xray',
      opacity: this.style === 'xray' ? 0.22 : 1,
      depthWrite: this.style !== 'xray',
      emissive: selected ? (instanceId === this.selectedInstance ? SELECT : HOVER) : new Color(0),
      emissiveIntensity: selected ? 0.35 : 0,
    };
    const mat = physical
      ? new MeshPhysicalMaterial({
          ...options,
          clearcoat: look.metalness < 0.5 ? 0.35 : 0,
          clearcoatRoughness: 0.3,
        })
      : new MeshStandardMaterial(options);
    if (this.section.enabled) mat.side = 0; // cara frontal; la tapa usa la cara trasera
    if (this.style === 'wireframe') mat.visible = false;
    pool.push(mat);
    return mat;
  }

  /** Colores por vértice: color de la pieza; selección y preselección de operación encima. */
  private paint(partId: string): void {
    const g = this.geometries.get(partId);
    if (!g) return;
    const look = this.appearance.get(partId);
    const base = new Color(look?.color ?? '#9aa4b0');
    const partMode = this.spec?.mode === 'part';
    const sel = partMode && this.selectedFeature ? g.mesh.featureIds.indexOf(this.selectedFeature) : -1;
    const tri = g.mesh.triFeature;
    const c = g.colors;
    const blend = (target: Color, k: number) => base.clone().lerp(target, k);
    // Con una cara o arista elegida, la operación a la que pertenece queda apenas teñida.
    const marked = this.marks.edges.length + this.marks.faces.length > 0;
    const selC = blend(SELECT, marked ? 0.16 : 0.62);
    for (let t = 0; t < tri.length; t++) {
      const f = tri[t];
      const color = f === sel && sel >= 0 ? selC : base;
      for (let k = 0; k < 3; k++) {
        const o = t * 9 + k * 3;
        c[o] = color.r;
        c[o + 1] = color.g;
        c[o + 2] = color.b;
      }
    }
    const attr = g.geometry.getAttribute('color') as BufferAttribute;
    attr.needsUpdate = true;
  }

  private repaintAll(): void {
    for (const id of this.geometries.keys()) this.paint(id);
    if (this.spec?.mode === 'assembly') this.rebuild();
    else this.requestRender();
  }

  private applyMotion(): void {
    if (this.spec?.mode !== 'assembly') return;
    const explode = this.spec.explode;
    for (const child of this.model.children) {
      const inst = child.userData.instance as Instance | undefined;
      if (!inst) continue;
      const base = new Quaternion().setFromEuler(eulerOf(inst.rotation));
      const pos = new Vector3(...inst.position);
      const offset = child.userData.explode as Vector3 | undefined;
      if (offset) pos.addScaledVector(offset, explode);
      const m = inst.motion;
      const axis = new Vector3(m.axis === 'x' ? 1 : 0, m.axis === 'y' ? 1 : 0, m.axis === 'z' ? 1 : 0);
      if (m.type === 'rotate') {
        const angle = (m.phase + m.speed * 6 * this.simTime) * DEG; // rpm → grados/s = rpm·6
        child.quaternion.copy(base).multiply(new Quaternion().setFromAxisAngle(axis, angle));
        child.position.copy(pos);
      } else if (m.type === 'slide' && m.range > 0) {
        const w = (2 * Math.abs(m.speed)) / m.range;
        const s = (m.range / 2) * (1 - Math.cos(w * this.simTime + m.phase * DEG));
        child.quaternion.copy(base);
        child.position.copy(pos).addScaledVector(axis.applyQuaternion(base), s * Math.sign(m.speed || 1));
      } else {
        child.quaternion.copy(base);
        child.position.copy(pos);
      }
    }
  }

  /* ── Internos: interacción ───────────────────────────────────────────────────────────── */

  private setPointer(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
  }

  /** Primer punto de la pieza que toca el rayo actual. */
  private firstHit() {
    const targets: Object3D[] = [];
    this.model.traverse((o) => {
      if (o instanceof Mesh && o.userData.primary) targets.push(o);
    });
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.find((h) => !this.section.enabled || this.clip.distanceToPoint(h.point) >= -1e-6);
  }

  private pick(
    event: PointerEvent,
  ): { hit: PickResult; point: Vector3; distance: number; face: number } | null {
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const first = this.firstHit();
    if (first?.faceIndex == null) return null;
    const data = first.object.userData as { partId: string; instanceId: string | null };
    const g = this.geometries.get(data.partId);
    const fi = g?.mesh.triFeature[first.faceIndex];
    const featureId = fi !== undefined && fi !== 0xffff ? (g?.mesh.featureIds[fi] ?? null) : null;
    const n = first.face
      ? first.face.normal.clone().transformDirection(first.object.matrixWorld)
      : new Vector3(0, 0, 1);
    const round = (v: number) => Math.round(v * 1e4) / 1e4;
    return {
      hit: {
        partId: data.partId,
        featureId,
        instanceId: data.instanceId,
        point: [round(first.point.x), round(first.point.y), round(first.point.z)],
        normal: [round(n.x), round(n.y), round(n.z)],
      },
      point: first.point,
      distance: first.distance,
      face: g?.mesh.pick.triFace[first.faceIndex] ?? -1,
    };
  }

  /** Plano de origen bajo el puntero (en modo «elige un plano»). */
  private pickPlane(event: PointerEvent): { plane: OriginPlane; distance: number } | null {
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.planeLayer.children, false);
    const first = hits[0];
    return first ? { plane: first.object.userData.plane as OriginPlane, distance: first.distance } : null;
  }

  /** Lo que está más cerca bajo el puntero: una cara de la pieza o un plano de origen visible. */
  private under(event: PointerEvent): { hit: PickResult | null; plane: OriginPlane | null } {
    const face = this.pick(event);
    const plane = this.planesShown ? this.pickPlane(event) : null;
    if (plane && (!face || plane.distance < face.distance)) return { hit: null, plane: plane.plane };
    if (this.spec?.mode !== 'part') return { hit: face?.hit ?? null, plane: null };
    const marked = this.markAt(event, face?.distance ?? Infinity);
    const chain = this.edgeAt(event);
    const sub = chain >= 0 ? this.pickedEdge(chain) : face ? this.pickedFace(face.face, face.hit) : null;
    if (!face && !sub && !marked) return { hit: null, plane: null };
    const hit = face?.hit ?? { partId: this.spec.partId, featureId: null, instanceId: null };
    return {
      hit: {
        ...hit,
        ...(sub ? { sub } : {}),
        ...(marked ? { marked } : {}),
        additive: event.shiftKey || event.metaKey,
      },
      plane: null,
    };
  }

  private setHoverPlane(plane: OriginPlane | null): void {
    if (plane === this.hoverPlane) return;
    this.hoverPlane = plane;
    for (const child of this.planeLayer.children) {
      if (!(child instanceof Mesh)) continue;
      (child.material as MeshBasicMaterial).opacity = this.planeOpacity(child.userData.plane as OriginPlane);
    }
    this.requestRender();
  }

  private readonly onPointerDown = (event: PointerEvent) => {
    // En Mac, Control + clic es el clic derecho (llega como botón principal con ctrlKey).
    const secondary = event.button === 2 || (event.button === 0 && event.ctrlKey);
    this.downAt = { x: event.clientX, y: event.clientY, t: event.timeStamp, secondary };
    if (secondary || event.button !== 0 || !this.manip) return;
    // ¿Se tomó la flecha de la extrusión?
    this.setPointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const grips: Object3D[] = [];
    this.manipLayer.traverse((o) => {
      if (o instanceof Mesh) grips.push(o);
    });
    if (!this.raycaster.intersectObjects(grips, false).length) return;
    const at = this.axisParam(event);
    this.manipDrag = {
      pointerId: event.pointerId,
      length: this.manip.length,
      offset: at === null ? 0 : at - this.manip.length,
    };
    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(event.pointerId);
    event.stopImmediatePropagation();
  };

  private readonly onPointerUp = (event: PointerEvent) => {
    const down = this.downAt;
    this.downAt = null;
    if (this.manipDrag) {
      const length = this.manipDrag.length;
      this.manipDrag = null;
      this.controls.enabled = true;
      // Un clic sin arrastrar sobre la flecha es para lo que hay debajo (una zona, una arista…).
      const moved =
        !down ||
        length !== this.manip?.length ||
        Math.hypot(event.clientX - down.x, event.clientY - down.y) > 5;
      if (moved) this.callbacks.onManipulate?.(length, true);
      this.drawManipulator();
      if (moved) return;
    }
    if (!down) return;
    const still = Math.hypot(event.clientX - down.x, event.clientY - down.y) <= (down.secondary ? 8 : 5);
    if (down.secondary) {
      if (!still) return;
      const { hit, plane } = this.under(event);
      this.callbacks.onContext?.(hit, event.clientX, event.clientY, plane);
      return;
    }
    if (event.button !== 0) return;
    if (!still || event.timeStamp - down.t > 600) return;
    if (this.planePicking) {
      const plane = this.pickPlane(event);
      const face = this.pick(event);
      if (face?.hit.point && face.hit.normal && (!plane || face.distance <= plane.distance))
        this.callbacks.onPlane?.({ kind: 'face', point: face.hit.point, normal: face.hit.normal });
      else if (plane) this.callbacks.onPlane?.({ kind: 'origin', plane: plane.plane });
      return;
    }
    if (!this.measuring) {
      const region = this.regionAt(event);
      if (region >= 0) {
        this.callbacks.onRegion?.(region);
        return;
      }
    }
    const found = this.pick(event);
    if (this.measuring) {
      if (!found) return;
      if (this.measurePoints.length >= 2) this.measurePoints = [];
      this.measurePoints.push([found.point.x, found.point.y, found.point.z]);
      this.drawMeasure();
      this.callbacks.onMeasure(this.measurePoints);
      return;
    }
    const { hit, plane } = this.under(event);
    this.callbacks.onPick(hit, plane);
  };

  private readonly onPointerMove = (event: PointerEvent) => {
    if (this.manipDrag) {
      const t = this.axisParam(event);
      if (t === null) return;
      // Pasos de 0,5 mm (como el ajuste a la rejilla), nunca por debajo de 0,1 mm.
      const raw = Math.round((t - this.manipDrag.offset) * 2) / 2;
      const length = this.manip?.signed ? raw : Math.max(0.1, raw);
      if (length === this.manipDrag.length) return;
      this.manipDrag.length = length;
      this.drawManipulator(length);
      this.callbacks.onManipulate?.(length, false);
      return;
    }
    if (event.buttons !== 0 || this.hoverQueued || this.measuring) return;
    this.hoverQueued = true;
    requestAnimationFrame(() => {
      this.hoverQueued = false;
      if (this.disposed) return;
      const tris = [...this.geometries.values()].reduce((n, g) => n + g.mesh.stats.triangles, 0);
      if (tris > 400_000) return; // modelos enormes: sin preselección para no perder fluidez
      const found = this.pick(event);
      if (this.planesShown) {
        const plane = this.pickPlane(event);
        this.setHoverPlane(plane && (!found || plane.distance < found.distance) ? plane.plane : null);
      }
      if (this.spec?.mode === 'part') {
        // Al modelar se resalta la arista o la cara concreta, no la operación entera.
        const region = this.regionAt(event);
        this.setHoverRegion(region);
        if (region >= 0 || this.hoverPlane || this.planePicking) this.setHoverSub(null, '');
        else {
          const chain = this.edgeAt(event);
          const face = found?.face ?? -1;
          if (chain >= 0)
            this.setHoverSub(
              () => edgeOverlay(this.pickedEdge(chain)?.lines ?? [], HOVER, 4),
              `e${String(chain)}`,
            );
          else if (face >= 0)
            this.setHoverSub(() => faceOverlay(this.faceTriangles(face), HOVER, 0.4), `f${String(face)}`);
          else this.setHoverSub(null, '');
          this.renderer.domElement.style.cursor = chain >= 0 || face >= 0 ? 'pointer' : '';
        }
        if (region < 0 && this.planePicking) this.renderer.domElement.style.cursor = 'crosshair';
        return;
      }
      const instance = this.spec?.mode === 'assembly' ? (found?.hit.instanceId ?? null) : null;
      if (instance === this.hoverInstance) return;
      this.hoverInstance = instance;
      this.renderer.domElement.style.cursor = found ? 'pointer' : '';
      this.repaintAll();
    });
  };

  private readonly onPointerLeave = () => {
    this.setHoverPlane(null);
    this.setHoverSub(null, '');
    this.setHoverRegion(-1);
    if (!this.hoverInstance) return;
    this.hoverInstance = null;
    this.repaintAll();
  };

  private drawMeasure(): void {
    for (const child of [...this.overlay.children]) {
      this.overlay.remove(child);
      if (child instanceof Mesh || child instanceof LineSegments) {
        (child.geometry as BufferGeometry).dispose();
        const mat = child.material as Material | Material[];
        const mats: Material[] = Array.isArray(mat) ? mat : [mat];
        for (const m of mats) m.dispose();
      }
    }
    const box = this.modelBox();
    const r = box ? Math.max(box.getSize(new Vector3()).length() * 0.006, 0.3) : 1;
    for (const p of this.measurePoints) {
      const dot = new Mesh(
        new SphereGeometry(r, 16, 12),
        new MeshBasicMaterial({ color: 0xff6a00, depthTest: false }),
      );
      dot.position.set(...p);
      dot.renderOrder = 10;
      this.overlay.add(dot);
    }
    if (this.measurePoints.length === 2) {
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(new Float32Array(this.measurePoints.flat()), 3));
      const line = new LineSegments(geo, new LineBasicMaterial({ color: 0xff6a00, depthTest: false }));
      line.renderOrder = 10;
      this.overlay.add(line);
    }
    if (this.measurePoints.length < 2) this.setMeasureLabel('');
    this.requestRender();
  }

  private positionLabel(): void {
    if (this.label.hidden || this.measurePoints.length < 2) return;
    const a = new Vector3(...this.measurePoints[0]!);
    const b = new Vector3(...this.measurePoints[1]!);
    const mid = a.add(b).multiplyScalar(0.5).project(this.camera);
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.label.style.transform = `translate(${((mid.x + 1) / 2) * w}px, ${((1 - mid.y) / 2) * h}px) translate(-50%, -140%)`;
  }
}

/* ── Resaltados ──────────────────────────────────────────────────────────────────────────── */

function edgeOverlay(lines: readonly number[], color: Color, width: number): Mesh {
  const geo = new LineSegmentsGeometry();
  geo.setPositions([...lines]);
  const line = new LineSegments2(geo, new LineMaterial({ color, linewidth: width, depthTest: false }));
  line.renderOrder = 9;
  line.raycast = noRaycast;
  return line;
}

function faceOverlay(tris: readonly number[], color: Color, opacity: number): Mesh {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute([...tris], 3));
  const mesh = new Mesh(
    geo,
    new MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  mesh.renderOrder = 5;
  return mesh;
}

/* ── Utilidades ──────────────────────────────────────────────────────────────────────────── */

/** Nombre de un plano, dibujado como etiqueta que siempre mira a la cámara. */
function planeTag(text: string, height: number): Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = '600 44px system-ui, sans-serif';
  if (ctx) {
    ctx.font = font;
    canvas.width = Math.ceil(ctx.measureText(text).width) + 40;
    canvas.height = 72;
    ctx.font = font;
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.roundRect(0, 0, canvas.width, canvas.height, 18);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 20, 38);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  const sprite = new Sprite(
    new SpriteMaterial({ map, depthTest: false, transparent: true, toneMapped: false }),
  );
  sprite.scale.set((height * canvas.width) / canvas.height, height, 1);
  sprite.center.set(0, 1);
  sprite.renderOrder = 7;
  return sprite;
}

export function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p;
}

function edgeMaterial(
  normal: Texture,
  depth: Texture,
  w: number,
  h: number,
  range: number,
  shade: boolean,
): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      tNormal: { value: normal },
      tDepth: { value: depth },
      texel: { value: new Vector2(1 / w, 1 / h) },
      depthThreshold: { value: Math.max(0.0015, 0.35 / Math.max(range, 1)) },
      fill: { value: shade ? 0.955 : 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      #include <packing>
      uniform sampler2D tNormal;
      uniform sampler2D tDepth;
      uniform vec2 texel;
      uniform float depthThreshold;
      uniform float fill;
      varying vec2 vUv;
      float D(vec2 o) { return unpackRGBAToDepth(texture2D(tDepth, vUv + o * texel)); }
      vec3 N(vec2 o) { return normalize(texture2D(tNormal, vUv + o * texel).xyz * 2.0 - 1.0); }
      void main() {
        float dc = D(vec2(0.0));
        vec3 nc = N(vec2(0.0));
        bool bgc = dc > 0.9999;
        float edge = 0.0;
        vec2 offs[8];
        offs[0] = vec2(1.0, 0.0); offs[1] = vec2(-1.0, 0.0); offs[2] = vec2(0.0, 1.0); offs[3] = vec2(0.0, -1.0);
        offs[4] = vec2(1.0, 1.0); offs[5] = vec2(-1.0, -1.0); offs[6] = vec2(1.0, -1.0); offs[7] = vec2(-1.0, 1.0);
        for (int i = 0; i < 8; i++) {
          float d = D(offs[i]);
          bool bg = d > 0.9999;
          float w = i < 4 ? 1.0 : 0.6;
          if (bg != bgc) { edge = max(edge, w); continue; }
          if (bgc) continue;
          if (abs(d - dc) > depthThreshold) edge = max(edge, w);
          if (dot(N(offs[i]), nc) < 0.94) edge = max(edge, w * 0.9);
        }
        vec3 base = bgc ? vec3(1.0) : vec3(fill);
        gl_FragColor = vec4(mix(base, vec3(0.07, 0.09, 0.12), edge), 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
}
