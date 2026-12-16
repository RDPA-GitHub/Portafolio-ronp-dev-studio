import { format } from '../../../../../i18n/config';
import type { GraphLayout, PlacedNode } from '../../lib/architectureGraph';
import { useTr } from '../../lib/presentation';
import type { ArchitectureLevel } from '../../types/caseStudy.types';
import { StatusBadge } from '../CaseStudyParts/StatusBadge';
import styles from './ArchitectureExplorer.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/**
 * Versión en texto equivalente del diagrama (§41): los mismos componentes, responsabilidades,
 * tecnologías y relaciones del nivel visible, sin depender del grafo.
 */
export function ArchitectureTextView({
  layout,
  level,
  onSelect,
}: {
  readonly layout: GraphLayout;
  readonly level: ArchitectureLevel;
  readonly onSelect: (id: string) => void;
}) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const names = new Map<string, string>([
    ...layout.nodes.map((n) => [n.node.id, tr(n.node.name)] as const),
    ...layout.groups.map((g) => [g.node.id, tr(g.node.name)] as const),
  ]);

  const item = (n: PlacedNode) => {
    const out = layout.edges.filter((e) => e.sourceId === n.node.id);
    const inc = layout.edges.filter((e) => e.targetId === n.node.id);
    const describe = (
      id: string,
      list: readonly (typeof layout.edges)[number]['edges'][number][],
      aggregated: boolean,
    ) => {
      const first = list[0];
      if (!first) return names.get(id) ?? id;
      const kind = aggregated
        ? format(c.aggregated, { n: list.length })
        : `${c.relationship[first.relationship]}${first.protocol ? ` · ${first.protocol}` : ''}`;
      return `${names.get(id) ?? id} (${kind}${aggregated ? '' : ` · ${c.status[first.implementationStatus]}`})${aggregated ? '' : `: ${tr(first.description)}`}`;
    };
    return (
      <li key={n.node.id} className={styles.textItem}>
        <h4 className={styles.textName}>
          <button
            type="button"
            className={styles.textSelect}
            onClick={() => {
              onSelect(n.node.id);
            }}
          >
            {tr(n.node.name)}
          </button>
        </h4>
        <p className={styles.textMeta}>
          {c.nodeType[n.node.nodeType]} · <StatusBadge status={n.node.implementationStatus} />
        </p>
        <p>{tr(n.node.responsibility)}</p>
        <h5 className={styles.textLabel}>{c.textRelations}</h5>
        {out.length === 0 && inc.length === 0 ? (
          <p className={styles.textMuted}>{c.textNoRelations}</p>
        ) : (
          <ul className={styles.textRelations}>
            {out.map((e) => (
              <li key={`o-${e.id}`}>
                <span aria-hidden="true">→ </span>
                <span className="visually-hidden">{c.outgoing}: </span>
                {describe(e.targetId, e.edges, e.aggregated)}
              </li>
            ))}
            {inc.map((e) => (
              <li key={`i-${e.id}`}>
                <span aria-hidden="true">← </span>
                <span className="visually-hidden">{c.incoming}: </span>
                {describe(e.sourceId, e.edges, e.aggregated)}
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  const loose = layout.nodes.filter((n) => n.groupId === undefined);
  return (
    <div className={styles.textView}>
      <h3 className={styles.textTitle}>
        {format(c.textViewTitle, { level: c.level[level].toLocaleLowerCase() })}
      </h3>
      <ul className={styles.textList}>{loose.map(item)}</ul>
      {layout.groups.map((g) => (
        <section key={g.node.id} className={styles.textGroup} aria-label={tr(g.node.name)}>
          <h4 className={styles.textGroupTitle}>
            {tr(g.node.name)} · {c.nodeType[g.node.nodeType]}
          </h4>
          <ul className={styles.textList}>{layout.nodes.filter((n) => n.groupId === g.node.id).map(item)}</ul>
        </section>
      ))}
    </div>
  );
}
