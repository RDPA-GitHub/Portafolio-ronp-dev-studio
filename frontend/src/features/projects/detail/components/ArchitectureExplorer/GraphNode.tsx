import { ChevronRight } from 'lucide-react';
import { memo, type KeyboardEvent } from 'react';
import { format } from '../../../../../i18n/config';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';
import { NOT_BUILT, type PlacedNode } from '../../lib/architectureGraph';
import { NODE_ICONS, statusTone, useTr } from '../../lib/presentation';
import styles from './ArchitectureExplorer.module.css';

/** Acciones estables (misma referencia en cada render del explorador). */
export interface GraphNodeActions {
  readonly register: (id: string, el: HTMLButtonElement | null) => void;
  readonly toggleSelect: (id: string) => void;
  readonly focus: (id: string) => void;
  readonly keyDown: (event: KeyboardEvent<HTMLButtonElement>, id: string) => void;
  readonly hover: (id: string | null) => void;
  readonly expand: (id: string) => void;
}

interface Props {
  readonly placed: PlacedNode;
  readonly selected: boolean;
  readonly related: boolean;
  readonly dim: boolean;
  readonly current: boolean;
  readonly tabbable: boolean;
  readonly canExpand: boolean;
  readonly actions: GraphNodeActions;
}

/**
 * Nodo del diagrama. Memorizado: al seleccionar o resaltar solo se vuelven a pintar los nodos
 * cuyo estado cambia (con 200 nodos, la selección no recorre todo el árbol de React).
 */
export const GraphNode = memo(function GraphNode({
  placed,
  selected,
  related,
  dim,
  current,
  tabbable,
  canExpand,
  actions,
}: Props) {
  const c = useCaseStudyText();
  const tr = useTr();
  const { node } = placed;
  const Icon = NODE_ICONS[node.nodeType];
  const id = node.id;
  return (
    <div
      className={styles.nodeSlot}
      style={{
        transform: `translate(${String(placed.x)}px, ${String(placed.y)}px)`,
        width: placed.w,
        height: placed.h,
      }}
    >
      <button
        ref={(el) => {
          actions.register(id, el);
        }}
        type="button"
        className={styles.node}
        tabIndex={tabbable ? 0 : -1}
        aria-pressed={selected}
        data-type={node.nodeType}
        data-tone={statusTone(node.implementationStatus)}
        data-related={related || undefined}
        data-dim={dim || undefined}
        data-current={current || undefined}
        onClick={() => {
          actions.toggleSelect(id);
        }}
        onFocus={() => {
          actions.focus(id);
        }}
        onKeyDown={(event) => {
          actions.keyDown(event, id);
        }}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') actions.hover(id);
        }}
        onPointerLeave={() => {
          actions.hover(null);
        }}
      >
        <span className={styles.nodeIcon}>
          <Icon aria-hidden="true" focusable="false" />
        </span>
        <span className={styles.nodeText}>
          {/* Nombre accesible = texto visible + estado («Nombre, Tipo, Estado», 2.5.3). */}
          <span className={styles.nodeName}>{tr(node.name)}</span>
          <span className="visually-hidden">, </span>
          <span className={styles.nodeType}>
            {c.nodeType[node.nodeType]}
            {NOT_BUILT.has(node.implementationStatus) ? (
              ` · ${c.status[node.implementationStatus]}`
            ) : (
              <span className="visually-hidden">, {c.status[node.implementationStatus]}</span>
            )}
          </span>
        </span>
        {placed.hiddenChildren > 0 && (
          <span className={styles.nodeCount} aria-hidden="true">
            +{placed.hiddenChildren}
          </span>
        )}
      </button>
      {canExpand && (
        <button
          type="button"
          className={styles.expand}
          aria-expanded="false"
          aria-label={format(c.expand, { name: tr(node.name) })}
          onClick={() => {
            actions.expand(id);
          }}
        >
          <ChevronRight aria-hidden="true" focusable="false" />
        </button>
      )}
    </div>
  );
});
