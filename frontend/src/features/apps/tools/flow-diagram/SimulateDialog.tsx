import { ArrowLeft, Play, RotateCcw, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { format } from '../../../../i18n/config';
import { diagramBounds, edgeGeometry } from './lib/geometry';
import { edgeHex, kindHex, nodeMap, pageType, type Diagram, type FlowNode } from './lib/model';
import { pageById, type FlowProject } from './lib/project';
import { DeviceFrame, NodeGraphic } from './NodeGraphic';
import { PageIcon } from './FlowPanels';
import type { FlowTexts } from './texts';
import styles from './FlowDiagramApp.module.css';

/*
 * Simulación: recorre las pantallas (o cualquier página) como en la aplicación real. Los elementos
 * enlazados son vínculos accesibles (clic, Intro o Espacio); un clic fuera de ellos los resalta un
 * momento para mostrar dónde se puede tocar.
 */

const PAD = 24;

export function SimulateDialog({
  tx,
  project,
  startId,
  onClose,
}: {
  readonly tx: FlowTexts;
  readonly project: FlowProject;
  readonly startId: string;
  readonly onClose: (lastPageId: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [trail, setTrail] = useState<readonly string[]>([startId]);
  const [flash, setFlash] = useState(0);
  const currentId = trail[trail.length - 1] ?? startId;
  const page = pageById(project, currentId) ?? project.pages[0];
  const screens = project.pages.filter((p) => pageType(p) === 'mockup');

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
    return () => {
      if (node?.open) node.close();
    };
  }, []);

  useEffect(() => {
    if (!flash) return;
    const timer = window.setTimeout(() => {
      setFlash(0);
    }, 700);
    return () => {
      window.clearTimeout(timer);
    };
  }, [flash]);

  const go = (id: string) => {
    if (id === currentId || !pageById(project, id)) return;
    setTrail((t) => [...t, id].slice(-100));
  };
  const back = () => {
    setTrail((t) => (t.length > 1 ? t.slice(0, -1) : t));
  };

  if (!page) return null;
  const index = screens.findIndex((p) => p.id === page.id);
  const linked = page.nodes.filter((n) => n.link && n.link !== page.id && pageById(project, n.link));

  return (
    <dialog
      ref={dialog}
      className={styles.simDialog}
      aria-labelledby={titleId}
      onClose={() => {
        onClose(currentId);
      }}
    >
      <div className={styles.simPanel}>
        <header className={styles.simHead}>
          <div className={styles.simTitle}>
            <span className={styles.simEyebrow}>
              <Play aria-hidden="true" />
              {tx.simulate.title}
            </span>
            <h2 id={titleId}>
              <PageIcon page={page} />
              {page.name || tx.untitled}
            </h2>
            {index >= 0 && (
              <p className={styles.panelHint}>
                {format(tx.simulate.screen, { n: index + 1, total: screens.length })}
              </p>
            )}
          </div>
          <div className={styles.simActions}>
            <button type="button" className={styles.simButton} disabled={trail.length < 2} onClick={back}>
              <ArrowLeft aria-hidden="true" />
              {tx.simulate.back}
            </button>
            <button
              type="button"
              className={styles.simButton}
              disabled={trail.length < 2}
              onClick={() => {
                setTrail([startId]);
              }}
            >
              <RotateCcw aria-hidden="true" />
              {tx.simulate.restart}
            </button>
            <button
              type="button"
              className={styles.simClose}
              aria-label={tx.simulate.close}
              title={tx.simulate.close}
              onClick={() => dialog.current?.close()}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className={styles.simBody}>
          <Screen
            key={page.id}
            page={page}
            project={project}
            tx={tx}
            flash={flash > 0}
            onMiss={() => {
              setFlash((f) => f + 1);
            }}
            onGo={go}
          />
          <aside className={styles.simSide}>
            {linked.length === 0 ? (
              <p className={styles.panelHint}>{tx.simulate.noLinks}</p>
            ) : (
              <p className={styles.panelHint}>{tx.simulate.hint}</p>
            )}
            {screens.length > 1 && (
              <ol className={styles.simScreens} aria-label={tx.pages.title}>
                {screens.map((screen) => (
                  <li key={screen.id}>
                    <button
                      type="button"
                      aria-current={screen.id === page.id ? 'page' : undefined}
                      onClick={() => {
                        go(screen.id);
                      }}
                    >
                      <PageIcon page={screen} />
                      {screen.name || tx.untitled}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </aside>
        </div>
      </div>
    </dialog>
  );
}

function Screen({
  page,
  project,
  tx,
  flash,
  onMiss,
  onGo,
}: {
  readonly page: Diagram;
  readonly project: FlowProject;
  readonly tx: FlowTexts;
  readonly flash: boolean;
  readonly onMiss: () => void;
  readonly onGo: (id: string) => void;
}) {
  const bounds = diagramBounds(page) ?? { x: 0, y: 0, w: 390, h: 400 };
  const nodes = nodeMap(page);
  const target = (node: FlowNode) => (node.link ? pageById(project, node.link) : undefined);
  const activate = (node: FlowNode) => {
    const to = target(node);
    if (to && to.id !== page.id) onGo(to.id);
  };
  const onKey = (event: KeyboardEvent, node: FlowNode) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate(node);
    }
  };
  return (
    <svg
      className={styles.simScreen}
      data-device={pageType(page) === 'mockup' ? (page.device ?? 'mobile') : undefined}
      data-flash={flash || undefined}
      viewBox={`${bounds.x - PAD} ${bounds.y - PAD} ${bounds.w + PAD * 2} ${bounds.h + PAD * 2}`}
      role="group"
      aria-label={`${tx.simulate.stage}: ${page.name}`}
      onClick={onMiss}
    >
      {pageType(page) === 'mockup' && <DeviceFrame device={page.device ?? 'mobile'} />}
      {page.edges.map((edge) => {
        const from = nodes.get(edge.from);
        const to = nodes.get(edge.to);
        if (!from || !to) return null;
        const g = edgeGeometry(from, to);
        return (
          <g key={edge.id} style={{ color: edgeHex(edge, nodes) }} className={styles.simEdge}>
            <path d={g.path} />
            <polygon points={g.arrow.map((p) => `${p.x},${p.y}`).join(' ')} />
          </g>
        );
      })}
      {page.nodes.map((node) => {
        const to = target(node);
        const live = to && to.id !== page.id;
        const graphic = <NodeGraphic node={node} linked={Boolean(live)} />;
        return live ? (
          <g
            key={node.id}
            className={styles.simHot}
            transform={`translate(${node.x} ${node.y})`}
            style={{ '--c': kindHex(node.kind) } as CSSProperties}
            role="link"
            tabIndex={0}
            aria-label={format(tx.simulate.linked, {
              label: node.label || tx.kinds[node.kind],
              name: to.name || tx.untitled,
            })}
            onClick={(event) => {
              event.stopPropagation();
              activate(node);
            }}
            onKeyDown={(event) => {
              onKey(event, node);
            }}
          >
            {graphic}
          </g>
        ) : (
          <g
            key={node.id}
            className={styles.simNode}
            transform={`translate(${node.x} ${node.y})`}
            style={{ '--c': kindHex(node.kind) } as CSSProperties}
            data-kind={node.kind}
            aria-hidden="true"
          >
            {graphic}
          </g>
        );
      })}
    </svg>
  );
}
