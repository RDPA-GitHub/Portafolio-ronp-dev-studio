import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { DNANodeId, ProfessionalDNAConnection, ProfessionalDNANode } from '../../types/about.types';
import { AboutIcon } from '../AboutIcon/AboutIcon';
import styles from './ProfessionalDNA.module.css';

interface Props {
  readonly nodes: readonly ProfessionalDNANode[];
  readonly connections: readonly ProfessionalDNAConnection[];
}

/** Radio del anillo de nodos, en % del diagrama (viewBox 0–100). */
const RADIUS = 38;

const position = (index: number, total: number) => {
  const angle = (index / total) * 2 * Math.PI - Math.PI / 2;
  return { x: 50 + RADIUS * Math.cos(angle), y: 50 + RADIUS * Math.sin(angle) };
};

const relatedTo = (id: DNANodeId, connections: readonly ProfessionalDNAConnection[]) =>
  new Set(connections.flatMap((c) => (c.from === id ? [c.to] : c.to === id ? [c.from] : [])));

/**
 * Professional DNA: disciplinas conectadas alrededor de la identidad RONP. SVG + botones HTML
 * (sin motor gráfico). Seleccionar un nodo resalta sus conexiones y muestra su descripción.
 * Teclado: Tab entre nodos; flechas, Inicio y Fin para recorrerlos. En móvil, cuadrícula.
 * Incluye una versión en texto equivalente. No representa niveles de dominio.
 */
export function ProfessionalDNA({ nodes, connections }: Props) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<DNANodeId | null>(nodes[0]?.id ?? null);
  const buttons = useRef<Map<DNANodeId, HTMLButtonElement>>(new Map());
  const panelId = useId();
  const active = nodes.find((node) => node.id === selected) ?? null;
  const related = selected ? relatedTo(selected, connections) : new Set<DNANodeId>();
  const titleOf = (id: DNANodeId) => nodes.find((node) => node.id === id)?.title ?? id;
  const places = new Map(nodes.map((node, index) => [node.id, position(index, nodes.length)]));

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: nodes.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = nodes[(target + nodes.length) % nodes.length];
    if (!next) return;
    setSelected(next.id);
    buttons.current.get(next.id)?.focus();
  };

  if (nodes.length === 0) return null;

  return (
    <SectionContainer
      id="adn-profesional"
      eyebrow={t.about.dnaEyebrow}
      title={t.about.dnaTitle}
      description={t.about.dnaLead}
      variant="subtle"
      width="wide"
    >
      <div className={styles.layout} data-reveal>
        <div className={styles.diagram}>
          <svg className={styles.lines} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
            <circle className={styles.orbit} cx="50" cy="50" r={RADIUS} />
            {nodes.map((node) => {
              const p = places.get(node.id);
              return p ? (
                <line
                  key={`spoke-${node.id}`}
                  className={styles.spoke}
                  data-active={node.id === selected || undefined}
                  x1="50"
                  y1="50"
                  x2={p.x}
                  y2={p.y}
                />
              ) : null;
            })}
            {connections.map((c) => {
              const a = places.get(c.from);
              const b = places.get(c.to);
              const on = c.from === selected || c.to === selected;
              return a && b ? (
                <line
                  key={`${c.from}-${c.to}`}
                  className={styles.link}
                  data-active={on || undefined}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                />
              ) : null;
            })}
          </svg>
          <div className={styles.center} aria-hidden="true">
            <strong>{t.about.dnaCenter}</strong>
            <span>{t.about.dnaCenterSubtitle}</span>
          </div>
          <div className={styles.nodes} role="group" aria-label={t.about.dnaGroupLabel}>
            {nodes.map((node, index) => {
              const p = places.get(node.id);
              const state = node.id === selected ? 'active' : related.has(node.id) ? 'related' : undefined;
              return (
                <button
                  key={node.id}
                  ref={(element) => {
                    if (element) buttons.current.set(node.id, element);
                    else buttons.current.delete(node.id);
                  }}
                  type="button"
                  className={styles.node}
                  data-state={state}
                  style={p ? { left: `${p.x}%`, top: `${p.y}%` } : undefined}
                  aria-pressed={node.id === selected}
                  aria-controls={panelId}
                  onClick={() => {
                    setSelected(node.id);
                  }}
                  onKeyDown={(event) => {
                    onKeyDown(event, index);
                  }}
                >
                  <AboutIcon id={node.icon} className={styles.nodeIcon} />
                  <span>{node.short}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div id={panelId} className={styles.panel} aria-live="polite">
          {active ? (
            <>
              <span className={styles.panelIcon}>
                <AboutIcon id={active.icon} />
              </span>
              <h3 className={styles.panelTitle}>{active.title}</h3>
              <p className={styles.panelText}>{active.description}</p>
              {related.size > 0 && (
                <>
                  <p className={styles.panelLabel}>{t.about.dnaConnected}</p>
                  <ul className={styles.chips}>
                    {[...related].map((id) => (
                      <li key={id}>{titleOf(id)}</li>
                    ))}
                  </ul>
                </>
              )}
            </>
          ) : (
            <p className={styles.panelText}>{t.about.dnaHint}</p>
          )}
          <p className={styles.hint}>{t.about.dnaHint}</p>
        </div>
      </div>

      <details className={styles.text}>
        <summary>{t.about.dnaTextVersion}</summary>
        <dl>
          {nodes.map((node) => {
            const links = [...relatedTo(node.id, connections)].map(titleOf);
            return (
              <div key={node.id}>
                <dt>{node.title}</dt>
                <dd>
                  {node.description}
                  {links.length > 0 && (
                    <>
                      {' '}
                      {t.about.dnaConnected}: {links.join(', ')}.
                    </>
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      </details>
    </SectionContainer>
  );
}
