import { Boxes, CheckCircle2, Cpu, Info, Loader2, X } from 'lucide-react';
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
import type { Interference, PartMesh } from './lib/kernel';
import { createKernelClient, type KernelClient } from './lib/kernelClient';
import {
  dependents,
  FEATURE_SPECS,
  LIMITS,
  MATERIALS,
  newFeature,
  newId,
  newInstance,
  newPart,
  type CadDocument,
  type Feature,
  type FeatureKind,
  type Instance,
  type Part,
  type Profile,
} from './lib/model';
import { templateDocument, type TemplateId, type TemplateNames } from './lib/templates';
import type { Appearance, CadViewer, PickResult, RenderSettings, SceneSpec } from './lib/viewer';
import { CAD_TEXTS, type CadTexts } from './texts';
import styles from './Cad3dApp.module.css';

// El manual (texto + capturas) solo se descarga cuando el usuario lo abre.
const ManualDialog = lazy(() => import('./manual/ManualDialog'));

interface Notice {
  readonly kind: 'ok' | 'error' | 'info';
  readonly text: string;
}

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
      ...(f.profile ? { profile: { shapes: f.profile.shapes.map((s) => ({ ...s, id: newId('s') })) } } : {}),
    })),
  };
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

  useEffect(() => {
    clientRef.current?.evaluate(doc.parts, doc.quality);
  }, [doc.parts, doc.quality]);

  /* ── Derivados ───────────────────────────────────────────────────────────────────────── */

  const part = doc.parts.find((p) => p.id === activePartId) ?? must(doc.parts[0]);
  const feature = part.features.find((f) => f.id === selectedFeature) ?? null;
  const instance = doc.instances.find((i) => i.id === selectedInstance) ?? null;
  const sketching = sketchFeature ? part.features.find((f) => f.id === sketchFeature) : undefined;
  const partMesh = meshes.get(part.id);
  const issues = partMesh?.issues ?? {};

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
    setPlaying(false);
    setExplode(0);
    setMode(next.instances.length && next.parts.length > 1 ? 'assembly' : 'part');
    setRenderScope(next.instances.length ? 'assembly' : 'part');
  };

  const pickTemplate = (id: TemplateId) => {
    const next = templateDocument(id, templateNames(tx));
    project.startNew(next);
    reset(next);
    setTemplatesOpen(false);
    // El espacio de trabajo se lleva entero a la vista cuando llega la primera geometría (diseño ya estable).
    scrollPending.current = true;
  };

  const editFeature = (id: string, fn: (f: Feature) => Feature, key: string) => {
    change(updateFeature(doc, part.id, id, fn), key);
  };
  const editPart = (fn: (p: Part) => Part, key: string) => {
    change(updatePart(doc, part.id, fn), key);
  };

  const addFeature = (kind: FeatureKind) => {
    if (part.features.length >= LIMITS.features) return;
    const spec = FEATURE_SPECS[kind];
    const name = nextName(
      tx.kinds[kind],
      part.features.map((f) => f.name),
    );
    const bbox = partMesh?.stats.bbox;
    const index = selectedFeature
      ? part.features.findIndex((f) => f.id === selectedFeature) + 1
      : part.features.length;
    const before = part.features.slice(0, index);
    const patch: { -readonly [K in keyof Feature]?: Feature[K] } = {};
    if (kind === 'hole' && bbox) {
      patch.position = [
        Math.round((bbox.min[0] + bbox.max[0]) / 2),
        Math.round((bbox.min[1] + bbox.max[1]) / 2),
        Math.round(bbox.max[2] * 100) / 100,
      ];
    }
    if (spec.group === 'pattern') {
      const candidates = before.filter((f) => FEATURE_SPECS[f.kind].group !== 'pattern' && !f.suppressed);
      const src = candidates.find((f) => f.id === selectedFeature) ?? candidates.at(-1);
      patch.params = { ...spec.defaults, source: src?.id ?? '' };
    }
    if (!before.length && spec.ops.includes('add')) patch.op = 'add';
    const f = newFeature(kind, name, patch);
    change(updatePart(doc, part.id, (p) => ({ ...p, features: [...before, f, ...p.features.slice(index)] })));
    setSelectedFeature(f.id);
    if (spec.profile) {
      setSketchFeature(f.id);
      setSketchShape(f.profile?.shapes[0]?.id ?? null);
    }
  };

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
      ...(src.profile
        ? { profile: { shapes: src.profile.shapes.map((s) => ({ ...s, id: newId('s') })) } }
        : {}),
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
    editFeature(id, (f) => ({ ...f, suppressed: !f.suppressed }), `suppress-${id}-${Date.now()}`);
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

  const setModeSafe = (m: Mode) => {
    setSketchFeature(null);
    if (m === 'assembly' && !doc.instances.length) {
      const inst = newInstance(part, nextName(part.name, []));
      change({ ...doc, instances: [inst] });
    }
    if (m !== 'assembly') setPlaying(false);
    if (m === 'render' && mode === 'assembly') setRenderScope('assembly');
    if (m === 'render' && mode === 'part') setRenderScope('part');
    setMode(m);
  };

  const onPick = (hit: PickResult | null) => {
    if (mode === 'assembly') {
      setSelectedInstance(hit?.instanceId ?? null);
      return;
    }
    if (mode === 'part') setSelectedFeature(hit?.featureId ?? null);
  };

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
      if (t?.closest('dialog')) return;
      const typing = !!t?.closest('input, textarea, select, [contenteditable="true"]');
      const mod = e.ctrlKey || e.metaKey;
      if (mod && !typing && e.key.toLowerCase() === 'z') {
        dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
        e.preventDefault();
      } else if (mod && !typing && e.key.toLowerCase() === 'y') {
        dispatch({ type: 'redo' });
        e.preventDefault();
      } else if (!typing && !sketchFeature && (e.key === 'Delete' || e.key === 'Backspace')) {
        if (mode === 'part' && selectedFeature) removeFeature(selectedFeature);
        else if (mode === 'assembly' && selectedInstance) {
          change({ ...doc, instances: doc.instances.filter((i) => i.id !== selectedInstance) });
          setSelectedInstance(null);
        } else return;
        e.preventDefault();
      } else if (!typing && !sketchFeature && e.key === 'Escape') {
        setSelectedFeature(null);
        setSelectedInstance(null);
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

  const sketchOverlay = sketching?.profile && (
    <SketchEditor
      tx={tx}
      name={sketching.name}
      revolve={sketching.kind === 'revolve'}
      profile={sketching.profile}
      selected={sketchShape}
      onSelect={setSketchShape}
      onChange={(profile: Profile, key) => {
        editFeature(sketching.id, (f) => ({ ...f, profile }), `${key}-${sketching.id}`);
      }}
      onExit={() => {
        setSketchFeature(null);
      }}
    />
  );

  const rightPanel = (() => {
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
          disabled={!!sketching}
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
                onSelect={(id) => {
                  setSelectedFeature(id);
                  if (mode !== 'part' && mode !== 'render') setModeSafe('part');
                }}
                onToggleSuppress={toggleSuppress}
                onEditSketch={(id) => {
                  setMode('part');
                  setSelectedFeature(id);
                  setSketchFeature(id);
                  setSketchShape(null);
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
              overlay={sketchOverlay}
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
