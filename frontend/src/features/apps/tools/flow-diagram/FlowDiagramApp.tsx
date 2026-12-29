import {
  ChevronRight,
  FileArchive,
  FileDown,
  FileCode2,
  Pencil,
  Play,
  Redo2,
  ScanSearch,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useReducer,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { prefersReducedMotion } from '../../../../utils/motion';
import { ProjectBar } from '../../../workspace/ProjectBar';
import { useRelativeTime } from '../../../workspace/useRelativeTime';
import { useSaveShortcut, useSavedProject } from '../../../workspace/useSavedProject';
import {
  FlowCanvas,
  type CanvasHandle,
  type EdgeState,
  type Highlight,
  type Mode,
  type NodeState,
  type Selection,
} from './FlowCanvas';
import {
  ExplorePanel,
  HistoryPanel,
  Inspector,
  PageIcon,
  PagesPanel,
  Palette,
  TextOutline,
  type EditPhase,
  type ReachMode,
  type RoutePick,
} from './FlowPanels';
import { parseFlowJson } from './lib/exporters';
import { reach, route } from './lib/graph';
import {
  KINDS_BY_TYPE,
  MAX_NODES,
  addEdge,
  addNode,
  duplicateNode,
  emptyDiagram,
  nodeMap,
  pageType,
  removeEdge,
  removeNode,
  renameDiagram,
  reverseEdge,
  updateEdge,
  updateNode,
  type Diagram,
  type NodeKind,
} from './lib/model';
import { buildDownload, saveDownload, type ExportKind } from './lib/package';
import {
  MAX_PAGES,
  addPage,
  cloneProject,
  createSubprocess,
  nextScreenSlot,
  pageById,
  pagePath,
  projectName,
  projectOf,
  removePage,
  replacePage,
  sanitizeProject,
  type FlowProject,
} from './lib/project';
import { buildTemplate } from './lib/templates';
import { SimulateDialog } from './SimulateDialog';
import { FLOW_TEXTS, exportTexts, type TemplateId } from './texts';
import styles from './FlowDiagramApp.module.css';

/* ── Deshacer / rehacer ──────────────────────────────────────────────────────────────────── */

interface EditorState {
  readonly project: FlowProject;
  readonly past: readonly FlowProject[];
  readonly future: readonly FlowProject[];
}

type EditorAction =
  | {
      readonly type: 'apply';
      readonly project: FlowProject;
      readonly record: boolean;
      readonly base?: FlowProject;
    }
  | { readonly type: 'undo' }
  | { readonly type: 'redo' }
  | { readonly type: 'load'; readonly project: FlowProject };

const MAX_UNDO = 100;

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'apply':
      if (action.project === state.project && !action.base) return state;
      return action.record
        ? {
            project: action.project,
            past: [...state.past, action.base ?? state.project].slice(-MAX_UNDO),
            future: [],
          }
        : { ...state, project: action.project };
    case 'undo': {
      const previous = state.past[state.past.length - 1];
      if (!previous) return state;
      return { project: previous, past: state.past.slice(0, -1), future: [state.project, ...state.future] };
    }
    case 'redo': {
      const next = state.future[0];
      if (!next) return state;
      return { project: next, past: [...state.past, state.project], future: state.future.slice(1) };
    }
    case 'load':
      return { project: action.project, past: [], future: [] };
  }
}

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const MAX_IMPORT = 1024 * 1024;
type Notice = { readonly kind: 'info' | 'error'; readonly text: string } | null;
type SideTab = 'shapes' | 'pages' | 'history';
const SIDE_TABS: readonly SideTab[] = ['shapes', 'pages', 'history'];

/**
 * Diagramas: proyectos de varias páginas (flujos con subprocesos, modelos de base de datos y
 * pantallas web o móviles enlazadas), modo Explorar, simulación de pantallas, historial por usuario
 * y descarga en paquete (PDF con enlaces + .drawio editable + JSON + SVG).
 */
export function FlowDiagramApp() {
  const { locale } = useI18n();
  const tx = FLOW_TEXTS[locale];

  // Cada visita empieza con un diagrama NUEVO (de ejemplo) que no se guarda hasta pulsar «Guardar».
  const [boot] = useState(() => buildTemplate('purchase', locale, tx.templateNames.purchase));
  const [editor, dispatch] = useReducer(editorReducer, { project: boot, past: [], future: [] });
  const doc = editor.project;
  const [pageId, setPageId] = useState(() => boot.pages[0]?.id ?? '');
  const diagram: Diagram = pageById(doc, pageId) ?? doc.pages[0] ?? emptyDiagram(tx.untitled);
  const type = pageType(diagram);
  const project = useSavedProject('flowDiagram', doc, tx.untitled);
  const when = useRelativeTime();
  const [simulating, setSimulating] = useState<string | null>(null);
  useSaveShortcut(() => {
    void project.save(projectName(doc) || tx.untitled);
  });

  const [mode, setMode] = useState<Mode>('edit');
  const [selection, setSelection] = useState<Selection>(null);
  const [side, setSide] = useState<SideTab>('shapes');
  const [notice, setNotice] = useState<Notice>(null);
  const [live, setLive] = useState(() => !prefersReducedMotion());
  const [lens, setLens] = useState<NodeKind | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [reachMode, setReachMode] = useState<ReachMode>('both');
  const [routeEnds, setRouteEnds] = useState({ from: '', to: '' });
  const [pick, setPick] = useState<RoutePick>(null);
  const [playStep, setPlayStep] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const canvas = useRef<CanvasHandle>(null);
  const editBase = useRef<FlowProject | null>(null);
  const ids = { name: useId(), side: useId(), hint: useId() };

  /* ── Edición ──────────────────────────────────────────────────────────────────────────── */

  const docRef = useRef(doc);
  useEffect(() => {
    docRef.current = doc;
  }, [doc]);

  const applyProject = useCallback((next: FlowProject, record = true, base?: FlowProject) => {
    dispatch(
      base ? { type: 'apply', project: next, record, base } : { type: 'apply', project: next, record },
    );
  }, []);

  /** Cambio de la página abierta (el lienzo y los paneles trabajan sobre una página). */
  const apply = useCallback(
    (next: Diagram, record = true, base?: Diagram) => {
      const current = docRef.current;
      applyProject(replacePage(current, next), record, base ? replacePage(current, base) : undefined);
    },
    [applyProject],
  );

  const linkName = useCallback((id: string) => pageById(doc, id)?.name ?? '', [doc]);

  const say = (text: string, kind: 'info' | 'error' = 'info') => {
    setNotice({ kind, text });
  };

  const addShape = (kind: NodeKind, at?: { x: number; y: number }) => {
    if (!KINDS_BY_TYPE[type].includes(kind)) return;
    const result = addNode(
      diagram,
      kind,
      at ??
        (type === 'mockup' ? nextScreenSlot(diagram, kind) : null) ??
        canvas.current?.center() ?? {
          x: 0,
          y: 0,
        },
      tx.newLabel[kind],
    );
    if (!result) {
      say(format(tx.limitNodes, { max: MAX_NODES }), 'error');
      return;
    }
    apply(result.diagram);
    setSelection({ type: 'node', id: result.id });
    setMode('edit');
  };

  const connect = (from: string, to: string) => {
    const result = addEdge(diagram, from, to);
    if ('error' in result) {
      say(tx.connectErrors[result.error], 'error');
      return;
    }
    apply(result.diagram);
    setSelection({ type: 'edge', id: result.id });
    const nodes = nodeMap(result.diagram);
    const name = (id: string) => {
      const node = nodes.get(id);
      return node ? node.label || tx.kinds[node.kind] : '';
    };
    say(format(tx.connected, { from: name(from), to: name(to) }));
  };

  const remove = (target: NonNullable<Selection>) => {
    apply(target.type === 'node' ? removeNode(diagram, target.id) : removeEdge(diagram, target.id));
    setSelection(null);
    say(tx.removed);
  };

  /** Ediciones de texto: un solo paso de deshacer por cada vez que se edita un campo. */
  const phased = (phase: EditPhase, next: Diagram) => {
    if (phase === 'start') {
      editBase.current = doc;
      return;
    }
    if (phase === 'end') {
      const base = editBase.current;
      editBase.current = null;
      if (base && base !== doc) applyProject(doc, true, base);
      return;
    }
    apply(next, phase === 'once' || !editBase.current);
  };

  /* ── Páginas ──────────────────────────────────────────────────────────────────────────── */

  const openPage = (id: string) => {
    if (!pageById(doc, id) || id === diagram.id) return;
    setPageId(id);
    resetView();
  };

  const addNewPage = (kind: 'flow' | 'database' | 'mobile' | 'web', parentId?: string) => {
    const pageKind = kind === 'mobile' || kind === 'web' ? 'mockup' : kind;
    const result = addPage(doc, {
      type: pageKind,
      name: tx.pages.newNames[kind],
      ...(pageKind === 'mockup' ? { device: kind === 'web' ? 'web' : 'mobile' } : {}),
      ...(parentId ? { parentId } : {}),
    });
    if (!result) {
      say(format(tx.pages.limit, { max: MAX_PAGES }), 'error');
      return null;
    }
    applyProject(result.project);
    setPageId(result.id);
    resetView();
    setSide('shapes');
    setMode('edit');
    return result;
  };

  const onRemovePage = (id: string) => {
    const page = pageById(doc, id);
    if (!page || !window.confirm(format(tx.pages.confirmRemove, { name: page.name || tx.untitled }))) return;
    const next = removePage(doc, id);
    applyProject(next);
    if (id === diagram.id) setPageId(page.parentId ?? next.pages[0]?.id ?? '');
    say(tx.removed);
  };

  const onSubprocess = (nodeId: string) => {
    const result = createSubprocess(doc, diagram.id, nodeId, tx.subprocess);
    if (!result) {
      say(format(tx.pages.limit, { max: MAX_PAGES }), 'error');
      return;
    }
    applyProject(result.project);
    setPageId(result.id);
    resetView();
    say(format(tx.subprocess.created, { name: pageById(result.project, result.id)?.name ?? '' }));
  };

  /** Crea una pantalla del mismo dispositivo y enlaza el elemento a ella. */
  const onNewScreen = (nodeId: string) => {
    const node = diagram.nodes.find((n) => n.id === nodeId);
    const device = diagram.device ?? 'mobile';
    const result = addPage(doc, {
      type: 'mockup',
      device,
      name: [node?.label, tx.pages.newNames[device]].find(Boolean) ?? '',
      parentId: diagram.id,
    });
    if (!result) {
      say(format(tx.pages.limit, { max: MAX_PAGES }), 'error');
      return;
    }
    const source = pageById(result.project, diagram.id);
    const linked = source
      ? replacePage(result.project, updateNode(source, nodeId, { link: result.id }))
      : result.project;
    applyProject(linked);
    setPageId(result.id);
    resetView();
  };

  const startSimulation = () => {
    const first = type === 'mockup' ? diagram.id : doc.pages.find((p) => pageType(p) === 'mockup')?.id;
    if (!first) {
      say(tx.simulate.empty, 'error');
      return;
    }
    setSimulating(first);
  };

  const undo = () => {
    dispatch({ type: 'undo' });
  };
  const redo = () => {
    dispatch({ type: 'redo' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isTextField(event.target)) return;
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === 'z') {
      event.preventDefault();
      if (event.shiftKey) redo();
      else undo();
    } else if (mod && key === 'y') {
      event.preventDefault();
      redo();
    } else if ((event.key === 'Delete' || event.key === 'Backspace') && selection?.type === 'edge') {
      event.preventDefault();
      remove(selection);
    }
  };

  /* ── Historial ────────────────────────────────────────────────────────────────────────── */

  const resetView = () => {
    setSelection(null);
    setFocus(null);
    setRouteEnds({ from: '', to: '' });
    setPick(null);
    setPlaying(false);
    setPlayStep(null);
    setLens(null);
  };

  const confirmDiscard = () => !project.dirty || window.confirm(tx.confirmDiscard);

  const load = (next: FlowProject) => {
    dispatch({ type: 'load', project: next });
    setPageId(next.pages[0]?.id ?? '');
    resetView();
  };

  /** Muestra un proyecto nuevo (plantilla, importado o copia): queda SIN guardar hasta «Guardar». */
  const showNew = (next: FlowProject) => {
    project.startNew(next);
    load(next);
  };

  const onNew = (template: TemplateId | null) => {
    if (!confirmDiscard()) return;
    showNew(
      template
        ? buildTemplate(template, locale, tx.templateNames[template])
        : projectOf(emptyDiagram(tx.untitled)),
    );
    setMode('edit');
  };

  /** Contenido guardado → proyecto validado (un contenido manipulado se rechaza). */
  const loadSaved = (content: Record<string, unknown> | null) => {
    const parsed = content ? sanitizeProject(content) : null;
    if (!parsed) say(tx.openFailed, 'error');
    return parsed;
  };

  const openSaved = async (id: string) => {
    if (id === project.current?.id) return;
    if (!confirmDiscard()) return;
    const parsed = loadSaved(await project.open(id));
    if (!parsed) return;
    load(parsed);
  };

  const duplicateSaved = async (id: string) => {
    const parsed = loadSaved(await project.peek(id));
    if (!parsed || !confirmDiscard()) return;
    showNew(cloneProject(parsed, format(tx.copyOf, { name: projectName(parsed) || tx.untitled })));
  };

  const downloadSaved = async (id: string) => {
    const parsed = loadSaved(await project.peek(id));
    if (parsed) download('package', parsed);
  };

  const onDeleteItem = (id: string) => {
    const item = project.items.find((p) => p.id === id);
    if (!item || !window.confirm(format(tx.confirmDelete, { name: item.name || tx.untitled }))) return;
    void project.remove(id);
  };

  const onImport = async (file: File) => {
    if (file.size > MAX_IMPORT) {
      say(tx.importTooLarge, 'error');
      return;
    }
    try {
      const parsed = sanitizeProject(parseFlowJson(await file.text()));
      if (!parsed || parsed.pages.every((p) => p.nodes.length === 0)) throw new Error('invalid');
      if (!confirmDiscard()) return;
      const copy = cloneProject(parsed, projectName(parsed));
      showNew(copy);
      say(format(tx.imported, { name: projectName(copy) }));
    } catch {
      say(tx.importInvalid, 'error');
    }
  };

  const download = (kind: ExportKind, target: FlowProject = doc) => {
    if (target.pages.every((p) => p.nodes.length === 0)) {
      say(tx.emptyDownload, 'error');
      return;
    }
    const file = buildDownload(kind, target, exportTexts(tx, locale));
    saveDownload(file);
    say(format(tx.downloaded, { name: file.name }));
  };

  /* ── Explorar ─────────────────────────────────────────────────────────────────────────── */

  const nodes = useMemo(() => nodeMap(diagram), [diagram]);
  const focusId = focus && nodes.has(focus) ? focus : null;
  const routeFrom = nodes.has(routeEnds.from) ? routeEnds.from : '';
  const routeTo = nodes.has(routeEnds.to) ? routeEnds.to : '';
  const routeResult = useMemo(
    () => (routeFrom && routeTo ? route(diagram, routeFrom, routeTo) : null),
    [diagram, routeFrom, routeTo],
  );
  const reaches = useMemo(
    () => (focusId ? { up: reach(diagram, focusId, 'up'), down: reach(diagram, focusId, 'down') } : null),
    [diagram, focusId],
  );

  const activate = (id: string) => {
    if (pick === 'from') {
      setRouteEnds((r) => ({ from: id, to: r.to === id ? '' : r.to }));
      setPick('to');
      setPlayStep(null);
      return;
    }
    if (pick === 'to') {
      setRouteEnds((r) => ({ ...r, to: id }));
      setPick(null);
      setFocus(null);
      setPlayStep(null);
      return;
    }
    setRouteEnds({ from: '', to: '' });
    setPlayStep(null);
    setFocus((current) => (current === id ? null : id));
  };

  // Recorrido de la ruta: avanza un paso cada 0,9 s y se detiene en el destino.
  const routeLength = routeResult?.nodes.length ?? 0;
  useEffect(() => {
    if (!playing || routeLength === 0) return;
    const timer = window.setTimeout(() => {
      if (playStep === null || playStep >= routeLength - 1) setPlaying(false);
      else setPlayStep(playStep + 1);
    }, 900);
    return () => {
      window.clearTimeout(timer);
    };
  }, [playing, playStep, routeLength]);

  const highlight = useMemo<Highlight | null>(() => {
    const nodeStates = new Map<string, NodeState>();
    const edgeStates = new Map<string, EdgeState>();
    if (mode === 'explore' && routeResult) {
      const order = new Map<string, number>();
      routeResult.nodes.forEach((id, i) => {
        order.set(id, i + 1);
        if (playStep === null || i < playStep) nodeStates.set(id, 'route');
        else if (i === playStep) nodeStates.set(id, 'active');
      });
      routeResult.edges.forEach((id, i) => {
        if (playStep === null) edgeStates.set(id, 'route');
        else if (i < playStep) edgeStates.set(id, i === playStep - 1 ? 'route' : 'done');
      });
      return { nodes: nodeStates, edges: edgeStates, order };
    }
    if (mode === 'explore' && focusId && reaches) {
      if (reachMode !== 'down') {
        for (const id of reaches.up.nodes) nodeStates.set(id, 'up');
        for (const id of reaches.up.edges) edgeStates.set(id, 'up');
      }
      if (reachMode !== 'up') {
        for (const id of reaches.down.nodes) nodeStates.set(id, 'down');
        for (const id of reaches.down.edges) edgeStates.set(id, 'down');
      }
      nodeStates.set(focusId, 'focus');
      return { nodes: nodeStates, edges: edgeStates };
    }
    if (lens) {
      for (const node of diagram.nodes) if (node.kind === lens) nodeStates.set(node.id, 'lens');
      for (const edge of diagram.edges)
        if (nodeStates.has(edge.from) || nodeStates.has(edge.to)) edgeStates.set(edge.id, 'lens');
      return { nodes: nodeStates, edges: edgeStates };
    }
    return null;
  }, [mode, routeResult, playStep, focusId, reaches, reachMode, lens, diagram]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setSelection(null);
    setPick(null);
    setPlaying(false);
  };

  return (
    <div className={styles.app} onKeyDown={onKeyDown}>
      <ProjectBar
        project={project}
        name={projectName(doc) || tx.untitled}
        noun={tx.noun}
        onNew={() => {
          showNew(projectOf(emptyDiagram(tx.untitled)));
          setMode('edit');
        }}
        onOpen={(content) => {
          const parsed = loadSaved(content);
          if (parsed) load(parsed);
        }}
      />
      <div className={styles.topbar} role="toolbar" aria-label={tx.toolbarLabel}>
        <div className={styles.nameBlock}>
          <label htmlFor={ids.name} className={styles.srOnly}>
            {diagram.id === doc.pages[0]?.id ? tx.nameLabel : tx.pageNameLabel}
          </label>
          <input
            id={ids.name}
            className={styles.nameInput}
            value={diagram.name}
            placeholder={tx.untitled}
            maxLength={80}
            onFocus={() => {
              phased('start', diagram);
            }}
            onChange={(event) => {
              phased('live', renameDiagram(diagram, event.target.value));
            }}
            onBlur={() => {
              phased('end', diagram);
            }}
          />
        </div>
        <div className={styles.segmented} role="group" aria-label={tx.modeLabel}>
          <button
            type="button"
            aria-pressed={mode === 'edit'}
            onClick={() => {
              switchMode('edit');
            }}
          >
            <Pencil aria-hidden="true" />
            {tx.modes.edit}
          </button>
          <button
            type="button"
            aria-pressed={mode === 'explore'}
            onClick={() => {
              switchMode('explore');
            }}
          >
            <ScanSearch aria-hidden="true" />
            {tx.modes.explore}
          </button>
        </div>
        <Button
          variant="outline"
          size="sm"
          iconStart={<Play aria-hidden="true" />}
          title={tx.simulate.hint}
          disabled={!doc.pages.some((p) => pageType(p) === 'mockup')}
          onClick={startSimulation}
        >
          {tx.simulate.open}
        </Button>
        <div className={styles.undoGroup}>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={tx.undo}
            title={`${tx.undo} (Ctrl/⌘+Z)`}
            disabled={editor.past.length === 0}
            onClick={undo}
          >
            <Undo2 aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.iconButton}
            aria-label={tx.redo}
            title={`${tx.redo} (Ctrl/⌘+Y)`}
            disabled={editor.future.length === 0}
            onClick={redo}
          >
            <Redo2 aria-hidden="true" />
          </button>
        </div>
        <div className={styles.downloads}>
          <Button
            variant="primary"
            size="sm"
            iconStart={<FileArchive aria-hidden="true" />}
            aria-describedby={ids.hint}
            onClick={() => {
              download('package');
            }}
          >
            {tx.download}
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconStart={<FileDown aria-hidden="true" />}
            onClick={() => {
              download('pdf');
            }}
          >
            {tx.downloadPdf}
          </Button>
          <Button
            variant="outline"
            size="sm"
            iconStart={<FileCode2 aria-hidden="true" />}
            onClick={() => {
              download('drawio');
            }}
          >
            {tx.downloadDrawio}
          </Button>
          <p id={ids.hint} className={styles.downloadHint}>
            {tx.downloadHint}
          </p>
        </div>
      </div>

      <p className={styles.notice} role="status" data-kind={notice?.kind}>
        {notice?.text}
      </p>

      {doc.pages.length > 1 && (
        <nav className={styles.crumbs} aria-label={tx.pages.path}>
          <ol>
            {pagePath(doc, diagram.id).map((page, i, all) => (
              <li key={page.id}>
                {i > 0 && <ChevronRight aria-hidden="true" />}
                {i === all.length - 1 ? (
                  <span aria-current="page">
                    <PageIcon page={page} />
                    {page.name || tx.untitled}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      openPage(page.id);
                    }}
                  >
                    <PageIcon page={page} />
                    {page.name || tx.untitled}
                  </button>
                )}
              </li>
            ))}
          </ol>
          <button
            type="button"
            className={styles.crumbsAll}
            onClick={() => {
              setSide('pages');
            }}
          >
            {format(tx.pages.count, { count: doc.pages.length })}
          </button>
        </nav>
      )}

      <div className={styles.workspace}>
        <section className={styles.sidePanel} aria-label={tx.sideLabel}>
          <div className={styles.tabs} role="tablist" aria-label={tx.sideLabel}>
            {SIDE_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`${ids.side}-${tab}`}
                aria-selected={side === tab}
                aria-controls={`${ids.side}-panel`}
                tabIndex={side === tab ? 0 : -1}
                onClick={() => {
                  setSide(tab);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
                    event.preventDefault();
                    const i = SIDE_TABS.indexOf(tab);
                    const step = event.key === 'ArrowRight' ? 1 : SIDE_TABS.length - 1;
                    const next = SIDE_TABS[(i + step) % SIDE_TABS.length] ?? 'shapes';
                    setSide(next);
                    document.getElementById(`${ids.side}-${next}`)?.focus();
                  }
                }}
              >
                {tx.tabs[tab]}
                {tab === 'history' && project.listState === 'ready' && (
                  <span className={styles.count}>{project.items.length}</span>
                )}
                {tab === 'pages' && <span className={styles.count}>{doc.pages.length}</span>}
              </button>
            ))}
          </div>
          <div
            id={`${ids.side}-panel`}
            role="tabpanel"
            aria-labelledby={`${ids.side}-${side}`}
            className={styles.tabPanel}
          >
            {side === 'shapes' ? (
              <Palette
                tx={tx}
                kinds={KINDS_BY_TYPE[type]}
                disabled={diagram.nodes.length >= MAX_NODES}
                onAdd={(kind) => {
                  addShape(kind);
                }}
              />
            ) : side === 'pages' ? (
              <PagesPanel
                tx={tx}
                project={doc}
                currentId={diagram.id}
                onOpen={openPage}
                onAdd={(kind) => {
                  addNewPage(kind, diagram.id);
                }}
                onRemove={onRemovePage}
              />
            ) : (
              <HistoryPanel
                tx={tx}
                items={project.items}
                listState={project.listState}
                currentId={project.current?.id ?? null}
                when={when}
                onOpen={(id) => {
                  void openSaved(id);
                }}
                onDuplicate={(id) => {
                  void duplicateSaved(id);
                }}
                onDownload={(id) => {
                  void downloadSaved(id);
                }}
                onRetry={() => {
                  void project.refresh();
                }}
                onDelete={onDeleteItem}
                onNew={onNew}
                onImport={(file) => {
                  void onImport(file);
                }}
              />
            )}
          </div>
        </section>

        <div className={styles.stage}>
          <FlowCanvas
            diagram={diagram}
            mode={mode}
            selection={selection}
            highlight={highlight}
            live={live}
            lens={lens}
            tx={tx}
            handle={canvas}
            onSelect={setSelection}
            onChange={apply}
            onConnect={connect}
            onAdd={addShape}
            onDelete={remove}
            onActivate={activate}
            onLens={setLens}
            onLive={setLive}
            onEmptyAction={() => {
              onNew(type === 'database' ? 'database' : 'purchase');
            }}
            linkName={linkName}
          />
        </div>

        <section className={styles.rightPanel} aria-label={mode === 'edit' ? tx.inspector : tx.explore}>
          {mode === 'edit' ? (
            <Inspector
              tx={tx}
              diagram={diagram}
              project={doc}
              onGoTo={openPage}
              onSubprocess={onSubprocess}
              onNewScreen={onNewScreen}
              selection={selection}
              onSelect={setSelection}
              onUpdateNode={(id, patch, phase) => {
                phased(phase, Object.keys(patch).length ? updateNode(diagram, id, patch) : diagram);
              }}
              onUpdateEdge={(id, patch, phase) => {
                phased(phase, Object.keys(patch).length ? updateEdge(diagram, id, patch) : diagram);
              }}
              onReverse={(id) => {
                apply(reverseEdge(diagram, id));
              }}
              onConnect={connect}
              onDuplicate={(id) => {
                const result = duplicateNode(diagram, id);
                if (result) {
                  apply(result.diagram);
                  setSelection({ type: 'node', id: result.id });
                }
              }}
              onDelete={remove}
            />
          ) : (
            <ExplorePanel
              tx={tx}
              diagram={diagram}
              linkName={linkName}
              onGoTo={openPage}
              focus={focusId}
              reachMode={reachMode}
              reachCount={{ up: reaches?.up.nodes.size ?? 0, down: reaches?.down.nodes.size ?? 0 }}
              routeFrom={routeFrom}
              routeTo={routeTo}
              routeResult={routeResult}
              pick={pick}
              playStep={playStep}
              playing={playing}
              onFocus={setFocus}
              onReachMode={setReachMode}
              onRoute={(from, to) => {
                setRouteEnds({ from, to });
                setPlayStep(null);
                setPlaying(false);
                if (from && to) setFocus(null);
              }}
              onPick={setPick}
              onPlay={(play) => {
                if (play) setPlayStep(0);
                setPlaying(play);
              }}
            />
          )}
        </section>
      </div>

      <TextOutline tx={tx} diagram={diagram} linkName={linkName} />

      {simulating && (
        <SimulateDialog
          tx={tx}
          project={doc}
          startId={simulating}
          onClose={() => {
            setSimulating(null);
          }}
        />
      )}

      <p className={styles.privacy}>
        <ShieldCheck aria-hidden="true" />
        {tx.privacy}
      </p>
      <details className={styles.guide}>
        <summary>{tx.shortcutsTitle}</summary>
        <dl>
          {tx.shortcuts.map((item) => (
            <div key={item.keys}>
              <dt>
                <kbd>{item.keys}</kbd>
              </dt>
              <dd>{item.action}</dd>
            </div>
          ))}
        </dl>
      </details>
    </div>
  );
}
