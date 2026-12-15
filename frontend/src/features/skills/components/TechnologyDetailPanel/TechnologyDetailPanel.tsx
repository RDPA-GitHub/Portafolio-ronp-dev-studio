import { ArrowUpRight, Orbit, X } from 'lucide-react';
import { useEffect, useId, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { IconButton } from '../../../../components/ui/IconButton/IconButton';
import { format, localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import {
  CategoryGlyph,
  TechnologyGlyph,
} from '../../../technology/components/TechnologyGlyph/TechnologyGlyph';
import type { TechnologyCatalog } from '../../../technology/types/technology.types';
import type { Selection, SkillsView } from '../../lib/explorerState';
import { StatusBadge } from '../TechnologyBadge/StatusBadge';
import styles from './TechnologyDetailPanel.module.css';

interface Props {
  readonly catalog: TechnologyCatalog;
  readonly selection: Selection | null;
  readonly view: SkillsView;
  readonly onSelect: (selection: Selection) => void;
  readonly onShowInUniverse: (selection: Selection) => void;
  readonly onClose: () => void;
}

const SHEET = '(max-width: 1023px)';

/**
 * Detalle de la tecnología o especialidad seleccionada (§14). Escritorio: panel lateral fijo junto
 * a la vista. Tablet y móvil: hoja inferior con cierre; al abrirse recibe el foco, Escape la cierra
 * y el foco vuelve a quien la abrió.
 */
export function TechnologyDetailPanel({
  catalog,
  selection,
  view,
  onSelect,
  onShowInUniverse,
  onClose,
}: Props) {
  const { locale, t } = useI18n();
  const titleId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = selection !== null;

  // Hoja inferior: el foco entra al abrir y vuelve al elemento de origen al cerrar.
  useEffect(() => {
    if (!open || typeof window.matchMedia !== 'function' || !window.matchMedia(SHEET).matches) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    heading.current?.focus({ preventScroll: true });
    return () => {
      const target = opener.current;
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
  }, [open]);

  const technology =
    selection?.kind === 'technology' ? catalog.technologies.find((x) => x.id === selection.id) : undefined;
  const category =
    selection?.kind === 'category'
      ? catalog.categories.find((c) => c.id === selection.id)
      : catalog.categories.find((c) => c.id === technology?.categoryIds[0]);
  const names = new Map(catalog.technologies.map((x) => [x.id, x]));

  const related = technology
    ? [
        ...new Map(
          catalog.relationships
            .filter((r) => r.source === technology.id || r.target === technology.id)
            .map((r) => {
              const other = r.source === technology.id ? r.target : r.source;
              return [other, { id: other, type: r.type, outgoing: r.source === technology.id }] as const;
            }),
        ).values(),
      ]
    : [];

  return (
    <aside
      className={styles.panel}
      data-open={open || undefined}
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      {!selection || (!technology && !category) ? (
        <div className={styles.empty}>
          <h3 id={titleId} className={styles.emptyTitle}>
            {t.skills.detailTitle}
          </h3>
          <p>{t.skills.detailEmpty}</p>
        </div>
      ) : (
        <div
          className={styles.content}
          style={{ '--node-color': `var(--color-category-${category?.id ?? 'backend'})` } as CSSProperties}
        >
          <div className={styles.head}>
            <span className={styles.icon} style={{ '--glyph-size': '1.75rem' } as CSSProperties}>
              {technology ? (
                <TechnologyGlyph icon={technology.icon} className={styles.svg} />
              ) : (
                category && <CategoryGlyph id={category.glyph} className={styles.svg} />
              )}
            </span>
            <div className={styles.titles}>
              <p className={styles.kicker}>{technology ? category?.name : t.skills.detailCategory}</p>
              <h3 id={titleId} ref={heading} tabIndex={-1} className={styles.title}>
                {technology?.name ?? category?.name}
              </h3>
            </div>
            <IconButton
              className={styles.close}
              label={t.skills.detailClose}
              icon={<X aria-hidden="true" />}
              size="sm"
              onClick={onClose}
            />
          </div>

          {technology ? (
            <>
              <p className={styles.description}>{technology.description}</p>
              <dl className={styles.facts}>
                <div>
                  <dt>{t.skills.detailStatus}</dt>
                  <dd className={styles.badges}>
                    {technology.knowledge.map((k) => (
                      <StatusBadge key={k} status={k} />
                    ))}
                  </dd>
                </div>
                {technology.applicationContext && (
                  <div>
                    <dt>{t.skills.detailApplication}</dt>
                    <dd>{technology.applicationContext}</dd>
                  </div>
                )}
                {technology.categoryIds.length > 1 && (
                  <div>
                    <dt>{t.skills.detailCategory}</dt>
                    <dd>
                      {technology.categoryIds
                        .map((id) => catalog.categories.find((c) => c.id === id)?.name)
                        .filter(Boolean)
                        .join(' · ')}
                    </dd>
                  </div>
                )}
                <div>
                  <dt>{t.skills.detailProjects}</dt>
                  <dd>
                    {technology.projects.length === 0 ? (
                      t.skills.detailNoProjects
                    ) : (
                      <ul className={styles.projects}>
                        {technology.projects.map((p) => (
                          <li key={p.projectId}>
                            {/* Vista previa del proyecto en la galería (P007). */}
                            <Link to={`${localePath(locale, 'proyectos')}?proyecto=${p.projectSlug}`}>
                              {p.projectName}
                            </Link>
                            <span className={styles.projectStatus} data-status={p.status}>
                              {t.skills.projectStatus[p.status]}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {technology.projects.length > 0 && (
                      <Link
                        className={styles.projectsLink}
                        to={`${localePath(locale, 'proyectos')}?tecnologia=${encodeURIComponent(technology.id)}#galeria`}
                      >
                        {format(t.skills.detailProjectsWith, { name: technology.name })}
                      </Link>
                    )}
                  </dd>
                </div>
              </dl>
              {related.length > 0 && (
                <div className={styles.block}>
                  <h4 className={styles.blockTitle}>{t.skills.detailRelated}</h4>
                  <ul className={styles.chips}>
                    {related.map((r) => {
                      const other = names.get(r.id);
                      if (!other) return null;
                      return (
                        <li key={r.id}>
                          <button
                            type="button"
                            className={styles.chip}
                            onClick={() => {
                              onSelect({ kind: 'technology', id: r.id });
                            }}
                          >
                            <span className={styles.chipName}>{other.name}</span>
                            <span className={styles.chipType}>{t.skills.relation[r.type]}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              <div className={styles.actions}>
                {view !== 'universe' && (
                  <button
                    type="button"
                    className={styles.action}
                    onClick={() => {
                      onShowInUniverse({ kind: 'technology', id: technology.id });
                    }}
                  >
                    <Orbit aria-hidden="true" />
                    {t.skills.detailShowOnMap}
                  </button>
                )}
                {technology.documentationUrl && (
                  <a
                    className={styles.action}
                    href={technology.documentationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t.skills.detailDocs}
                    <ArrowUpRight aria-hidden="true" />
                    <span className="visually-hidden">{t.skills.externalLink}</span>
                  </a>
                )}
              </div>
            </>
          ) : (
            category && (
              <>
                <p className={styles.description}>{category.description}</p>
                <div className={styles.block}>
                  <h4 className={styles.blockTitle}>{t.skills.detailCategoryTechnologies}</h4>
                  <ul className={styles.chips}>
                    {catalog.technologies
                      .filter((x) => x.categoryIds[0] === category.id)
                      .map((x) => (
                        <li key={x.id}>
                          <button
                            type="button"
                            className={styles.chip}
                            onClick={() => {
                              onSelect({ kind: 'technology', id: x.id });
                            }}
                          >
                            <span className={styles.chipName}>{x.name}</span>
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
                {view !== 'universe' && (
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.action}
                      onClick={() => {
                        onShowInUniverse({ kind: 'category', id: category.id });
                      }}
                    >
                      <Orbit aria-hidden="true" />
                      {t.skills.detailShowOnMap}
                    </button>
                  </div>
                )}
              </>
            )
          )}
        </div>
      )}
    </aside>
  );
}
