import { Filter, LayoutGrid, Orbit, Search, X } from 'lucide-react';
import { lazy, Suspense, useId, useMemo, useState } from 'react';
import { LoadingState } from '../../../../components/feedback/LoadingState/LoadingState';
import { StateMessage } from '../../../../components/feedback/StateMessage/StateMessage';
import segmented from '../../../../components/ui/Segmented/Segmented.module.css';
import { contentPolicy } from '../../../../app/config/contentPolicy';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { KNOWLEDGE_STATUSES } from '../../../technology/data/knowledgeStatuses';
import type { TechnologyCatalog, TechnologyCategoryId } from '../../../technology/types/technology.types';
import type { SkillsExplorer } from '../../hooks/useSkillsExplorer';
import {
  explorerReducer,
  SKILLS_VIEWS,
  type ExplorerAction,
  type Selection,
  type SkillsView,
} from '../../lib/explorerState';
import { activeFacetCount, applyFilter, buildSearchIndex } from '../../lib/filtering';
import { categoryKey, techKey } from '../../lib/graph';
import { ConnectionLegend } from '../ConnectionLegend/ConnectionLegend';
import { RELATION_TYPES } from '../ConnectionLegend/relationStyles';
import { StatusBadge } from '../TechnologyBadge/StatusBadge';
import { TechnologyDetailPanel } from '../TechnologyDetailPanel/TechnologyDetailPanel';
import { TechnologyGrid } from '../TechnologyGrid/TechnologyGrid';
import type { FocusRequest } from '../TechnologyUniverse/TechnologyUniverse';
import styles from './TechnologyExplorer.module.css';

/** El motor del universo se descarga aparte, solo cuando se muestra esa vista (§29). */
const TechnologyUniverse = lazy(() =>
  import('../TechnologyUniverse/TechnologyUniverse').then((m) => ({ default: m.TechnologyUniverse })),
);

const VIEW_ICONS = { universe: Orbit, grid: LayoutGrid } as const;

/** Proyectos con ficha pública (llegan en P007): hasta entonces no se enlaza ninguna. */
const PROJECT_PAGES: ReadonlySet<string> = new Set();

interface Props {
  readonly catalog: TechnologyCatalog;
  readonly explorer: SkillsExplorer;
}

/**
 * Explorador (§17–§19): búsqueda en vivo, filtros combinables, selector de vista, universo o
 * cuadrícula, panel de detalle y leyenda, sobre UN estado compartido (useSkillsExplorer).
 */
export function TechnologyExplorer({ catalog, explorer }: Props) {
  const { t } = useI18n();
  const { state, dispatch, results, selection, expanded } = explorer;
  const searchId = useId();
  const hintId = useId();
  const filtersId = useId();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const index = useMemo(() => buildSearchIndex(catalog), [catalog]);

  const total = catalog.technologies.length;
  const facets = activeFacetCount(state.filter);
  const filtering = facets > 0 || state.filter.query.trim() !== '';

  /** Al buscar o filtrar, se despliegan las especialidades con coincidencias (navegar al resultado). */
  const updateFilter = (action: ExplorerAction) => {
    dispatch(action);
    const next = applyFilter(catalog, explorerReducer(state, action).filter, index);
    const categories = [...new Set(next.flatMap((x) => (x.categoryIds[0] ? [x.categoryIds[0]] : [])))];
    if (next.length > 0 && next.length <= 24) dispatch({ type: 'expand', ids: categories });
  };

  const select = (s: Selection) => {
    dispatch({ type: 'select', selection: s });
    const name =
      s.kind === 'technology'
        ? catalog.technologies.find((x) => x.id === s.id)?.name
        : catalog.categories.find((c) => c.id === s.id)?.name;
    if (name) setAnnouncement(format(t.skills.selectedAnnouncement, { name }));
  };

  const toggleCategory = (id: TechnologyCategoryId) => {
    const category = catalog.categories.find((c) => c.id === id);
    const isOpen = expanded.has(id);
    dispatch({ type: 'toggleExpanded', id });
    if (category)
      setAnnouncement(
        isOpen
          ? format(t.skills.collapsedAnnouncement, { name: category.name })
          : format(t.skills.expandedAnnouncement, {
              name: category.name,
              n: results.filter((x) => x.categoryIds[0] === id).length,
            }),
      );
  };

  const showInUniverse = (s: Selection) => {
    const category =
      s.kind === 'category' ? s.id : catalog.technologies.find((x) => x.id === s.id)?.categoryIds[0];
    if (category) dispatch({ type: 'expand', ids: [category] });
    dispatch({ type: 'select', selection: s });
    dispatch({ type: 'view', view: 'universe' });
    setFocusRequest({ key: s.kind === 'technology' ? techKey(s.id) : categoryKey(s.id), nonce: Date.now() });
  };

  const relationTypes = useMemo(
    () => new Set(catalog.relationships.map((r) => r.type)),
    [catalog.relationships],
  );
  const statuses = KNOWLEDGE_STATUSES.filter((s) =>
    catalog.technologies.some((x) => x.knowledge.includes(s.id)),
  );
  const types = [...new Set(catalog.technologies.map((x) => x.type))];
  const projects = catalog.projects.filter((p) =>
    catalog.technologies.some((x) => x.projects.some((u) => u.projectId === p.id)),
  );

  const chips = [
    ...state.filter.categories.map((v) => ({
      facet: 'categories' as const,
      value: v,
      label: catalog.categories.find((c) => c.id === v)?.short ?? v,
    })),
    ...state.filter.statuses.map((v) => ({
      facet: 'statuses' as const,
      value: v,
      label: t.skills.status[v],
    })),
    ...state.filter.projects.map((v) => ({
      facet: 'projects' as const,
      value: v,
      label: catalog.projects.find((p) => p.id === v)?.name ?? v,
    })),
    ...state.filter.types.map((v) => ({ facet: 'types' as const, value: v, label: t.skills.type[v] })),
    ...state.filter.relationTypes.map((v) => ({
      facet: 'relationTypes' as const,
      value: v,
      label: t.skills.relation[v],
    })),
  ];

  const facet = (
    name: 'categories' | 'statuses' | 'projects' | 'types' | 'relationTypes',
    legend: string,
    options: readonly { value: string; label: string }[],
    selected: readonly string[],
    hint?: string,
  ) => (
    <fieldset className={styles.facet}>
      <legend className={styles.facetLegend}>{legend}</legend>
      {hint && <p className={styles.facetHint}>{hint}</p>}
      <div className={styles.options}>
        {options.map((o) => (
          <label key={o.value} className={styles.option}>
            <input
              type="checkbox"
              checked={selected.includes(o.value)}
              onChange={() => {
                updateFilter({ type: 'toggleFacet', facet: name, value: o.value });
              }}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const countText =
    results.length === 1
      ? format(t.skills.resultCountOne, { total })
      : format(t.skills.resultCount, { n: results.length, total });

  return (
    <div className={styles.explorer}>
      {contentPolicy.includePending && <p className={styles.notice}>{t.skills.pendingNotice}</p>}

      <div className={styles.controls}>
        <div className={styles.search}>
          <label htmlFor={searchId} className="visually-hidden">
            {t.skills.searchLabel}
          </label>
          <Search className={styles.searchIcon} aria-hidden="true" />
          <input
            id={searchId}
            type="search"
            className={styles.searchInput}
            placeholder={t.skills.searchPlaceholder}
            aria-describedby={hintId}
            autoComplete="off"
            spellCheck={false}
            maxLength={80}
            value={state.filter.query}
            onChange={(event) => {
              updateFilter({ type: 'query', query: event.target.value });
            }}
          />
          {state.filter.query && (
            <button
              type="button"
              className={styles.searchClear}
              aria-label={t.skills.searchClear}
              title={t.skills.searchClear}
              onClick={() => {
                updateFilter({ type: 'query', query: '' });
                document.getElementById(searchId)?.focus();
              }}
            >
              <X aria-hidden="true" />
            </button>
          )}
          <p id={hintId} className="visually-hidden">
            {t.skills.searchHint}
          </p>
        </div>
        <button
          type="button"
          className={styles.filtersToggle}
          aria-expanded={filtersOpen}
          aria-controls={filtersId}
          onClick={() => {
            setFiltersOpen((o) => !o);
          }}
        >
          <Filter aria-hidden="true" />
          {t.skills.filtersToggle}
          {facets > 0 && (
            <span className={styles.filtersCount}>{format(t.skills.filtersActive, { n: facets })}</span>
          )}
        </button>
        <div className={segmented.group} role="group" aria-label={t.skills.viewLabel}>
          {SKILLS_VIEWS.map((view: SkillsView) => {
            const Icon = VIEW_ICONS[view];
            return (
              <button
                key={view}
                type="button"
                className={segmented.option}
                aria-pressed={state.view === view}
                onClick={() => {
                  dispatch({ type: 'view', view });
                }}
              >
                <Icon aria-hidden="true" />
                <span>{t.skills.views[view]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div id={filtersId} className={styles.filters} hidden={!filtersOpen}>
        <p className={styles.logic}>{t.skills.filterLogic}</p>
        <div className={styles.facets}>
          {facet(
            'categories',
            t.skills.filterCategory,
            catalog.categories.map((c) => ({ value: c.id, label: c.short })),
            state.filter.categories,
          )}
          {facet(
            'statuses',
            t.skills.filterStatus,
            statuses.map((s) => ({ value: s.id, label: t.skills.status[s.id] })),
            state.filter.statuses,
          )}
          {projects.length > 0 &&
            facet(
              'projects',
              t.skills.filterProject,
              projects.map((p) => ({ value: p.id, label: p.name })),
              state.filter.projects,
            )}
          {facet(
            'types',
            t.skills.filterType,
            types.map((v) => ({ value: v, label: t.skills.type[v] })),
            state.filter.types,
          )}
          {facet(
            'relationTypes',
            t.skills.filterRelation,
            RELATION_TYPES.filter((r) => relationTypes.has(r)).map((r) => ({
              value: r,
              label: t.skills.relation[r],
            })),
            state.filter.relationTypes,
            t.skills.filterRelationHint,
          )}
        </div>
      </div>

      <div className={styles.status}>
        <p className={styles.count} role="status">
          {countText}
        </p>
        {chips.length > 0 && (
          <ul className={styles.chips} aria-label={t.skills.filtersLabel}>
            {chips.map((chip) => (
              <li key={`${chip.facet}:${chip.value}`}>
                <button
                  type="button"
                  className={styles.chip}
                  aria-label={format(t.skills.removeFilter, { name: chip.label })}
                  onClick={() => {
                    updateFilter({ type: 'toggleFacet', facet: chip.facet, value: chip.value });
                  }}
                >
                  {chip.label}
                  <X aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {(chips.length > 0 || filtering) && (
          <button
            type="button"
            className={styles.clear}
            onClick={() => {
              dispatch({ type: 'clearFilters' });
              dispatch({ type: 'query', query: '' });
            }}
          >
            {t.skills.clearFilters}
          </button>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.view}>
          {results.length === 0 ? (
            <StateMessage icon={<Search />} title={t.skills.noResultsTitle} level={2}>
              <p>{t.skills.noResultsText}</p>
            </StateMessage>
          ) : state.view === 'universe' ? (
            <Suspense
              fallback={
                <div className={styles.universeFallback}>
                  <LoadingState label={t.skills.loading} />
                </div>
              }
            >
              <TechnologyUniverse
                catalog={catalog}
                results={results}
                expanded={expanded}
                selection={selection}
                relationTypes={state.filter.relationTypes}
                focusRequest={focusRequest}
                onSelect={select}
                onToggleCategory={toggleCategory}
                onExpandAll={() => {
                  dispatch({ type: 'setExpanded', ids: catalog.categories.map((c) => c.id) });
                }}
                onCollapseAll={() => {
                  dispatch({ type: 'setExpanded', ids: [] });
                }}
              />
            </Suspense>
          ) : (
            <TechnologyGrid
              categories={catalog.categories}
              technologies={results}
              selection={selection}
              query={state.filter.query}
              onSelect={select}
            />
          )}
          {state.view === 'universe' && results.length > 0 && (
            <ConnectionLegend
              types={
                state.filter.relationTypes.length > 0 ? new Set(state.filter.relationTypes) : relationTypes
              }
            />
          )}
        </div>
        <TechnologyDetailPanel
          catalog={catalog}
          selection={selection}
          view={state.view}
          projectPages={PROJECT_PAGES}
          onSelect={select}
          onShowInUniverse={showInUniverse}
          onClose={() => {
            dispatch({ type: 'select', selection: null });
          }}
        />
      </div>

      <details className={styles.textVersion}>
        <summary>{t.skills.textVersion}</summary>
        <div className={styles.textBody}>
          {catalog.categories.map((category) => {
            const items = catalog.technologies.filter((x) => x.categoryIds[0] === category.id);
            return (
              <div key={category.id}>
                <h3>{category.name}</h3>
                <p>{category.description}</p>
                <ul>
                  {items.map((x) => {
                    const linked = catalog.relationships
                      .filter((r) => r.source === x.id || r.target === x.id)
                      .map((r) => {
                        const other = catalog.technologies.find(
                          (o) => o.id === (r.source === x.id ? r.target : r.source),
                        );
                        return other ? `${t.skills.relation[r.type]}: ${other.name}` : null;
                      })
                      .filter(Boolean);
                    return (
                      <li key={x.id}>
                        <strong>{x.name}</strong> — {x.description}{' '}
                        <span className={styles.textBadges}>
                          {x.knowledge.map((k) => (
                            <StatusBadge key={k} status={k} />
                          ))}
                        </span>
                        {linked.length > 0 && <span className={styles.textLinks}>{linked.join(' · ')}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </details>

      <p className="visually-hidden" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
