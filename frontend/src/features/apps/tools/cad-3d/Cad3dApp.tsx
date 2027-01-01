import {
  ArrowLeftRight,
  ArrowUpFromLine,
  Boxes,
  Check,
  CheckCircle2,
  Combine,
  Cpu,
  Info,
  Loader2,
  PencilRuler,
  Rotate3d,
  X,
} from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useId, useMemo, useReducer, useRef, useState } from 'react';
import { useTheme } from '../../../../hooks/useTheme';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { ProjectBar } from '../../../workspace/ProjectBar';
import { useSaveShortcut, useSavedProject } from '../../../workspace/useSavedProject';
import { DrawingView, type DrawingResult } from './components/DrawingView';
import { formatNumber } from './lib/numbers';
import {
  AssemblyPanel,
  DrawingPanel,
  FeaturePanel,
  InstancePanel,
  PartPanel,
  RenderPanel,
  type BomRow,
} from './components/Panels';
import { Ribbon, type ExportFormat, type Mode } from './components/Ribbon';
import { SketchEditor, SketchShapePanel } from './components/SketchEditor';
import { TemplateDialog } from './components/TemplateDialog';
import { FeatureDialog } from './components/FeatureDialog';
import { ModifyDialog } from './components/ModifyDialog';
import { MarkingMenu, type MarkingMenuSpec } from './components/MarkingMenu';
import {
  assemblyMenu,
  draftMenu,
  edgeMenu,
  emptyMenu,
  featureMenu,
  pickItems,
  planeMenu,
  type MenuActions,
} from './components/contextMenus';
import { NumberField } from './components/fields';
import { AssemblyTree, FeatureTree } from './components/Trees';
import { Viewport, type KernelState } from './components/Viewport';
import {
  blankDocument,
  historyReducer,
  initHistory,
  must,
  nextName,
  parseDocument,
  updateFeature,
  updateInstance,
  updatePart,
} from './lib/document';
import {
  dataUrlBytes,
  drawingPdf,
  drawLayoutToCanvas,
  VIEW_KEYS,
  type PdfImage,
  type ViewKey,
} from './lib/drawing';
import {
  download,
  fileBase,
  placementMatrix,
  to3mf,
  toCsv,
  toObj,
  toStl,
  type ExportItem,
} from './lib/exporters';
import type { Interference, PartMesh, SketchRegion } from './lib/kernel';
import { createKernelClient, type KernelClient } from './lib/kernelClient';
import {
  dependents,
  FEATURE_SPECS,
  isRepeatable,
  LIMITS,
  MATERIALS,
  newFeature,
  newId,
  newInstance,
  newPart,
  num,
  openSketches,
  type CadDocument,
  type EdgeRef,
  type Feature,
  type FeatureKind,
  type Instance,
  type Part,
  type Profile,
} from './lib/model';
import { templateDocument, type TemplateId, type TemplateNames } from './lib/templates';
import type {
  Appearance,
  CadViewer,
  Marks,
  Picked,
  PickResult,
  RegionDisplay,
  PlaneDisplay,
  PlanePick,
  RenderSettings,
  SceneSpec,
  SketchOverlay,
  SketchView,
} from './lib/viewer';
import { mateFaces, type FacePick, type MateKind } from './lib/mate';
import {
  matchOriginPlane,
  originPlacement,
  type Placement,
  placementOnPlane,
  worldToSketch,
  type OriginPlane,
} from './lib/planes';
import { cloneProfile, inTriangles, shapeContour } from './lib/sketch';
import {
  applyDraft,
  circleCenter,
  cutFlip,
  draftReady,
  extrudeManipulator,
  faceManipulator,
  hasDraft,
  holePlacement,
  isModify,
  picksEdges,
  previewDraft,
  type DraftKind,
  type FeatureDraft,
  type ModifyKind,
} from './lib/workflow';
import { CAD_TEXTS, type CadTexts } from './texts';
import styles from './Cad3dApp.module.css';

// El manual (texto + capturas) solo se descarga cuando el usuario lo abre.
const ManualDialog = lazy(() => import('./manual/ManualDialog'));

interface Notice {
  readonly kind: 'ok' | 'error' | 'info';
  readonly text: string;
}

const NO_PICKS: readonly Picked[] = [];
/** ¿Es la misma arista o cara? (misma malla: basta comparar su geometría) */
const samePick = (a: Picked, b: Picked) => {
  const x = a.kind === 'edge' ? a.lines : a.tris;
  const y = b.kind === 'edge' ? b.lines : b.tris;
  return a.kind === b.kind && x.length === y.length && x.slice(0, 9).every((v, i) => v === y[i]);
};
const sameEdge = (a: EdgeRef, b: EdgeRef) =>
  JSON.stringify([a.p, a.n1, a.n2]) === JSON.stringify([b.p, b.n1, b.n2]);
/** Aristas de lo elegido: las sueltas y el borde de cada cara. */
const edgesOf = (items: readonly Picked[]): EdgeRef[] =>
  items
    .flatMap((x) => (x.kind === 'edge' ? [x.ref] : x.borders.map((b) => b.ref)))
    .filter((r, i, all) => all.findIndex((q) => sameEdge(q, r)) === i);

const templateNames = (tx: CadTexts): TemplateNames => ({
  part: tx.partName,
  kinds: tx.kinds,
  templates: tx.templates.items,
  parts: tx.names,
  rib: tx.names.rib,
  hub: tx.names.hub,
  bore: tx.names.bore,
});

/** Copia profunda de una pieza con identificadores nuevos (y referencias de patrones reasignadas). */
function clonePart(part: Part, name: string): Part {
  const ids = new Map(part.features.map((f) => [f.id, newId('f')]));
  const owner = (key: 'f' | 'f1' | 'f2', id: string | undefined) => {
    const next = id === undefined ? undefined : ids.get(id);
    return next ? { [key]: next } : {};
  };
  return {
    ...part,
    id: newId('p'),
    name,
    features: part.features.map((f) => ({
      ...f,
      id: must(ids.get(f.id)),
      params:
        typeof f.params.source === 'string' && ids.has(f.params.source)
          ? { ...f.params, source: must(ids.get(f.params.source)) }
          : f.params,
      ...(f.profile ? { profile: cloneProfile(f.profile) } : {}),
      ...(f.edges
        ? { edges: f.edges.map((e) => ({ ...e, ...owner('f1', e.f1), ...owner('f2', e.f2) })) }
        : {}),
      ...(f.faces ? { faces: f.faces.map((e) => ({ ...e, ...owner('f', e.f) })) } : {}),
    })),
  };
}

/** Plano del croquis en edición (estable mientras solo cambian las figuras). */
function useSketchPlacement(feature: Feature | undefined): Placement | null {
  const position = feature?.profile ? feature.position : null;
  const rotation = feature?.profile ? feature.rotation : null;
  return useMemo(() => (position && rotation ? { position, rotation } : null), [position, rotation]);
}

export function Cad3dApp() {
  const { locale } = useI18n();
  const tx = CAD_TEXTS[locale];
  const { resolved } = useTheme();
  const dark = resolved === 'dark';

  const [history, dispatch] = useReducer(historyReducer, undefined, () =>
    initHistory(blankDocument(tx.defaultName, `${tx.partName} 1`)),
  );
  const doc = history.doc;
  const project = useSavedProject('cad3d', doc, tx.defaultName);

  const [mode, setMode] = useState<Mode>('part');
  const [activePartId, setActivePartId] = useState(must(doc.parts[0]).id);
  const [selectedFeature, setSelectedFeature] = useState<string | null>(null);
  const [selectedInstance, setSelectedInstance] = useState<string | null>(null);
  const [sketchFeature, setSketchFeature] = useState<string | null>(null);
  const [sketchShape, setSketchShape] = useState<string | null>(null);
  const [templatesOpen, setTemplatesOpen] = useState(true);
  /** «Elige un plano» para un croquis nuevo; `then` abre esa operación al terminar el croquis. */
  const [planePick, setPlanePick] = useState<{ then: DraftKind | null } | null>(null);
  /** Planos de origen: siempre a la vista en una pieza vacía; después, si se piden. */
  const [planesOn, setPlanesOn] = useState(false);
  const [selectedPlane, setSelectedPlane] = useState<OriginPlane | null>(null);
  /** «Unir caras» en curso: la primera cara elegida es la del componente que se mueve. */
  const [mate, setMate] = useState<{ first: FacePick | null; kind: MateKind; offset: number } | null>(null);
  const [sketchThen, setSketchThen] = useState<DraftKind | null>(null);
  const [draft, setDraft] = useState<FeatureDraft | null>(null);
  const [readySketch, setReadySketch] = useState<string | null>(null);
  /** Aristas y caras elegidas; valen solo para la malla (`key`) en que se eligieron. */
  const [picks, setPicks] = useState<{ key: string; items: readonly Picked[] } | null>(null);
  /** Zonas del croquis de la operación en curso. */
  const [zoneState, setZones] = useState<{ profile: Profile; list: readonly SketchRegion[] } | null>(null);
  /** Operación recién creada cuyo croquis tiene zonas sin usar. */
  const [leftover, setLeftover] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<MarkingMenuSpec | null>(null);
  const [manual, setManual] = useState<{ open: boolean; chapter: string | null; loaded: boolean }>({
    open: false,
    chapter: null,
    loaded: false,
  });
  const openManual = (chapter: string | null = null) => {
    setManual({ open: true, chapter, loaded: true });
  };
  const [render, setRender] = useState<RenderSettings>({
    enabled: false,
    environment: 'studio',
    exposure: 1,
    shadows: true,
    turntable: false,
  });
  const [renderScope, setRenderScope] = useState<'part' | 'assembly'>('part');
  const [playing, setPlaying] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1);
  const [explode, setExplode] = useState(0);
  const [interferenceState, setInterference] = useState<{
    list: readonly Interference[];
    parts: CadDocument['parts'];
    instances: CadDocument['instances'];
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [viewer, setViewer] = useState<CadViewer | null>(null);
  const [drawingResult, setDrawingResult] = useState<DrawingResult | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollPending = useRef(false);
  const nameId = useId();

  /* ── Núcleo geométrico (worker) ──────────────────────────────────────────────────────── */

  const clientRef = useRef<KernelClient | null>(null);
  const [kernel, setKernel] = useState<KernelState>(() =>
    typeof Worker === 'undefined' ? 'unavailable' : 'loading',
  );
  const [kernelMessage, setKernelMessage] = useState('');
  const [computing, setComputing] = useState(false);
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [allMeshes, setMeshes] = useState<ReadonlyMap<string, PartMesh>>(new Map());

  // Solo mallas de piezas que siguen en el documento.
  const meshes = useMemo(() => {
    const alive = new Set(doc.parts.map((p) => p.id));
    return [...allMeshes.keys()].every((id) => alive.has(id))
      ? allMeshes
      : new Map([...allMeshes].filter(([id]) => alive.has(id)));
  }, [allMeshes, doc.parts]);

  useEffect(() => {
    const client = createKernelClient({
      onReady: () => {
        setKernel('ready');
      },
      onFailed: (message) => {
        setKernel('failed');
        setKernelMessage(message);
      },
      onBusy: setComputing,
      onResult: (result) => {
        setLastMs(result.ms);
        setMeshes((prev) => {
          const next = new Map(prev);
          for (const m of result.meshes) next.set(m.partId, m);
          for (const u of result.unchanged) {
            const m = next.get(u.partId);
            if (m && JSON.stringify(m.issues) !== JSON.stringify(u.issues))
              next.set(u.partId, { ...m, issues: u.issues });
          }
          return next;
        });
      },
    });
    clientRef.current = client;
    return () => {
      client?.dispose();
      clientRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!scrollPending.current || !allMeshes.size) return;
    scrollPending.current = false;
    const t = window.setTimeout(() => {
      rootRef.current?.scrollIntoView({ block: 'end' });
    }, 60);
    return () => {
      window.clearTimeout(t);
    };
  }, [allMeshes]);

  // Con una extrusión en curso se calcula la vista previa (el documento no cambia hasta Aceptar).
  const previewParts = useMemo(
    () => (draft ? previewDraft(doc, activePartId, draft).parts : doc.parts),
    [doc, activePartId, draft],
  );
  useEffect(() => {
    clientRef.current?.evaluate(previewParts, doc.quality);
  }, [previewParts, doc.quality]);

  /* ── Derivados ───────────────────────────────────────────────────────────────────────── */

  // Memorizada: el compilador de React la trata como inmutable (must() devolvería un valor «mutable»).
  const part = useMemo(
    () => doc.parts.find((p) => p.id === activePartId) ?? must(doc.parts[0]),
    [doc.parts, activePartId],
  );
  const feature = part.features.find((f) => f.id === selectedFeature) ?? null;
  const instance = doc.instances.find((i) => i.id === selectedInstance) ?? null;
  const sketching = sketchFeature ? part.features.find((f) => f.id === sketchFeature) : undefined;
  const partMesh = meshes.get(part.id);
  const issues = partMesh?.issues ?? {};
  const draftFeature = draft
    ? (draft.fresh ?? part.features.find((f) => f.id === draft.targetId))
    : undefined;
  const picked =
    mode === 'part' && !draft && !sketching && picks && picks.key === partMesh?.key ? picks.items : NO_PICKS;
  const lastFace = picked.findLast((x) => x.kind === 'face' && x.planar);
  const pickedFace = lastFace?.kind === 'face' ? lastFace : undefined;

  const zoneProfile =
    draft?.kind === 'extrude' || draft?.kind === 'revolve' ? draftFeature?.profile : undefined;
  useEffect(() => {
    if (!zoneProfile) return;
    let alive = true;
    clientRef.current?.regions(zoneProfile, doc.quality).then(
      (list) => {
        if (alive) setZones({ profile: zoneProfile, list });
      },
      () => undefined, // sin zonas: se extruye el perfil completo
    );
    return () => {
      alive = false;
    };
  }, [zoneProfile, doc.quality]);
  const zones =
    zoneProfile && zoneState?.profile === zoneProfile && zoneState.list.length > 1 ? zoneState.list : null;
  const draftRegions = draft?.regions;
  const chosenZones = useMemo(
    () => (zones ?? []).map((z) => (draftRegions ? draftRegions.some((p) => inTriangles(p, z.tris)) : z.on)),
    [zones, draftRegions],
  );

  const appearances = useMemo(() => {
    const map = new Map<string, Appearance>();
    for (const p of doc.parts) {
      const m = MATERIALS[p.material];
      map.set(p.id, { color: p.color, metalness: m.metalness, roughness: m.roughness });
    }
    return map;
  }, [doc.parts]);

  const showAssembly =
    mode === 'assembly' || (mode === 'render' && renderScope === 'assembly' && doc.instances.length > 0);
  const scene: SceneSpec = useMemo(
    () =>
      showAssembly
        ? { mode: 'assembly', instances: doc.instances, explode }
        : { mode: 'part', partId: part.id },
    [showAssembly, doc.instances, explode, part.id],
  );
  const renderSettings = useMemo(() => ({ ...render, enabled: mode === 'render' }), [render, mode]);

  const bom: BomRow[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const i of doc.instances) counts.set(i.partId, (counts.get(i.partId) ?? 0) + 1);
    return doc.parts
      .filter((p) => counts.has(p.id))
      .map((p) => ({
        part: p,
        count: counts.get(p.id) ?? 0,
        unitMass: ((meshes.get(p.id)?.stats.volume ?? 0) / 1000) * MATERIALS[p.material].density,
      }));
  }, [doc.parts, doc.instances, meshes]);

  /* ── Cambios del documento ───────────────────────────────────────────────────────────── */

  const change = useCallback((next: CadDocument, key?: string) => {
    dispatch({ type: 'change', doc: next, ...(key ? { key } : {}) });
  }, []);
  const say = useCallback((kind: Notice['kind'], text: string) => {
    setNotice({ kind, text });
  }, []);
  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(
      () => {
        setNotice(null);
      },
      notice.kind === 'error' ? 7000 : 4000,
    );
    return () => {
      window.clearTimeout(t);
    };
  }, [notice]);
  // El resultado solo vale para la geometría con que se calculó.
  const interference =
    interferenceState?.parts === doc.parts && interferenceState.instances === doc.instances
      ? interferenceState.list
      : null;

  const reset = (next: CadDocument) => {
    dispatch({ type: 'reset', doc: next });
    setActivePartId(must(next.parts[0]).id);
    setSelectedFeature(null);
    setSelectedInstance(null);
    setSketchFeature(null);
    setDraft(null);
    setPlanePick(null);
    setSelectedPlane(null);
    setMate(null);
    setReadySketch(null);
    setPicks(null);
    setLeftover(null);
    setPlaying(false);
    setExplode(0);
    setMode(next.instances.length && next.parts.length > 1 ? 'assembly' : 'part');
    setRenderScope(next.instances.length ? 'assembly' : 'part');
  };

  const pickTemplate = (id: TemplateId) => {
    const next = templateDocument(id, templateNames(tx));
    project.startNew(next);
    reset(next);
    // Pieza en blanco: se empieza eligiendo el plano del primer croquis (como «Iniciar boceto 2D»).
    if (id === 'blank') {
      setPlanePick({ then: null });
      window.setTimeout(() => rootRef.current?.scrollIntoView({ block: 'end' }), 60);
    }
    setTemplatesOpen(false);
    // El espacio de trabajo se lleva entero a la vista cuando llega la primera geometría (diseño ya estable).
    scrollPending.current = id !== 'blank';
  };

  const editFeature = (id: string, fn: (f: Feature) => Feature, key?: string) => {
    change(updateFeature(doc, part.id, id, fn), key);
  };
  const editPart = (fn: (p: Part) => Part, key: string) => {
    change(updatePart(doc, part.id, fn), key);
  };

  const setModeSafe = (m: Mode) => {
    setSketchFeature(null);
    setDraft(null);
    setPlanePick(null);
    setSelectedPlane(null);
    setMate(null);
    if (m === 'assembly' && !doc.instances.length) {
      const inst = newInstance(part, nextName(part.name, []));
      change({ ...doc, instances: [inst] });
    }
    if (m !== 'assembly') setPlaying(false);
    if (m === 'render' && mode === 'assembly') setRenderScope('assembly');
    if (m === 'render' && mode === 'part') setRenderScope('part');
    setMode(m);
  };

  /** Paso 1: elegir el plano (de origen o una cara). */
  const startSketch = (then: DraftKind | null) => {
    if (part.features.length >= LIMITS.features) return;
    if (mode !== 'part') setModeSafe('part');
    setDraft(null);
    setReadySketch(null);
    // Con un plano ya seleccionado no se vuelve a preguntar.
    if (selectedPlane) createSketch({ kind: 'origin', plane: selectedPlane }, then);
    else if (pickedFace)
      createSketch({ kind: 'face', point: pickedFace.ref.p, normal: pickedFace.ref.n }, then);
    else setPlanePick({ then });
  };

  /** Paso 2: crear el croquis sobre el plano elegido y abrir el editor. */
  const createSketch = (pick: PlanePick, then: DraftKind | null) => {
    const placement =
      pick.kind === 'origin' ? originPlacement(pick.plane) : placementOnPlane(pick.point, pick.normal);
    const name = nextName(
      tx.planes.name,
      // También cuentan los croquis que ya son parte de una operación.
      part.features.flatMap((f) => (f.sketch ? [f.name, f.sketch.name] : [f.name])),
    );
    const f = newFeature('sketch', name, { position: placement.position, rotation: placement.rotation });
    // Siempre al final: se dibuja sobre la pieza tal como se ve.
    change(updatePart(doc, part.id, (p) => ({ ...p, features: [...p.features, f] })));
    setPicks(null);
    setLeftover(null);
    setPlanePick(null);
    setSelectedPlane(null);
    setSelectedFeature(f.id);
    setSketchFeature(f.id);
    setSketchShape(null);
    setSketchThen(then);
  };

  /** Paso 3: «Terminar croquis». Un croquis vacío se descarta; si venía de Extruir, se abre el panel. */
  const finishSketch = () => {
    const f = sketching;
    const then = sketchThen;
    setSketchFeature(null);
    setSketchThen(null);
    if (!f) return;
    if (f.kind !== 'sketch') return;
    if (!f.profile?.shapes.length) {
      change(updatePart(doc, part.id, (p) => ({ ...p, features: p.features.filter((x) => x.id !== f.id) })));
      setSelectedFeature(null);
      say('info', tx.sketch.emptyRemoved);
      return;
    }
    setSelectedFeature(f.id);
    if (then) startDraft(then, f.id);
    else setReadySketch(f.id);
  };

  /** Paso 4: extrusión o revolución en curso, con vista previa, sobre un croquis sin usar. */
  const startDraft = (kind: DraftKind, fromId?: string) => {
    const open = openSketches(part.features);
    const sketch =
      open.find((f) => f.id === fromId) ??
      open.find((f) => f.id === selectedFeature) ??
      open.find((f) => f.id === readySketch) ??
      open.at(-1);
    if (!sketch) {
      startSketch(kind);
      return;
    }
    if (mode !== 'part') setModeSafe('part');
    setPlanePick(null);
    setReadySketch(null);
    setPicks(null);
    setLeftover(null);
    setSelectedFeature(sketch.id);
    setDraft({
      kind,
      mode: 'create',
      targetId: sketch.id,
      name: nextName(
        tx.kinds[kind],
        part.features.map((f) => f.name),
      ),
      op: 'add',
      params: { ...FEATURE_SPECS[kind].defaults },
      directionSet: false,
    });
  };

  const editDraft = (id: string) => {
    const f = part.features.find((x) => x.id === id);
    if (!f) return;
    if (!hasDraft(f.kind)) return;
    if (mode !== 'part') setModeSafe('part');
    setSelectedFeature(f.id);
    setDraft({
      kind: f.kind,
      mode: 'edit',
      targetId: f.id,
      name: f.name,
      op: f.op,
      params: f.params,
      directionSet: true,
      ...(f.regions ? { regions: f.regions } : {}),
      ...(f.edges ? { edges: f.edges } : {}),
      ...(f.faces ? { faces: f.faces } : {}),
    });
  };

  const freshName = (kind: FeatureKind) =>
    nextName(
      tx.kinds[kind],
      part.features.map((f) => f.name),
    );

  /** Redondeo, chaflán, vaciado o empujar cara, con lo que ya esté elegido en la vista. */
  const startModify = (kind: ModifyKind) => {
    if (part.features.length >= LIMITS.features) return;
    if (!part.features.some((f) => !f.suppressed && !FEATURE_SPECS[f.kind].construction)) {
      say('error', tx.modify.needSolid);
      return;
    }
    if (mode !== 'part') setModeSafe('part');
    const name = freshName(kind);
    const fresh = newFeature(kind, name);
    setPlanePick(null);
    setSelectedPlane(null);
    setReadySketch(null);
    setPicks(null);
    setLeftover(null);
    setSelectedFeature(null);
    setDraft({
      kind,
      mode: 'create',
      targetId: fresh.id,
      fresh,
      name,
      op: 'add',
      params: fresh.params,
      directionSet: true,
      ...(picksEdges(kind)
        ? { edges: edgesOf(picked) }
        : { faces: picked.flatMap((x) => (x.kind === 'face' ? [x.ref] : [])) }),
    });
  };

  /** Otra extrusión con una copia del croquis de una operación (como compartir el boceto). */
  const reuseSketch = (id: string, pickZones = false) => {
    const src = part.features.find((f) => f.id === id);
    if (!src?.profile || part.features.length >= LIMITS.features) return;
    const name = freshName('extrude');
    const fresh = newFeature('extrude', name, {
      position: src.position,
      rotation: src.rotation,
      profile: cloneProfile(src.profile),
      sketch: { name: src.sketch?.name ?? src.name },
    });
    if (mode !== 'part') setModeSafe('part');
    setPlanePick(null);
    setReadySketch(null);
    setPicks(null);
    setLeftover(null);
    setSelectedFeature(null);
    setDraft({
      kind: 'extrude',
      mode: 'create',
      targetId: fresh.id,
      fresh,
      name,
      op: 'add',
      params: { ...fresh.params, symmetric: src.params.symmetric === true },
      directionSet: false,
      ...(pickZones ? { regions: [] } : {}),
    });
  };

  /** Perfil elegido en el panel: un croquis sin usar o el de otra operación. */
  const chooseProfile = (id: string) => {
    if (draft?.kind !== 'extrude' && draft?.kind !== 'revolve') return;
    if (openSketches(part.features).some((f) => f.id === id)) startDraft(draft.kind, id);
    else reuseSketch(id);
  };

  /** Clic en una zona del croquis: la primera vez usa solo esa; después suma o quita. */
  const toggleZone = (index: number) => {
    const zone = zones?.[index];
    if (!draft || !zone) return;
    // Sobre el estado más reciente: dos clics seguidos pueden llegar antes de volver a dibujar.
    setDraft((d) => {
      if (!d) return d;
      const now = d.regions;
      const regions = !now
        ? [zone.p]
        : now.some((p) => inTriangles(p, zone.tris))
          ? now.filter((p) => !inTriangles(p, zone.tris))
          : [...now, zone.p];
      return { ...d, regions };
    });
  };

  /** Clic en la pieza con el panel de una operación abierto: suma o quita aristas o caras. */
  const pickForDraft = (hit: PickResult | null) => {
    if (!draft || !hit || !isModify(draft.kind)) return;
    const { sub, marked } = hit;
    const without = <T,>(list: readonly T[] | undefined, i: number) => (list ?? []).filter((_, k) => k !== i);
    if (marked) {
      if (marked.kind === 'edge') setDraft({ ...draft, edges: without(draft.edges, marked.index) });
      else setDraft({ ...draft, faces: without(draft.faces, marked.index) });
      return;
    }
    if (!sub) return;
    if (picksEdges(draft.kind)) {
      const now = draft.edges ?? [];
      // Las aristas que crea la propia operación no estaban en la pieza de partida.
      const add = edgesOf([sub]).filter(
        (r) => r.f1 !== draft.targetId && r.f2 !== draft.targetId && !now.some((q) => sameEdge(q, r)),
      );
      if (add.length)
        setDraft((d) => {
          if (!d) return d;
          const have = d.edges ?? [];
          const fresh = add.filter((x) => !have.some((q) => sameEdge(q, x)));
          return { ...d, edges: [...have, ...fresh].slice(0, LIMITS.refs) };
        });
      return;
    }
    if (sub.kind !== 'face' || sub.ref.f === draft.targetId) return;
    const now = draft.faces ?? [];
    const shift = draft.kind === 'moveFace' ? num(draft.params.shift, 0) : 0;
    // La cara ya movida se ve desplazada: se reconoce por su plano.
    const same = now.findIndex(({ p, n }) => {
      const q = sub.ref;
      const height = (q.p[0] - p[0]) * n[0] + (q.p[1] - p[1]) * n[1] + (q.p[2] - p[2]) * n[2];
      return (
        q.n[0] * n[0] + q.n[1] * n[1] + q.n[2] * n[2] > 0.9999 &&
        Math.abs(height - shift) < 0.01 &&
        sub.planar
      );
    });
    setDraft({
      ...draft,
      faces: same >= 0 ? without(now, same) : [...now, sub.ref].slice(0, LIMITS.refs),
    });
  };

  /** Cambios del panel: al pasar a Corte sin dirección elegida, el corte se orienta hacia la pieza. */
  const changeDraft = (next: FeatureDraft) => {
    let d = next;
    if (draft && next.op !== draft.op && !next.directionSet && next.params.symmetric !== true) {
      const target = draftFeature;
      const flip =
        next.op === 'add'
          ? false
          : target
            ? cutFlip({ position: target.position, rotation: target.rotation }, partMesh?.stats.bbox)
            : false;
      d = { ...next, params: { ...next.params, flip } };
    }
    setDraft(d);
  };

  const acceptDraft = () => {
    if (!draft || !draftReady(draft)) return;
    change(applyDraft(doc, part.id, draft));
    setSelectedFeature(draft.targetId);
    if (draft.mode === 'create') {
      say('ok', format(tx.featureDialog.applied, { name: draft.name }));
      if (draft.kind === 'extrude' && draft.regions && chosenZones.includes(false))
        setLeftover(draft.targetId);
    }
    setDraft(null);
  };
  const cancelDraft = () => {
    if (draft?.mode === 'create' && !draft.fresh) setReadySketch(draft.targetId);
    setDraft(null);
  };

  const addFeature = (kind: FeatureKind) => {
    // Flujo de Inventor: croquis primero; la extrusión y la revolución consumen un croquis.
    if (kind === 'sketch') {
      startSketch(null);
      return;
    }
    if (kind === 'extrude' || kind === 'revolve' || kind === 'rib') {
      startDraft(kind);
      return;
    }
    if (isModify(kind)) {
      startModify(kind);
      return;
    }
    if (part.features.length >= LIMITS.features) return;
    // Se empezó con otra operación: ya no se está eligiendo el plano de un croquis.
    setPlanePick(null);
    setSelectedPlane(null);
    const spec = FEATURE_SPECS[kind];
    const name = nextName(
      tx.kinds[kind],
      part.features.map((f) => f.name),
    );
    const bbox = partMesh?.stats.bbox;
    const before = part.features;
    const patch: { -readonly [K in keyof Feature]?: Feature[K] } = {};
    if (kind === 'hole' && pickedFace) {
      // Sobre la cara elegida; en una cara redonda, en su centro.
      const centers = pickedFace.borders.map((b) => circleCenter(b.lines));
      const round = centers.length > 0 && centers.every((c) => c !== null);
      Object.assign(patch, holePlacement(pickedFace.ref, round ? (centers[0] ?? null) : null));
    } else if (kind === 'hole' && bbox) {
      patch.position = [
        Math.round((bbox.min[0] + bbox.max[0]) / 2),
        Math.round((bbox.min[1] + bbox.max[1]) / 2),
        Math.round(bbox.max[2] * 100) / 100,
      ];
    }
    if (spec.group === 'pattern') {
      const candidates = before.filter((f) => isRepeatable(f.kind) && !f.suppressed);
      const src = candidates.find((f) => f.id === selectedFeature) ?? candidates.at(-1);
      patch.params = { ...spec.defaults, source: src?.id ?? '' };
    }
    if (!before.length && spec.ops.includes('add')) patch.op = 'add';
    const f = newFeature(kind, name, patch);
    change(updatePart(doc, part.id, (p) => ({ ...p, features: [...before, f] })));
    setPicks(null);
    setLeftover(null);
    setSelectedFeature(f.id);
    if (spec.profile) {
      setSketchFeature(f.id);
      setSketchShape(f.profile?.shapes[0]?.id ?? null);
    }
  };

  /* ── Croquis → operación (como en Inventor) ─────────────────────────────────────────── */

  const removeFeature = (id: string) => {
    const deps = dependents(part.features, id);
    if (deps.size && !window.confirm(format(tx.feature.confirmRemoveDeps, { n: deps.size }))) return;
    change(updatePart(doc, part.id, (p) => ({ ...p, features: p.features.filter((f) => f.id !== id) })));
    setSelectedFeature(null);
    if (sketchFeature === id) setSketchFeature(null);
  };

  const duplicateFeature = (id: string) => {
    const i = part.features.findIndex((f) => f.id === id);
    const src = part.features[i];
    if (!src || part.features.length >= LIMITS.features) return;
    const copy: Feature = {
      ...src,
      id: newId('f'),
      name: nextName(
        tx.kinds[src.kind],
        part.features.map((f) => f.name),
      ),
      ...(src.profile ? { profile: cloneProfile(src.profile) } : {}),
    };
    change(
      updatePart(doc, part.id, (p) => ({
        ...p,
        features: [...p.features.slice(0, i + 1), copy, ...p.features.slice(i + 1)],
      })),
    );
    setSelectedFeature(copy.id);
  };

  const moveFeature = (id: string, dir: -1 | 1) => {
    const i = part.features.findIndex((f) => f.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= part.features.length) return;
    const list = [...part.features];
    [list[i], list[j]] = [must(list[j]), must(list[i])];
    change(updatePart(doc, part.id, (p) => ({ ...p, features: list })));
  };

  const toggleSuppress = (id: string) => {
    // Sin clave: cada alternancia es un paso propio del historial.
    editFeature(id, (f) => ({ ...f, suppressed: !f.suppressed }));
  };

  const addPart = () => {
    if (doc.parts.length >= LIMITS.parts) return;
    const p = newPart(
      nextName(
        tx.partName,
        doc.parts.map((x) => x.name),
      ),
    );
    change({ ...doc, parts: [...doc.parts, p] });
    setActivePartId(p.id);
    setSelectedFeature(null);
    setSelectedPlane(null);
    setDraft(null);
    setReadySketch(null);
    if (mode === 'part') setPlanePick({ then: null });
  };
  const duplicatePart = () => {
    if (doc.parts.length >= LIMITS.parts) return;
    const p = clonePart(
      part,
      nextName(
        part.name.replace(/\s\d+$/, ''),
        doc.parts.map((x) => x.name),
      ),
    );
    change({ ...doc, parts: [...doc.parts, p] });
    setActivePartId(p.id);
    setSelectedFeature(null);
  };
  const removePart = () => {
    if (doc.parts.length <= 1 || !window.confirm(format(tx.tree.confirmRemovePart, { name: part.name })))
      return;
    const rest = doc.parts.filter((p) => p.id !== part.id);
    change({ ...doc, parts: rest, instances: doc.instances.filter((i) => i.partId !== part.id) });
    setActivePartId(must(rest[0]).id);
    setSelectedFeature(null);
  };

  const insertInstance = (partId: string, at?: Instance) => {
    const p = doc.parts.find((x) => x.id === partId);
    if (!p || doc.instances.length >= LIMITS.instances) return;
    // A la derecha de lo ya armado, apoyado en el plano.
    let x = 0;
    for (const i of doc.instances) {
      const b = meshes.get(i.partId)?.stats.bbox;
      if (b) x = Math.max(x, i.position[0] + b.max[0]);
    }
    const b = meshes.get(partId)?.stats.bbox;
    const position: Instance['position'] = at
      ? [at.position[0] + 15, at.position[1] + 15, at.position[2]]
      : doc.instances.length
        ? [x + 20 - (b?.min[0] ?? 0), 0, 0]
        : [0, 0, 0];
    const inst = newInstance(
      p,
      nextName(
        p.name,
        doc.instances.map((i) => i.name),
      ),
      at ? { position, rotation: at.rotation, motion: at.motion } : { position },
    );
    change({ ...doc, instances: [...doc.instances, inst] });
    setSelectedInstance(inst.id);
  };

  /* ── Unir caras (ensamblaje) ─────────────────────────────────────────────────────────── */

  const startMate = () => {
    // Las caras se eligen con el ensamblaje quieto y armado.
    setPlaying(false);
    setExplode(0);
    viewer?.resetSimulation();
    setSelectedInstance(null);
    setMate({ first: null, kind: 'against', offset: 0 });
    // Con todos los componentes a la vista para poder tocar sus caras.
    viewer?.fit();
  };
  const pickMate = (hit: PickResult | null) => {
    if (!mate || !hit?.instanceId || !hit.point || !hit.normal) return;
    const face: FacePick = { instanceId: hit.instanceId, point: hit.point, normal: hit.normal };
    if (!mate.first) {
      setSelectedInstance(face.instanceId);
      setMate({ ...mate, first: face });
      return;
    }
    const moving = doc.instances.find((i) => i.id === mate.first?.instanceId);
    if (!moving || face.instanceId === moving.id) {
      say('error', tx.mate.same);
      return;
    }
    const placed = mateFaces(moving, mate.first, face, mate.kind, mate.offset);
    change(updateInstance(doc, moving.id, (i) => ({ ...i, ...placed })));
    setMate({ ...mate, first: null });
    setSelectedInstance(null);
    say('ok', format(tx.mate.done, { name: moving.name }));
  };

  const onPick = (hit: PickResult | null, plane: OriginPlane | null) => {
    if (mate) {
      pickMate(hit);
      return;
    }
    if (mode === 'assembly') {
      setSelectedInstance(hit?.instanceId ?? null);
      return;
    }
    if (mode !== 'part') return;
    if (draft) {
      pickForDraft(hit);
      return;
    }
    setSelectedPlane(plane);
    const sub = hit?.sub;
    if (!sub || !partMesh) {
      setPicks(null);
      setSelectedFeature(hit?.featureId ?? null);
      return;
    }
    const at = picked.findIndex((x) => samePick(x, sub));
    const items = !hit.additive ? [sub] : at >= 0 ? picked.filter((_, i) => i !== at) : [...picked, sub];
    setPicks({ key: partMesh.key, items });
    // Una cara muestra las medidas de la operación que la creó.
    setSelectedFeature(sub.kind === 'face' && !hit.additive ? hit.featureId : null);
  };

  /* ── Menú circular (clic derecho en la vista o en el árbol) ──────────────────────────── */

  const openSketchEditor = (id: string) => {
    setDraft(null);
    setMode('part');
    setSelectedFeature(id);
    setSketchFeature(id);
    setSketchShape(null);
  };

  const menuActions: MenuActions = {
    fit: () => viewer?.fit(),
    home: () => viewer?.setView('iso'),
    newSketch: () => {
      startSketch(null);
    },
    sketchOnPlane: (plane) => {
      createSketch({ kind: 'origin', plane }, null);
    },
    sketchOnFace: (point, normal) => {
      createSketch({ kind: 'face', point, normal }, null);
    },
    startDraft,
    editOperation: editDraft,
    editSketch: openSketchEditor,
    modify: startModify,
    reuseSketch,
    duplicate: duplicateFeature,
    toggleSuppress,
    remove: removeFeature,
    add: addFeature,
    undo: () => {
      dispatch({ type: 'undo' });
    },
    redo: () => {
      dispatch({ type: 'redo' });
    },
  };

  const openContext = (hit: PickResult | null, x: number, y: number, plane: OriginPlane | null) => {
    if (sketching) return;
    if (mode === 'assembly') {
      const inst = doc.instances.find((i) => i.id === hit?.instanceId);
      const content = assemblyMenu(
        tx,
        !!inst,
        () => {
          if (inst) insertInstance(inst.partId, inst);
        },
        () => {
          if (!inst) return;
          change({ ...doc, instances: doc.instances.filter((i) => i.id !== inst.id) });
          setSelectedInstance(null);
        },
        startMate,
        menuActions,
      );
      setCtxMenu({ x, y, ...content });
      return;
    }
    if (mode !== 'part') return;
    if (planePick) {
      const then = planePick.then;
      const content = planeMenu(
        tx,
        (plane) => {
          createSketch({ kind: 'origin', plane }, then);
        },
        () => {
          setPlanePick(null);
        },
      );
      setCtxMenu({ x, y, ...content });
      return;
    }
    if (draft) {
      setCtxMenu({ x, y, ...draftMenu(tx, draft, changeDraft, acceptDraft, cancelDraft) });
      return;
    }
    const sub = hit?.sub;
    if (sub && partMesh && !picked.some((x) => samePick(x, sub)))
      setPicks({ key: partMesh.key, items: [sub] });
    if (sub?.kind === 'edge') {
      setSelectedFeature(null);
      setCtxMenu({ x, y, ...edgeMenu(tx, menuActions) });
      return;
    }
    const f = part.features.find((x) => x.id === hit?.featureId);
    if (f) {
      setSelectedFeature(f.id);
      setCtxMenu({
        x,
        y,
        ...featureMenu(
          tx,
          { id: f.id, kind: f.kind, suppressed: f.suppressed },
          sub?.planar ? hit?.point : undefined,
          sub?.planar ? hit?.normal : undefined,
          menuActions,
          sub ? pickItems(tx, 'face', sub.planar, menuActions) : [],
        ),
      });
      return;
    }
    openPlaneContext(plane, x, y);
  };
  /** Menú del vacío o de un plano de origen (que además queda seleccionado). */
  const openPlaneContext = (plane: OriginPlane | null, x: number, y: number) => {
    if (plane) setSelectedPlane(plane);
    const content = emptyMenu(tx, history.past.length > 0, history.future.length > 0, menuActions, plane);
    setCtxMenu({ x, y, ...content });
  };
  const closeCtx = useCallback(() => {
    setCtxMenu(null);
  }, []);

  /* ── Teclado global ──────────────────────────────────────────────────────────────────── */

  useSaveShortcut(() => {
    void project.save(doc.name);
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key === 'F1') {
        e.preventDefault();
        openManual();
        return;
      }
      // Con un diálogo abierto (manual, plantillas) los atajos de edición no deben actuar detrás.
      if (t?.closest('dialog, [data-marking-menu]')) return;
      const typing = !!t?.closest('input, textarea, select, [contenteditable="true"]');
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      // Comandos de una tecla (como en Inventor): S croquis, E extrusión, R revolución, H taladro.
      if (
        !typing &&
        !mod &&
        !e.altKey &&
        !sketchFeature &&
        mode === 'part' &&
        !draft &&
        'serh'.includes(key) &&
        key.length === 1
      ) {
        if (key === 's') startSketch(null);
        else if (key === 'e') startDraft('extrude');
        else if (key === 'r') startDraft('revolve');
        else addFeature('hole');
        e.preventDefault();
        return;
      }
      if (!typing && mate && e.key === 'Escape') {
        if (mate.first) setMate({ ...mate, first: null });
        else setMate(null);
        setSelectedInstance(null);
        e.preventDefault();
        return;
      }
      if (!typing && planePick && e.key === 'Escape') {
        setPlanePick(null);
        e.preventDefault();
        return;
      }
      if (draft && !typing && (e.key === 'Escape' || e.key === 'Enter')) {
        if (e.key === 'Enter') acceptDraft();
        else cancelDraft();
        e.preventDefault();
        return;
      }
      if (mod && !typing && e.key.toLowerCase() === 'z') {
        setDraft(null);
        dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
        e.preventDefault();
      } else if (mod && !typing && e.key.toLowerCase() === 'y') {
        setDraft(null);
        dispatch({ type: 'redo' });
        e.preventDefault();
      } else if (!typing && !sketchFeature && !draft && (e.key === 'Delete' || e.key === 'Backspace')) {
        if (mode === 'part' && selectedFeature) removeFeature(selectedFeature);
        else if (mode === 'assembly' && selectedInstance) {
          change({ ...doc, instances: doc.instances.filter((i) => i.id !== selectedInstance) });
          setSelectedInstance(null);
        } else return;
        e.preventDefault();
      } else if (!typing && !sketchFeature && e.key === 'Escape') {
        setSelectedFeature(null);
        setSelectedInstance(null);
        setSelectedPlane(null);
        setPicks(null);
        setLeftover(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  });

  useEffect(() => {
    const onChange = () => {
      setFullscreen(document.fullscreenElement === rootRef.current);
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
    };
  }, []);
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else
      void rootRef.current?.requestFullscreen().catch(() => {
        setFullscreen((f) => !f);
      });
  };

  /* ── Exportar / importar ─────────────────────────────────────────────────────────────── */

  const exportAssembly =
    mode === 'assembly' ||
    (mode === 'render' && renderScope === 'assembly') ||
    (mode === 'drawing' && doc.drawing.target === 'assembly');

  const doExport = async (fmt: ExportFormat) => {
    const base = fileBase(doc.name);
    if (fmt === 'json') {
      download(JSON.stringify(doc, null, 2), `${base}.json`, 'application/json');
      say('ok', format(tx.exporting.done, { file: `${base}.json` }));
      return;
    }
    if (fmt === 'png') {
      const blob = await viewer?.screenshot(2, dark ? ['#1b2534', '#0d131c'] : ['#f4f7fb', '#cfd8e3']);
      if (!blob) {
        say('error', tx.view.noWebgl);
        return;
      }
      download(blob, `${base}.png`, 'image/png');
      say('ok', format(tx.exporting.done, { file: `${base}.png` }));
      return;
    }
    const client = clientRef.current;
    if (!client) {
      say('error', tx.view.loadingKernel);
      return;
    }
    setBusy(true);
    say('info', tx.exporting.working);
    try {
      const visible = doc.instances.filter((i) => !i.hidden);
      const partIds = exportAssembly ? [...new Set(visible.map((i) => i.partId))] : [part.id];
      const parts = doc.parts.filter((p) => partIds.includes(p.id));
      const result = await client.exportMeshes(parts, 'high');
      const items: ExportItem[] = result
        .filter((r) => r.mesh.triangles.length)
        .map((r) => {
          const p = must(doc.parts.find((x) => x.id === r.partId));
          return {
            name: p.name,
            mesh: r.mesh,
            color: p.color,
            ...(exportAssembly
              ? {
                  transforms: visible
                    .filter((i) => i.partId === p.id)
                    .map((i) => placementMatrix(i.position, i.rotation)),
                }
              : {}),
          };
        });
      if (!items.length) {
        say('error', tx.exporting.empty);
        return;
      }
      const name = exportAssembly ? base : `${base}-${fileBase(part.name, 'pieza')}`;
      if (fmt === 'stl') download(toStl(items), `${name}.stl`, 'model/stl');
      else if (fmt === '3mf') download(to3mf(items, doc.name), `${name}.3mf`, 'model/3mf');
      else download(toObj(items, doc.name), `${name}.obj`, 'model/obj');
      say('ok', format(tx.exporting.done, { file: `${name}.${fmt}` }));
    } catch (error) {
      say(
        'error',
        format(tx.exporting.failed, { message: error instanceof Error ? error.message : String(error) }),
      );
    } finally {
      setBusy(false);
    }
  };

  const doImport = async (file: File) => {
    try {
      if (file.size > 2_000_000) throw new Error('size');
      const parsed = parseDocument(JSON.parse(await file.text()), tx.defaultName);
      if (!parsed) throw new Error('invalid');
      project.startNew(parsed);
      reset(parsed);
      setTemplatesOpen(false);
      say('ok', tx.exporting.imported);
    } catch {
      say('error', tx.exporting.invalid);
    }
  };

  const exportDrawing = (fmt: 'pdf' | 'png') => {
    const result = drawingResult;
    if (!result) {
      say('error', tx.drawing.unavailable);
      return;
    }
    const base = `${fileBase(doc.name)}-plano`;
    if (fmt === 'pdf') {
      const images: Partial<Record<ViewKey, PdfImage>> = {};
      for (const key of VIEW_KEYS) {
        const c = result.images[key];
        if (c)
          images[key] = {
            jpeg: dataUrlBytes(c.toDataURL('image/jpeg', 0.94)),
            width: c.width,
            height: c.height,
          };
      }
      download(drawingPdf(result.layout, images, doc.name), `${base}.pdf`, 'application/pdf');
      say('ok', format(tx.exporting.done, { file: `${base}.pdf` }));
    } else {
      drawLayoutToCanvas(result.layout, result.images, 6).toBlob((blob) => {
        if (!blob) return;
        download(blob, `${base}.png`, 'image/png');
        say('ok', format(tx.exporting.done, { file: `${base}.png` }));
      }, 'image/png');
    }
  };

  const capture = async () => {
    if (!viewer) return;
    setBusy(true);
    const bg: readonly [string, string] =
      render.environment === 'dark'
        ? ['#2a3442', '#06090d']
        : render.environment === 'neutral'
          ? ['#f5f6f7', '#d9dde2']
          : ['#ffffff', '#cdd6e1'];
    const blob = await viewer.screenshot(2, bg);
    setBusy(false);
    if (!blob) return;
    const name = `${fileBase(doc.name)}-render.png`;
    download(blob, name, 'image/png');
    say('ok', format(tx.exporting.done, { file: name }));
  };

  const checkInterference = async () => {
    const client = clientRef.current;
    if (!client) return;
    setChecking(true);
    try {
      const { parts, instances } = doc;
      setInterference({ list: await client.interferences(parts, instances, 'normal'), parts, instances });
    } catch (error) {
      say('error', error instanceof Error ? error.message : String(error));
    } finally {
      setChecking(false);
    }
  };

  const downloadBom = () => {
    const rows: (string | number)[][] = [tx.assembly.bomCols];
    bom.forEach((r, i) =>
      rows.push([
        i + 1,
        r.part.name,
        r.count,
        tx.materials[r.part.material],
        formatNumber(r.unitMass, 2),
        formatNumber(r.unitMass * r.count, 2),
      ]),
    );
    const name = `${fileBase(doc.name)}-lista-de-materiales.csv`;
    download(toCsv(rows), name, 'text/csv');
    say('ok', format(tx.exporting.done, { file: name }));
  };

  const onDrawingResult = useCallback((r: DrawingResult | null) => {
    setDrawingResult(r);
  }, []);

  /* ── Vista ───────────────────────────────────────────────────────────────────────────── */

  const sketchPlane = (() => {
    if (!sketching) return undefined;
    if (!sketching.sketch && sketching.kind !== 'sketch') return undefined;
    const plane = matchOriginPlane({ position: sketching.position, rotation: sketching.rotation });
    return plane ? tx.planes[plane] : tx.planes.face;
  })();
  const partBox = partMesh?.stats.bbox;
  const sketchBackdrop =
    sketching && partBox
      ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
          worldToSketch(
            [
              (i & 1 ? partBox.max : partBox.min)[0],
              (i & 2 ? partBox.max : partBox.min)[1],
              (i & 4 ? partBox.max : partBox.min)[2],
            ],
            sketching,
          ),
        )
      : null;
  const sketchPick = partMesh?.pick;
  const onSketchView = useCallback(
    (view: SketchView) => {
      viewer?.setSketchView(view);
    },
    [viewer],
  );
  const sketchPlacement = useSketchPlacement(sketching);
  const sketchOverlay = sketching?.profile && (
    <SketchEditor
      tx={tx}
      name={sketching.kind === 'sketch' ? sketching.name : format(tx.tree.sketchOf, { name: sketching.name })}
      revolve={sketching.kind === 'revolve' || sketchThen === 'revolve'}
      profile={sketching.profile}
      selected={sketchShape}
      {...(sketchPlane ? { plane: sketchPlane } : {})}
      onSelect={setSketchShape}
      onChange={(profile: Profile, key) => {
        editFeature(sketching.id, (f) => ({ ...f, profile }), `${key}-${sketching.id}`);
      }}
      onExit={finishSketch}
      onView={onSketchView}
      backdrop={sketchBackdrop}
      piece={sketchPick ?? null}
      placement={sketchPlacement}
    />
  );

  const planesVisible = planesOn || !part.features.length;
  const planeDisplay: PlaneDisplay = useMemo(
    () => ({
      visible: planesVisible && mode === 'part' && !sketchPlacement && !draft,
      selected: selectedPlane,
      labels: { xy: tx.planes.xy, xz: tx.planes.xz, yz: tx.planes.yz },
    }),
    [planesVisible, mode, sketchPlacement, draft, selectedPlane, tx],
  );
  const togglePlanes = () => {
    setPlanesOn((v) => !v);
  };
  const choosePlane = (plane: OriginPlane) => {
    if (draft || sketching) return;
    if (planePick) createSketch({ kind: 'origin', plane }, planePick.then);
    else {
      setSelectedFeature(null);
      setSelectedPlane(plane);
      if (mode !== 'part') setMode('part');
    }
  };

  // Croquis visibles en 3D (sin consumir) y el perfil de la operación en curso.
  const sketchOverlays: SketchOverlay[] = useMemo(() => {
    if (mode !== 'part') return [];
    const list = [...part.features, ...(draftFeature && draft?.fresh ? [draftFeature] : [])].filter(
      (f) => !f.suppressed && (f.kind === 'sketch' || f.id === draft?.targetId) && f.profile,
    );
    return list.map((f) => ({
      id: f.id,
      position: f.position,
      rotation: f.rotation,
      loops: (f.profile?.shapes ?? []).map((sh) => shapeContour(sh)),
      active: f.id === selectedFeature || f.id === draft?.targetId,
    }));
  }, [mode, part.features, draft?.targetId, draft?.fresh, draftFeature, selectedFeature]);

  const sketchList = useMemo(() => openSketches(part.features), [part.features]);
  const manipulator = useMemo(
    () =>
      draft?.kind === 'extrude' && draftFeature
        ? extrudeManipulator(draftFeature, draft.params)
        : draft
          ? faceManipulator(draft)
          : null,
    [draft, draftFeature],
  );
  const onManipulate = useCallback((length: number) => {
    setDraft((d) =>
      d?.kind === 'moveFace'
        ? { ...d, params: { ...d.params, shift: length } }
        : d
          ? { ...d, params: { ...d.params, depth: d.params.symmetric === true ? length * 2 : length } }
          : d,
    );
  }, []);

  // Resaltado: lo elegido en la vista o lo que usa la operación en curso (o la seleccionada en el árbol).
  const usedBy = draft ? draft.targetId : picked.length ? null : selectedFeature;
  const used = usedBy ? partMesh?.used[usedBy] : undefined;
  const marks: Marks = useMemo(
    () =>
      mode !== 'part' || sketchPlacement
        ? { edges: [], faces: [] }
        : (used ?? {
            edges: picked.flatMap((x) => (x.kind === 'edge' ? [x.lines] : [])),
            faces: picked.flatMap((x) => (x.kind === 'face' ? [x.tris] : [])),
          }),
    [mode, sketchPlacement, used, picked],
  );
  const regionDisplay: RegionDisplay | null = useMemo(
    () =>
      zones && draftFeature
        ? {
            placement: { position: draftFeature.position, rotation: draftFeature.rotation },
            items: zones.map((z, i) => ({ tris: z.tris, on: chosenZones[i] === true })),
          }
        : null,
    [zones, chosenZones, draftFeature],
  );
  const leftoverFeature = leftover ? part.features.find((f) => f.id === leftover) : undefined;

  const ready = readySketch ? sketchList.find((f) => f.id === readySketch) : undefined;
  const workflowOverlay = (
    <>
      {planePick && (
        <div className={styles.planePrompt} role="dialog" aria-label={tx.planes.prompt}>
          <PencilRuler aria-hidden="true" />
          <div>
            <strong>{tx.planes.prompt}</strong>
            <span>
              {tx.planes.hint}
              {planePick.then ? ` ${format(tx.planes.then, { kind: tx.kinds[planePick.then] })}` : ''}
            </span>
          </div>
          <div className={styles.planeButtons}>
            {(['xy', 'xz', 'yz'] as const).map((plane) => (
              <button
                key={plane}
                type="button"
                data-plane={plane}
                onClick={() => {
                  createSketch({ kind: 'origin', plane }, planePick.then);
                }}
              >
                {tx.planes[plane]}
              </button>
            ))}
            <button
              type="button"
              className={styles.iconButton}
              aria-label={tx.planes.cancel}
              title={tx.planes.cancel}
              onClick={() => {
                setPlanePick(null);
              }}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {picked.length > 0 && !planePick && !ready && (
        <div
          className={`${styles.nextStep ?? ''} ${styles.pickBar ?? ''}`}
          role="toolbar"
          aria-label={tx.modify.selection}
        >
          <span role="status">
            {picked.length > 1
              ? format(tx.modify.mixed, { n: picked.length })
              : picked[0]?.kind === 'edge'
                ? tx.modify.edge
                : tx.modify.face}
          </span>
          {pickedFace && (
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => {
                startSketch(null);
              }}
            >
              <PencilRuler aria-hidden="true" />
              {tx.modify.sketchHere}
            </button>
          )}
          {pickItems(
            tx,
            picked.some((x) => x.kind === 'face') ? 'face' : 'edge',
            !!pickedFace,
            menuActions,
          ).map(({ id, label, icon: Icon, run }) => (
            <button key={id} type="button" className={styles.ghostButton} onClick={run}>
              <Icon aria-hidden="true" />
              {label}
            </button>
          ))}
          <button
            type="button"
            className={styles.iconButton}
            aria-label={tx.modify.clear}
            title={tx.modify.clear}
            onClick={() => {
              setPicks(null);
              setSelectedFeature(null);
            }}
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {leftoverFeature && !picked.length && !draft && !planePick && !ready && mode === 'part' && (
        <div className={styles.nextStep} role="status">
          <PencilRuler aria-hidden="true" />
          <span>
            {format(tx.modify.leftover, { name: leftoverFeature.sketch?.name ?? leftoverFeature.name })}
          </span>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => {
              reuseSketch(leftoverFeature.id, true);
            }}
          >
            <ArrowUpFromLine aria-hidden="true" />
            {tx.modify.leftoverNow}
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={tx.close}
            onClick={() => {
              setLeftover(null);
            }}
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {selectedPlane && !planePick && !draft && !ready && mode === 'part' && (
        <div className={styles.nextStep} role="status">
          <PencilRuler aria-hidden="true" />
          <span>{format(tx.planes.selected, { plane: tx.planes[selectedPlane] })}</span>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => {
              createSketch({ kind: 'origin', plane: selectedPlane }, null);
            }}
          >
            <PencilRuler aria-hidden="true" />
            {tx.menu.newSketch}
          </button>
        </div>
      )}
      {mate && (
        <div className={styles.planePrompt} role="dialog" aria-label={tx.mate.label}>
          <Combine aria-hidden="true" />
          <div>
            <strong>{tx.mate.label}</strong>
            <span>{mate.first ? tx.mate.second : tx.mate.first}</span>
          </div>
          <div className={styles.planeButtons}>
            <div className={styles.segmented} role="group" aria-label={tx.mate.label}>
              {(['against', 'flush'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={mate.kind === kind}
                  onClick={() => {
                    setMate({ ...mate, kind });
                  }}
                >
                  {tx.mate[kind]}
                </button>
              ))}
            </div>
            <NumberField
              label={tx.mate.offset}
              compact
              value={mate.offset}
              min={-2000}
              max={2000}
              unit="mm"
              onChange={(offset) => {
                setMate({ ...mate, offset });
              }}
            />
            <button
              type="button"
              className={styles.iconButton}
              aria-label={tx.mate.cancel}
              title={tx.mate.cancel}
              onClick={() => {
                setMate(null);
                setSelectedInstance(null);
              }}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      {draft?.kind === 'extrude' && draft.params.extent !== 'through' && (
        <div
          className={styles.miniToolbar}
          role="toolbar"
          aria-label={format(tx.featureDialog.create, { kind: tx.kinds.extrude })}
        >
          <NumberField
            label={tx.featureDialog.distance}
            compact
            value={num(draft.params.depth, 10)}
            min={0.05}
            max={2000}
            unit="mm"
            onChange={(v) => {
              setDraft({ ...draft, params: { ...draft.params, depth: v } });
            }}
          />
          <button
            type="button"
            className={styles.iconButton}
            aria-label={tx.menu.flip}
            title={tx.menu.flip}
            aria-pressed={draft.params.flip === true}
            onClick={() => {
              changeDraft({
                ...draft,
                directionSet: true,
                params: { ...draft.params, flip: draft.params.flip !== true, symmetric: false },
              });
            }}
          >
            <ArrowLeftRight aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            data-ok
            aria-label={tx.featureDialog.okHint}
            title={tx.featureDialog.okHint}
            onClick={acceptDraft}
          >
            <Check aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            data-cancel
            aria-label={tx.featureDialog.cancelHint}
            title={tx.featureDialog.cancelHint}
            onClick={cancelDraft}
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
      {ready && !draft && !planePick && (
        <div className={styles.nextStep} role="status">
          <PencilRuler aria-hidden="true" />
          <span>{format(tx.featureDialog.ready, { name: ready.name })}</span>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => {
              startDraft('extrude', ready.id);
            }}
          >
            <ArrowUpFromLine aria-hidden="true" />
            {tx.featureDialog.extrudeNow}
          </button>
          <button
            type="button"
            className={styles.ghostButton}
            onClick={() => {
              startDraft('revolve', ready.id);
            }}
          >
            <Rotate3d aria-hidden="true" />
            {tx.featureDialog.revolveNow}
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={tx.close}
            onClick={() => {
              setReadySketch(null);
            }}
          >
            <X aria-hidden="true" />
          </button>
        </div>
      )}
    </>
  );

  const rightPanel = (() => {
    if (draft && !sketching && (draft.kind === 'rib' || isModify(draft.kind)))
      return (
        <ModifyDialog
          key={`${draft.mode}-${draft.targetId}`}
          tx={tx}
          draft={draft}
          issue={issues[draft.targetId]}
          onChange={changeDraft}
          onOk={acceptDraft}
          onCancel={cancelDraft}
        />
      );
    if (draft && !sketching)
      return (
        <FeatureDialog
          key={`${draft.mode}-${draft.targetId}`}
          tx={tx}
          draft={draft}
          sketches={
            draft.mode === 'create'
              ? [
                  ...sketchList,
                  ...(draft.fresh
                    ? [{ ...draft.fresh, name: draft.fresh.sketch?.name ?? draft.fresh.name }]
                    : []),
                ]
              : []
          }
          reusable={part.features
            .filter((f) => f.sketch && f.profile)
            .map((f) => ({
              id: f.id,
              name: format(tx.modify.reuseName, { sketch: f.sketch?.name ?? '', name: f.name }),
            }))}
          zones={zones && { total: zones.length, chosen: chosenZones.filter(Boolean).length }}
          onProfile={chooseProfile}
          onAllZones={() => {
            const all = { ...draft };
            delete all.regions;
            setDraft(all);
          }}
          issue={issues[draft.targetId]}
          {...(draftFeature?.sketch ? { profileName: draftFeature.sketch.name } : {})}
          onChange={changeDraft}
          onOk={acceptDraft}
          onCancel={cancelDraft}
        />
      );
    if (sketching?.profile)
      return (
        <SketchShapePanel
          tx={tx}
          profile={sketching.profile}
          selected={sketchShape}
          onSelect={setSketchShape}
          onChange={(profile, key) => {
            editFeature(sketching.id, (f) => ({ ...f, profile }), `${key}-${sketching.id}`);
          }}
        />
      );
    if (mode === 'drawing') {
      const autoScale = drawingResult?.layout.scale ?? null;
      return (
        <DrawingPanel
          tx={tx}
          doc={doc}
          autoScale={autoScale}
          busy={busy}
          onExport={exportDrawing}
          onChange={(fn, key) => {
            change({ ...doc, drawing: fn(doc.drawing) }, key);
          }}
        />
      );
    }
    if (mode === 'render')
      return (
        <>
          {doc.instances.length > 0 && (
            <div className={styles.segmented} data-full role="group" aria-label={tx.modes.render}>
              {(['part', 'assembly'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={renderScope === s}
                  onClick={() => {
                    setRenderScope(s);
                  }}
                >
                  {tx.modes[s]}
                </button>
              ))}
            </div>
          )}
          <RenderPanel
            tx={tx}
            settings={render}
            onChange={setRender}
            onCapture={() => void capture()}
            busy={busy}
          />
        </>
      );
    if (mode === 'assembly') {
      if (instance)
        return (
          <InstancePanel
            tx={tx}
            instance={instance}
            parts={doc.parts}
            onChange={(fn, key) => {
              change(updateInstance(doc, instance.id, fn), key);
            }}
            onDuplicate={() => {
              insertInstance(instance.partId, instance);
            }}
            onRemove={() => {
              change({ ...doc, instances: doc.instances.filter((i) => i.id !== instance.id) });
              setSelectedInstance(null);
            }}
          />
        );
      return (
        <AssemblyPanel
          tx={tx}
          explode={explode}
          onExplode={setExplode}
          playing={playing}
          onPlay={() => {
            setPlaying((p) => !p);
          }}
          onRestart={() => viewer?.resetSimulation()}
          speed={simSpeed}
          onSpeed={setSimSpeed}
          interference={interference}
          checking={checking}
          onCheck={() => void checkInterference()}
          instances={doc.instances}
          bom={bom}
          onBom={downloadBom}
        />
      );
    }
    if (feature)
      return (
        <FeaturePanel
          key={feature.id}
          tx={tx}
          feature={feature}
          features={part.features}
          issue={issues[feature.id]}
          onChange={(fn, key) => {
            editFeature(feature.id, fn, key);
          }}
          onEditOperation={() => {
            editDraft(feature.id);
          }}
          onEditSketch={() => {
            setSketchFeature(feature.id);
            setSketchShape(null);
          }}
          onDuplicate={() => {
            duplicateFeature(feature.id);
          }}
          onRemove={() => {
            removeFeature(feature.id);
          }}
          onMove={(d) => {
            moveFeature(feature.id, d);
          }}
          onToggleSuppress={() => {
            toggleSuppress(feature.id);
          }}
        />
      );
    return (
      <PartPanel
        tx={tx}
        part={part}
        mesh={partMesh}
        quality={doc.quality}
        onChange={editPart}
        onQuality={(quality) => {
          change({ ...doc, quality });
        }}
      />
    );
  })();

  const stats = partMesh?.stats;
  const mass = stats ? (stats.volume / 1000) * MATERIALS[part.material].density : 0;
  const selectedName = mode === 'assembly' ? instance?.name : feature?.name;

  return (
    <div className={styles.app}>
      <ProjectBar
        project={project}
        name={doc.name}
        noun={tx.noun}
        onNew={() => {
          const next = blankDocument(tx.defaultName, `${tx.partName} 1`);
          project.startNew(next);
          reset(next);
          setTemplatesOpen(true);
        }}
        onOpen={(saved, name) => {
          const opened = parseDocument(saved, name || tx.defaultName);
          if (!opened) {
            say('error', tx.exporting.invalid);
            return;
          }
          reset(opened);
          setTemplatesOpen(false);
        }}
      />

      <div
        ref={rootRef}
        className={styles.workspace}
        data-fullscreen={fullscreen || undefined}
        data-dark={dark || undefined}
        data-mode={mode}
        aria-label={tx.workspace}
        role="group"
      >
        <div className={styles.titleRow}>
          <Boxes aria-hidden="true" className={styles.titleIcon} />
          <label htmlFor={nameId} className={styles.srOnly}>
            {tx.feature.name}
          </label>
          <input
            id={nameId}
            className={styles.docName}
            value={doc.name}
            maxLength={LIMITS.name}
            onChange={(e) => {
              change({ ...doc, name: e.target.value }, 'doc-name');
            }}
          />
          {kernel === 'ready' && (
            <span className={styles.kernelBadge} title="Manifold (WASM) · Web Worker">
              <Cpu aria-hidden="true" />
              WASM
            </span>
          )}
        </div>

        <Ribbon
          tx={tx}
          mode={mode}
          onMode={setModeSafe}
          onAdd={addFeature}
          parts={doc.parts}
          onInsert={(id) => {
            insertInstance(id);
          }}
          playing={playing}
          onPlay={() => {
            setPlaying((p) => !p);
          }}
          onRestart={() => viewer?.resetSimulation()}
          onInterference={() => void checkInterference()}
          onMate={() => {
            if (mate) setMate(null);
            else startMate();
          }}
          mating={!!mate}
          onDrawingExport={exportDrawing}
          onCapture={() => void capture()}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          onUndo={() => {
            dispatch({ type: 'undo' });
          }}
          onRedo={() => {
            dispatch({ type: 'redo' });
          }}
          onExport={(f) => void doExport(f)}
          onImport={(f) => void doImport(f)}
          exportScope={exportAssembly ? tx.exporting.assembly : tx.exporting.activePart}
          busy={busy}
          fullscreen={fullscreen}
          onFullscreen={toggleFullscreen}
          disabled={!!sketching || !!draft}
          onManual={() => {
            openManual();
          }}
        />

        <div className={styles.body}>
          <aside className={styles.left}>
            {mode === 'assembly' ? (
              <AssemblyTree
                tx={tx}
                parts={doc.parts}
                instances={doc.instances}
                selected={selectedInstance}
                onSelect={setSelectedInstance}
                onToggleHidden={(id) => {
                  change(updateInstance(doc, id, (i) => ({ ...i, hidden: !i.hidden })));
                }}
              />
            ) : (
              <FeatureTree
                tx={tx}
                parts={doc.parts}
                part={part}
                selected={selectedFeature}
                issues={issues}
                onPart={(id) => {
                  setActivePartId(id);
                  setSelectedFeature(null);
                  setSketchFeature(null);
                }}
                onAddPart={addPart}
                onDuplicatePart={duplicatePart}
                onRemovePart={removePart}
                onRenamePart={(name) => {
                  editPart((p) => ({ ...p, name }), `part-name-${part.id}`);
                }}
                planesVisible={planesVisible}
                selectedPlane={selectedPlane}
                onTogglePlanes={togglePlanes}
                onPlane={choosePlane}
                onPlaneSketch={(plane) => {
                  if (!sketching) createSketch({ kind: 'origin', plane }, null);
                }}
                onPlaneContext={(plane, x, y) => {
                  if (!sketching && !draft) openPlaneContext(plane, x, y);
                }}
                onSelect={(id) => {
                  if (draft) return;
                  setPicks(null);
                  setSelectedPlane(null);
                  setSelectedFeature(id);
                  if (mode !== 'part' && mode !== 'render') setModeSafe('part');
                }}
                onToggleSuppress={toggleSuppress}
                onEditSketch={openSketchEditor}
                onEditFeature={editDraft}
                onContext={(id, x, y) => {
                  const f = part.features.find((ft) => ft.id === id);
                  if (!f || sketching) return;
                  setSelectedFeature(f.id);
                  setCtxMenu({
                    x,
                    y,
                    ...featureMenu(
                      tx,
                      { id: f.id, kind: f.kind, suppressed: f.suppressed },
                      undefined,
                      undefined,
                      menuActions,
                    ),
                  });
                }}
              />
            )}
          </aside>

          <main className={styles.center}>
            <Viewport
              tx={tx}
              meshes={meshes}
              scene={scene}
              appearances={appearances}
              selectedFeature={mode === 'part' ? selectedFeature : null}
              selectedInstance={mode === 'assembly' ? selectedInstance : null}
              render={renderSettings}
              dark={dark}
              hidden={mode === 'drawing'}
              playing={playing && mode === 'assembly'}
              simSpeed={simSpeed}
              kernel={kernel}
              kernelMessage={kernelMessage}
              busy={computing}
              onPick={onPick}
              onViewer={setViewer}
              overlay={sketchOverlay ?? workflowOverlay}
              sketches={sketchOverlays}
              planes={planeDisplay}
              onTogglePlanes={togglePlanes}
              sketchPlane={sketchPlacement}
              planePick={!!planePick}
              manipulator={manipulator}
              marks={marks}
              pickFilter={draft && (draft.kind === 'shell' || draft.kind === 'moveFace') ? 'face' : 'all'}
              regions={regionDisplay}
              onRegion={toggleZone}
              onPlane={(pick) => {
                if (planePick) createSketch(pick, planePick.then);
              }}
              onContext={openContext}
              onManipulate={onManipulate}
            />
            {mode === 'drawing' && (
              <DrawingView
                tx={tx}
                locale={locale}
                doc={doc}
                meshes={meshes}
                viewer={viewer}
                onResult={onDrawingResult}
              />
            )}
          </main>

          <aside className={styles.right} aria-label={tx.feature.properties}>
            {rightPanel}
          </aside>
        </div>

        <footer className={styles.statusbar}>
          <span>{tx.status.units}</span>
          {selectedName && <span>{format(tx.status.selected, { name: selectedName })}</span>}
          {stats && stats.volume > 0 && mode !== 'assembly' && (
            <span>
              {formatNumber(stats.volume / 1000, 2)} cm³ ·{' '}
              {mass >= 1000 ? `${formatNumber(mass / 1000, 3)} kg` : `${formatNumber(mass, 1)} g`} ·{' '}
              {stats.triangles.toLocaleString(tx.numberLocale)} △
            </span>
          )}
          <span className={styles.statusEnd}>
            {computing ? (
              <>
                <Loader2 aria-hidden="true" className={styles.spin} />
                {tx.view.computing}
              </>
            ) : lastMs !== null ? (
              <>
                <CheckCircle2 aria-hidden="true" />
                {format(tx.status.computed, { ms: Math.max(1, Math.round(lastMs)) })}
              </>
            ) : (
              tx.status.ready
            )}
            <span aria-hidden="true">·</span>
            {tx.qualities[doc.quality]}
          </span>
        </footer>

        {notice && (
          <div
            className={styles.toast}
            data-kind={notice.kind}
            role={notice.kind === 'error' ? 'alert' : 'status'}
          >
            {notice.kind === 'info' ? (
              <Loader2 aria-hidden="true" className={styles.spin} />
            ) : notice.kind === 'ok' ? (
              <CheckCircle2 aria-hidden="true" />
            ) : (
              <Info aria-hidden="true" />
            )}
            <span>{notice.text}</span>
            <button
              type="button"
              aria-label={tx.close}
              onClick={() => {
                setNotice(null);
              }}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      <TemplateDialog
        tx={tx}
        open={templatesOpen}
        onPick={pickTemplate}
        onClose={() => {
          setTemplatesOpen(false);
        }}
        onManual={() => {
          openManual('bienvenida');
        }}
      />
      {ctxMenu && (
        <MarkingMenu spec={ctxMenu} label={tx.menu.label} moreLabel={tx.menu.more} onClose={closeCtx} />
      )}
      {manual.loaded && (
        <Suspense fallback={null}>
          <ManualDialog
            locale={locale}
            open={manual.open}
            chapter={manual.chapter}
            onClose={() => {
              setManual((m) => ({ ...m, open: false }));
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
