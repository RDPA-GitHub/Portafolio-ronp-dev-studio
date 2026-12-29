import {
  FileArchive,
  FileDown,
  FileCode2,
  Pencil,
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
  Palette,
  TextOutline,
  type EditPhase,
  type ReachMode,
  type RoutePick,
} from './FlowPanels';
import { parseFlowJson } from './lib/exporters';
import { reach, route } from './lib/graph';
import { readHistory, removeFromHistory, upsert, writeHistory, type HistoryStore } from './lib/history';
import {
  MAX_NODES,
  addEdge,
  addNode,
  cloneDiagram,
  duplicateNode,
  emptyDiagram,
  nodeMap,
  removeEdge,
  removeNode,
  renameDiagram,
  reverseEdge,
  sanitizeDiagram,
  updateEdge,
  updateNode,
  type Diagram,
  type NodeKind,
} from './lib/model';
import { buildDownload, saveDownload, type ExportKind } from './lib/package';
import { buildTemplate } from './lib/templates';
import { FLOW_TEXTS, exportTexts, type TemplateId } from './texts';
import styles from './FlowDiagramApp.module.css';

/* ── Deshacer / rehacer ──────────────────────────────────────────────────────────────────── */

interface EditorState {
  readonly diagram: Diagram;
  readonly past: readonly Diagram[];
  readonly future: readonly Diagram[];
}

type EditorAction =
  | { readonly type: 'apply'; readonly diagram: Diagram; readonly record: boolean; readonly base?: Diagram }
  | { readonly type: 'undo' }
  | { readonly type: 'redo' }
  | { readonly type: 'load'; readonly diagram: Diagram };

const MAX_UNDO = 100;

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'apply':
      if (action.diagram === state.diagram && !action.base) return state;
      return action.record
        ? {
            diagram: action.diagram,
            past: [...state.past, action.base ?? state.diagram].slice(-MAX_UNDO),
            future: [],
          }
        : { ...state, diagram: action.diagram };
    case 'undo': {
      const previous = state.past[state.past.length - 1];
      if (!previous) return state;
      return { diagram: previous, past: state.past.slice(0, -1), future: [state.diagram, ...state.future] };
    }
    case 'redo': {
      const next = state.future[0];
      if (!next) return state;
      return { diagram: next, past: [...state.past, state.diagram], future: state.future.slice(1) };
    }
    case 'load':
      return { diagram: action.diagram, past: [], future: [] };
  }
}

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const MAX_IMPORT = 1024 * 1024;
type Notice = { readonly kind: 'info' | 'error'; readonly text: string } | null;
type SideTab = 'shapes' | 'history';

/**
 * Diagramas de flujo: editor en el navegador con historial local, modo Explorar (alcance de cada
 * paso y rutas con recorrido animado) y descarga en paquete (PDF + .drawio editable + JSON + SVG).
 */
export function FlowDiagramApp() {
  const { locale } = useI18n();
  const tx = FLOW_TEXTS[locale];

  const [boot] = useState(() => {
    const stored = readHistory();
    const diagram =
      stored.items.find((d) => d.id === stored.currentId) ??
      stored.items[0] ??
      buildTemplate('purchase', locale, tx.templateNames.purchase);
    return { store: stored, diagram };
  });
  const storeRef = useRef<HistoryStore>(boot.store);
  const [store, setStore] = useState<HistoryStore>(boot.store);
  const [saveFailed, setSaveFailed] = useState(false);
  const [editor, dispatch] = useReducer(editorReducer, {
    diagram: boot.diagram,
    past: [],
    future: [],
  });
  const diagram = editor.diagram;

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
  const [now, setNow] = useState(() => Date.now());
  const canvas = useRef<CanvasHandle>(null);
  const editBase = useRef<Diagram | null>(null);
  const ids = { name: useId(), side: useId(), hint: useId() };

  /* ── Guardado ─────────────────────────────────────────────────────────────────────────── */

  const commitStore = useCallback((next: HistoryStore) => {
    storeRef.current = next;
    setStore(next);
    setSaveFailed(!writeHistory(next));
  }, []);

  // Guarda el diagrama abierto con una pequeña espera (no en cada movimiento del arrastre).
  useEffect(() => {
    const timer = window.setTimeout(() => {
      commitStore(upsert(storeRef.current, diagram));
      setNow(Date.now());
    }, 400);
    return () => {
      window.clearTimeout(timer);
    };
  }, [diagram, commitStore]);

  // Refresca los «hace 5 minutos» del historial.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 30_000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  /* ── Edición ──────────────────────────────────────────────────────────────────────────── */

  const apply = useCallback((next: Diagram, record = true, base?: Diagram) => {
    dispatch(
      base ? { type: 'apply', diagram: next, record, base } : { type: 'apply', diagram: next, record },
    );
  }, []);

  const say = (text: string, kind: 'info' | 'error' = 'info') => {
    setNotice({ kind, text });
  };

  const addShape = (kind: NodeKind, at?: { x: number; y: number }) => {
    const result = addNode(
      diagram,
      kind,
      at ?? canvas.current?.center() ?? { x: 0, y: 0 },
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
      editBase.current = diagram;
      return;
    }
    if (phase === 'end') {
      const base = editBase.current;
      editBase.current = null;
      if (base && base !== diagram) apply(diagram, true, base);
      return;
    }
    apply(next, phase === 'once' || !editBase.current);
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

  const open = (next: Diagram) => {
    commitStore(upsert(upsert(storeRef.current, diagram, false), next));
    dispatch({ type: 'load', diagram: next });
    resetView();
  };

  const findItem = (id: string) => (id === diagram.id ? diagram : store.items.find((d) => d.id === id));

  const onNew = (template: TemplateId | null) => {
    open(template ? buildTemplate(template, locale, tx.templateNames[template]) : emptyDiagram(tx.untitled));
    setMode('edit');
  };

  const onDeleteItem = (id: string) => {
    const item = findItem(id);
    if (!item || !window.confirm(format(tx.confirmDelete, { name: item.name || tx.untitled }))) return;
    const next = removeFromHistory(upsert(storeRef.current, diagram, false), id);
    if (id !== diagram.id) {
      commitStore(next);
      return;
    }
    const replacement = next.items[0] ?? emptyDiagram(tx.untitled);
    commitStore(upsert(next, replacement));
    dispatch({ type: 'load', diagram: replacement });
    resetView();
  };

  const onImport = async (file: File) => {
    if (file.size > MAX_IMPORT) {
      say(tx.importTooLarge, 'error');
      return;
    }
    try {
      const parsed = sanitizeDiagram(parseFlowJson(await file.text()));
      if (!parsed || parsed.nodes.length === 0) throw new Error('invalid');
      const copy = cloneDiagram(parsed, parsed.name);
      open(copy);
      say(format(tx.imported, { name: copy.name }));
    } catch {
      say(tx.importInvalid, 'error');
    }
  };

  const download = (kind: ExportKind, target: Diagram = diagram) => {
    if (target.nodes.length === 0) {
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

  const historyItems = store.items.map((d) => (d.id === diagram.id ? diagram : d));
  if (!historyItems.some((d) => d.id === diagram.id)) historyItems.unshift(diagram);

  const switchMode = (next: Mode) => {
    setMode(next);
    setSelection(null);
    setPick(null);
    setPlaying(false);
  };

  return (
    <div className={styles.app} onKeyDown={onKeyDown}>
      <div className={styles.topbar} role="toolbar" aria-label={tx.toolbarLabel}>
        <div className={styles.nameBlock}>
          <label htmlFor={ids.name} className={styles.srOnly}>
            {tx.nameLabel}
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
          <span className={styles.saveState} data-failed={saveFailed || undefined}>
            <ShieldCheck aria-hidden="true" />
            {saveFailed ? tx.notSaved : tx.saved}
          </span>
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

      <div className={styles.workspace}>
        <section className={styles.sidePanel} aria-label={tx.sideLabel}>
          <div className={styles.tabs} role="tablist" aria-label={tx.sideLabel}>
            {(['shapes', 'history'] as const).map((tab) => (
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
                    const next = tab === 'shapes' ? 'history' : 'shapes';
                    setSide(next);
                    document.getElementById(`${ids.side}-${next}`)?.focus();
                  }
                }}
              >
                {tx.tabs[tab]}
                {tab === 'history' && <span className={styles.count}>{historyItems.length}</span>}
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
                disabled={diagram.nodes.length >= MAX_NODES}
                onAdd={(kind) => {
                  addShape(kind);
                }}
              />
            ) : (
              <HistoryPanel
                tx={tx}
                locale={locale}
                items={historyItems}
                currentId={diagram.id}
                now={now}
                onOpen={(id) => {
                  const item = findItem(id);
                  if (item && id !== diagram.id) open(item);
                }}
                onDuplicate={(id) => {
                  const item = findItem(id);
                  if (item) open(cloneDiagram(item, format(tx.copyOf, { name: item.name || tx.untitled })));
                }}
                onDownload={(id) => {
                  const item = findItem(id);
                  if (item) download('package', item);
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
              onNew('purchase');
            }}
          />
        </div>

        <section className={styles.rightPanel} aria-label={mode === 'edit' ? tx.inspector : tx.explore}>
          {mode === 'edit' ? (
            <Inspector
              tx={tx}
              diagram={diagram}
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

      <TextOutline tx={tx} diagram={diagram} />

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
