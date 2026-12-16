import { ArrowDownRight, ArrowUpLeft, CornerLeftUp, Layers, X } from 'lucide-react';
import type { MouseEvent } from 'react';
import { Link } from 'react-router';
import { format, localePath } from '../../../../../i18n/config';
import { useI18n } from '../../../../../i18n/i18n-context';
import { scrollToSection } from '../../../../../utils/motion';
import { useTr, decisionAnchor } from '../../lib/presentation';
import type { ArchitectureLevel, ArchitectureModel, ArchitectureNode } from '../../types/caseStudy.types';
import { StatusBadge } from '../CaseStudyParts/StatusBadge';
import styles from './ArchitectureExplorer.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

interface Props {
  readonly model: ArchitectureModel;
  readonly node: ArchitectureNode | undefined;
  readonly level: ArchitectureLevel;
  readonly technologyName: (id: string) => string | undefined;
  readonly decisionTitle: (id: string) => string | undefined;
  readonly onSelect: (id: string) => void;
  readonly onClose: () => void;
  readonly onDrillDown: (id: string) => void;
  readonly onDrillUp: (parentId: string) => void;
  readonly titleId: string;
}

/**
 * Architecture Detail Panel (§17): responsabilidad, tecnología, patrón, conexiones navegables,
 * entradas y salidas, controles públicos, decisiones relacionadas y fuente. Nada operativo
 * (direcciones, puertos, credenciales): el contenido ya se valida al cargarlo.
 */
export function ArchitectureDetailPanel({
  model,
  node,
  level,
  technologyName,
  decisionTitle,
  onSelect,
  onClose,
  onDrillDown,
  onDrillUp,
  titleId,
}: Props) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;

  if (!node)
    return (
      <div className={styles.panelEmpty}>
        <Layers aria-hidden="true" focusable="false" />
        <h3 id={titleId} className={styles.panelTitle}>
          {c.panelEmptyTitle}
        </h3>
        <p>{c.panelEmptyText}</p>
        <p className={styles.panelSummary}>{tr(model.summary)}</p>
      </div>
    );

  const byId = new Map(model.nodes.map((n) => [n.id, n]));
  const children = model.nodes.filter((n) => n.parentId === node.id);
  const parent = node.parentId ? byId.get(node.parentId) : undefined;
  const outgoing = model.edges.filter((e) => e.sourceId === node.id);
  const incoming = model.edges.filter((e) => e.targetId === node.id);
  const technologies = node.technologyIds.flatMap((id) => {
    const name = technologyName(id);
    return name ? [{ id, name }] : [];
  });
  const decisions = (node.decisionIds ?? []).flatMap((id) => {
    const title = decisionTitle(id);
    return title ? [{ id, title }] : [];
  });

  const openDecision = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    event.preventDefault();
    const target = document.getElementById(decisionAnchor(id));
    if (target instanceof HTMLDetailsElement) target.open = true;
    scrollToSection(decisionAnchor(id));
  };

  const connection = (edgeId: string, otherId: string, direction: 'in' | 'out') => {
    const edge = model.edges.find((e) => e.id === edgeId);
    const other = byId.get(otherId);
    if (!edge || !other) return null;
    return (
      <li key={edge.id}>
        <button
          type="button"
          className={styles.panelLink}
          onClick={() => {
            onSelect(other.id);
          }}
        >
          {direction === 'out' ? (
            <ArrowDownRight aria-hidden="true" focusable="false" />
          ) : (
            <ArrowUpLeft aria-hidden="true" focusable="false" />
          )}
          {tr(other.name)}
        </button>
        <span className={styles.panelEdgeMeta}>
          {c.relationship[edge.relationship]}
          {edge.protocol ? ` · ${edge.protocol}` : ''}
          {' · '}
          {c.status[edge.implementationStatus]}
        </span>
        <span className={styles.panelEdgeText}>{tr(edge.description)}</span>
      </li>
    );
  };

  return (
    <div className={styles.panelBody}>
      <div className={styles.panelHead}>
        <p className={styles.panelType}>{c.nodeType[node.nodeType]}</p>
        <button type="button" className={styles.iconButton} onClick={onClose} aria-label={c.panelClose}>
          <X aria-hidden="true" focusable="false" />
        </button>
      </div>
      <h3 id={titleId} className={styles.panelTitle} tabIndex={-1}>
        {tr(node.name)}
      </h3>
      {parent && <p className={styles.panelParent}>{format(c.partOf, { name: tr(parent.name) })}</p>}
      <StatusBadge status={node.implementationStatus} />
      <p className={styles.panelText}>{tr(node.description)}</p>
      <dl className={styles.panelFacts}>
        <div>
          <dt>{c.responsibility}</dt>
          <dd>{tr(node.responsibility)}</dd>
        </div>
        {node.pattern && (
          <div>
            <dt>{c.pattern}</dt>
            <dd>{tr(node.pattern)}</dd>
          </div>
        )}
        {technologies.length > 0 && (
          <div>
            <dt>{c.technologies}</dt>
            <dd className={styles.panelChips}>
              {technologies.map((tech) => (
                <Link
                  key={tech.id}
                  className={styles.panelChip}
                  to={`${localePath(locale, 'skills')}?tecnologia=${encodeURIComponent(tech.id)}`}
                  aria-label={format(c.techOpen, { name: tech.name })}
                >
                  {tech.name}
                </Link>
              ))}
            </dd>
          </div>
        )}
        {node.inputs && node.inputs.length > 0 && (
          <div>
            <dt>{c.inputs}</dt>
            <dd>{node.inputs.map(tr).join(' · ')}</dd>
          </div>
        )}
        {node.outputs && node.outputs.length > 0 && (
          <div>
            <dt>{c.outputs}</dt>
            <dd>{node.outputs.map(tr).join(' · ')}</dd>
          </div>
        )}
      </dl>
      {(outgoing.length > 0 || incoming.length > 0) && (
        <div className={styles.panelSection}>
          <h4 className={styles.panelSubtitle}>{c.connections}</h4>
          {outgoing.length > 0 && (
            <>
              <p className={styles.panelLabel}>{c.outgoing}</p>
              <ul className={styles.panelList}>{outgoing.map((e) => connection(e.id, e.targetId, 'out'))}</ul>
            </>
          )}
          {incoming.length > 0 && (
            <>
              <p className={styles.panelLabel}>{c.incoming}</p>
              <ul className={styles.panelList}>{incoming.map((e) => connection(e.id, e.sourceId, 'in'))}</ul>
            </>
          )}
        </div>
      )}
      {node.securityNotes && node.securityNotes.length > 0 && (
        <div className={styles.panelSection}>
          <h4 className={styles.panelSubtitle}>{c.security}</h4>
          <ul className={styles.panelBullets}>
            {node.securityNotes.map((s) => (
              <li key={s.es}>{tr(s)}</li>
            ))}
          </ul>
        </div>
      )}
      {decisions.length > 0 && (
        <div className={styles.panelSection}>
          <h4 className={styles.panelSubtitle}>{c.decisions}</h4>
          <ul className={styles.panelBullets}>
            {decisions.map((d) => (
              <li key={d.id}>
                <a
                  href={`#${decisionAnchor(d.id)}`}
                  onClick={(event) => {
                    openDecision(event, d.id);
                  }}
                >
                  {d.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className={styles.panelSource}>
        <strong>{c.source}: </strong>
        {c.evidenceKind[node.evidence.kind]} · {tr(node.evidence.text)}
      </p>
      <div className={styles.panelActions}>
        {children.length > 0 && level !== 'components' && (
          <button
            type="button"
            className={styles.panelAction}
            onClick={() => {
              onDrillDown(node.id);
            }}
          >
            <Layers aria-hidden="true" focusable="false" />
            {format(c.drillDown, { n: children.length })}
          </button>
        )}
        {parent && level === 'components' && (
          <button
            type="button"
            className={styles.panelAction}
            onClick={() => {
              onDrillUp(parent.id);
            }}
          >
            <CornerLeftUp aria-hidden="true" focusable="false" />
            {c.drillUp}
          </button>
        )}
      </div>
    </div>
  );
}
