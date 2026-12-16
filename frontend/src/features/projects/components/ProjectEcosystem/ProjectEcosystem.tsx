import { ArrowUpRight, Eye, Info } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { format, localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { DEFAULT_PER_ROW, layoutEcosystem, PROJECT_ROW } from '../../lib/ecosystem';
import type { ProjectCatalog } from '../../types/project.types';
import { ProjectStatus } from '../ProjectStatus/ProjectStatus';
import { brandStyle } from '../../lib/branding';
import styles from './ProjectEcosystem.module.css';

interface Props {
  /** Catálogo YA filtrado por la búsqueda y los filtros de la galería. */
  readonly catalog: ProjectCatalog;
  readonly categoryName: (id: string) => string;
  readonly onPreview: (slug: string, opener: HTMLElement) => void;
}

type Selection = { readonly kind: 'project' | 'technology'; readonly id: string } | null;

const COMPACT = '(max-width: 639px)';

function useCompact(): boolean {
  const [compact, setCompact] = useState(
    () => typeof window.matchMedia === 'function' && window.matchMedia(COMPACT).matches,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(COMPACT);
    const update = () => {
      setCompact(query.matches);
    };
    query.addEventListener('change', update);
    return () => {
      query.removeEventListener('change', update);
    };
  }, []);
  return compact;
}

/** Ancho mínimo por etiqueta de tecnología (px): define cuántas caben por fila sin montarse. */
const TECH_SLOT = 190;

/** Tecnologías por fila según el ancho real del escenario (se recalcula al cambiar de tamaño). */
function usePerRow(active: boolean) {
  const stage = useRef<HTMLDivElement>(null);
  const [perRow, setPerRow] = useState(DEFAULT_PER_ROW);
  useEffect(() => {
    const el = stage.current;
    if (!el || typeof ResizeObserver !== 'function') return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      if (width > 0) setPerRow(Math.min(6, Math.max(2, Math.floor(width / TECH_SLOT))));
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, [active]);
  return { stage, perRow };
}

/**
 * Vista Ecosystem (§20–§21). Hoy no hay relaciones DIRECTAS confirmadas entre los productos (son
 * independientes): en lugar de inventarlas, se muestran agrupados por familia editorial y unidos
 * por las tecnologías que comparten según el catálogo P006. Trazo continuo = el proyecto la tiene
 * implementada; discontinuo = planificada o por confirmar. Nodos seleccionables con teclado;
 * en móvil, una lista equivalente; siempre hay versión en texto.
 */
export default function ProjectEcosystem({ catalog, categoryName, onPreview }: Props) {
  const { locale, t } = useI18n();
  const compact = useCompact();
  const { stage, perRow } = usePerRow(!compact);
  const layout = useMemo(() => layoutEcosystem(catalog, perRow), [catalog, perRow]);
  const [selection, setSelection] = useState<Selection>(null);
  const [hover, setHover] = useState<Selection>(null);
  const focus = hover ?? selection;

  const projectNames = new Map(catalog.projects.map((p) => [p.id, p.name]));
  const techNodes = new Map(layout.technologies.map((n) => [n.tech.id, n]));
  const projectNodes = new Map(layout.projects.map((n) => [n.project.id, n]));
  const lit = (projectId: string, techId: string) =>
    focus === null ||
    (focus.kind === 'project' && focus.id === projectId) ||
    (focus.kind === 'technology' && focus.id === techId);
  const projectLit = (id: string) =>
    focus === null ||
    (focus.kind === 'project' && focus.id === id) ||
    (focus.kind === 'technology' && layout.edges.some((e) => e.techId === focus.id && e.projectId === id));
  const techLit = (id: string) =>
    focus === null ||
    (focus.kind === 'technology' && focus.id === id) ||
    (focus.kind === 'project' && layout.edges.some((e) => e.projectId === focus.id && e.techId === id));

  const select = (next: NonNullable<Selection>) => {
    setSelection((s) => (s?.kind === next.kind && s.id === next.id ? null : next));
  };

  const selectedProject =
    selection?.kind === 'project' ? catalog.projects.find((p) => p.id === selection.id) : undefined;
  const selectedTech =
    selection?.kind === 'technology' ? layout.shared.find((x) => x.id === selection.id) : undefined;

  /** Con quién comparte tecnologías un proyecto, y cuáles. */
  const partners = (id: string) => {
    const map = new Map<string, string[]>();
    for (const tech of layout.shared) {
      if (!tech.projects.some((p) => p.id === id)) continue;
      for (const other of tech.projects)
        if (other.id !== id) map.set(other.id, [...(map.get(other.id) ?? []), tech.name]);
    }
    return [...map.entries()];
  };

  const families = catalog.families.filter((f) => layout.projects.some((p) => p.project.familyId === f.id));

  return (
    <div
      className={styles.ecosystem}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && selection) {
          setSelection(null);
          e.stopPropagation();
        }
      }}
    >
      <p className={styles.notice}>
        <Info aria-hidden="true" focusable="false" />
        <span>
          {catalog.relationships.length === 0 ? t.projects.ecosystemNoDirect : t.projects.ecosystemDirect}
        </span>
      </p>

      {layout.shared.length === 0 ? (
        <p className={styles.empty} role="status">
          {catalog.projects.length < 2 ? t.projects.ecosystemSingle : t.projects.ecosystemNoShared}
        </p>
      ) : compact ? (
        <ul className={styles.compact}>
          {layout.projects.map(({ project }) => (
            <li key={project.id} className={styles.compactItem} style={brandStyle(project.branding)}>
              <button
                type="button"
                className={styles.compactName}
                aria-haspopup="dialog"
                onClick={(event) => {
                  onPreview(project.slug, event.currentTarget);
                }}
              >
                {project.name}
              </button>
              <ul className={styles.compactPartners}>
                {partners(project.id).map(([other, techs]) => (
                  <li key={other}>
                    {format(t.projects.sharesWith, { name: projectNames.get(other) ?? other })}:{' '}
                    {techs.join(', ')}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.layout}>
          <div
            ref={stage}
            className={styles.stage}
            style={{ '--slots': String(layout.projects.length) } as CSSProperties}
            role="group"
            aria-label={t.projects.ecosystemLabel}
            aria-describedby="ecosistema-ayuda"
          >
            <p id="ecosistema-ayuda" className="visually-hidden">
              {t.projects.ecosystemHelp}
            </p>
            {families.map((f) => {
              const xs = layout.projects.filter((p) => p.project.familyId === f.id).map((p) => p.x);
              const from = Math.min(...xs) - 50 / layout.projects.length + 2;
              const to = Math.max(...xs) + 50 / layout.projects.length - 2;
              return (
                <span
                  key={f.id}
                  className={styles.family}
                  style={{ left: `${String(from)}%`, width: `${String(to - from)}%` }}
                >
                  {f.name}
                </span>
              );
            })}
            <svg
              className={styles.edges}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              {layout.edges.map((e) => {
                const p = projectNodes.get(e.projectId);
                const n = techNodes.get(e.techId);
                if (!p || !n) return null;
                const y1 = PROJECT_ROW + 7;
                const y2 = n.y - 3;
                const mid = (y1 + y2) / 2;
                const d = `M ${String(p.x)} ${String(y1)} C ${String(p.x)} ${String(mid)}, ${String(n.x)} ${String(mid)}, ${String(n.x)} ${String(y2)}`;
                const pulse = focus !== null && lit(e.projectId, e.techId);
                return (
                  <g key={e.id}>
                    <path
                      className={styles.edge}
                      data-confirmed={e.confirmed || undefined}
                      data-lit={focus !== null && lit(e.projectId, e.techId) ? '' : undefined}
                      data-dim={!lit(e.projectId, e.techId) || undefined}
                      style={brandStyle(p.project.branding)}
                      d={d}
                      vectorEffect="non-scaling-stroke"
                    />
                    {/* Pulso de energía que recorre la línea señalada (del proyecto a la tecnología). */}
                    {pulse && (
                      <path
                        className={styles.pulse}
                        style={brandStyle(p.project.branding)}
                        d={d}
                        pathLength={100}
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </g>
                );
              })}
            </svg>
            {layout.projects.map(({ project, x, y }) => (
              <button
                key={project.id}
                type="button"
                className={styles.project}
                style={{ ...brandStyle(project.branding), left: `${String(x)}%`, top: `${String(y)}%` }}
                aria-pressed={selection?.kind === 'project' && selection.id === project.id}
                data-dim={!projectLit(project.id) || undefined}
                onClick={() => {
                  select({ kind: 'project', id: project.id });
                }}
                onPointerEnter={() => {
                  setHover({ kind: 'project', id: project.id });
                }}
                onPointerLeave={() => {
                  setHover(null);
                }}
                onFocus={() => {
                  setHover({ kind: 'project', id: project.id });
                }}
                onBlur={() => {
                  setHover(null);
                }}
              >
                <span className={styles.mark} aria-hidden="true">
                  {project.branding.monogram}
                </span>
                <span className={styles.projectName}>{project.name}</span>
              </button>
            ))}
            {layout.technologies.map(({ tech, x, y }) => (
              <button
                key={tech.id}
                type="button"
                className={styles.tech}
                style={{ left: `${String(x)}%`, top: `${String(y)}%` }}
                data-confirmed={tech.confirmed || undefined}
                aria-pressed={selection?.kind === 'technology' && selection.id === tech.id}
                data-dim={!techLit(tech.id) || undefined}
                onClick={() => {
                  select({ kind: 'technology', id: tech.id });
                }}
                onPointerEnter={() => {
                  setHover({ kind: 'technology', id: tech.id });
                }}
                onPointerLeave={() => {
                  setHover(null);
                }}
                onFocus={() => {
                  setHover({ kind: 'technology', id: tech.id });
                }}
                onBlur={() => {
                  setHover(null);
                }}
              >
                {tech.name}
                <span className="visually-hidden">
                  , {format(t.projects.sharedBy, { n: tech.projects.length })}
                </span>
              </button>
            ))}
          </div>

          <aside className={styles.panel} aria-live="polite">
            {selectedProject ? (
              <div className={styles.detail} style={brandStyle(selectedProject.branding)}>
                <p className={styles.kicker}>{selectedProject.categoryIds.map(categoryName).join(' · ')}</p>
                <h3 className={styles.detailTitle}>{selectedProject.name}</h3>
                <p className={styles.detailText}>{selectedProject.shortDescription}</p>
                <ProjectStatus
                  development={selectedProject.developmentStatus}
                  deployment={selectedProject.deploymentStatus}
                  size="sm"
                />
                <h4 className={styles.detailSub}>{t.projects.ecosystemRelations}</h4>
                <ul className={styles.detailList}>
                  {partners(selectedProject.id).map(([other, techs]) => (
                    <li key={other}>
                      <strong>{projectNames.get(other)}</strong>: {techs.join(', ')}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={styles.action}
                  aria-haspopup="dialog"
                  onClick={(event) => {
                    onPreview(selectedProject.slug, event.currentTarget);
                  }}
                >
                  <Eye aria-hidden="true" focusable="false" />
                  {t.projects.preview}
                </button>
              </div>
            ) : selectedTech ? (
              <div className={styles.detail}>
                <p className={styles.kicker}>{t.projects.sharedTechnology}</p>
                <h3 className={styles.detailTitle}>{selectedTech.name}</h3>
                <ul className={styles.detailList}>
                  {selectedTech.projects.map((p) => (
                    <li key={p.id}>
                      <strong>{projectNames.get(p.id)}</strong>: {t.projects.technologyStatus[p.status]}
                    </li>
                  ))}
                </ul>
                <Link
                  className={styles.action}
                  to={`${localePath(locale, 'skills')}?tecnologia=${encodeURIComponent(selectedTech.id)}#universo`}
                >
                  {t.projects.openInSkills}
                  <ArrowUpRight aria-hidden="true" focusable="false" />
                </Link>
              </div>
            ) : (
              <div className={styles.detail}>
                <h3 className={styles.detailTitle}>{t.projects.ecosystemPanelTitle}</h3>
                <p className={styles.detailText}>{t.projects.ecosystemPanelText}</p>
              </div>
            )}
          </aside>
        </div>
      )}

      {layout.hidden > 0 && !compact && (
        <p className={styles.more}>{format(t.projects.ecosystemMore, { n: layout.hidden })}</p>
      )}

      {layout.shared.length > 0 && (
        <div className={styles.legend} aria-hidden={compact || undefined}>
          <span className={styles.legendItem}>
            <svg viewBox="0 0 32 4" aria-hidden="true" focusable="false">
              <line x1="0" y1="2" x2="32" y2="2" />
            </svg>
            {t.projects.legendConfirmed}
          </span>
          <span className={styles.legendItem} data-dashed="">
            <svg viewBox="0 0 32 4" aria-hidden="true" focusable="false">
              <line x1="0" y1="2" x2="32" y2="2" />
            </svg>
            {t.projects.legendUnconfirmed}
          </span>
        </div>
      )}

      <details className={styles.text}>
        <summary>{t.projects.ecosystemAsText}</summary>
        <div className={styles.textBody}>
          {families.map((f) => (
            <p key={f.id}>
              <strong>{f.name}</strong>: {f.description}
            </p>
          ))}
          <ul>
            {layout.shared.map((tech) => (
              <li key={tech.id}>
                <strong>{tech.name}</strong>:{' '}
                {tech.projects
                  .map((p) => `${projectNames.get(p.id) ?? p.id} (${t.projects.technologyStatus[p.status]})`)
                  .join(', ')}
              </li>
            ))}
          </ul>
        </div>
      </details>
    </div>
  );
}
