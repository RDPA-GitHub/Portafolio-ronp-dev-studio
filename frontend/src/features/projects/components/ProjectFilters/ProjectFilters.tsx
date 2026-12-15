import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectCatalog, ProjectDevelopmentStatus, ProjectProductType } from '../../types/project.types';
import {
  activeFilterCount,
  type FilterOptions,
  type ProjectFilter,
  type ProjectSort,
} from '../../lib/filtering';
import styles from './ProjectFilters.module.css';

interface Props {
  readonly catalog: ProjectCatalog;
  readonly options: FilterOptions;
  readonly filter: ProjectFilter;
  readonly sort: ProjectSort;
  readonly technologyName: (id: string) => string;
  readonly onFilter: (filter: ProjectFilter) => void;
  readonly onSort: (sort: ProjectSort) => void;
}

type ListKey = 'categories' | 'technologies' | 'statuses' | 'types';

const toggle = <T,>(list: readonly T[], value: T) =>
  list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

/**
 * Filtros (§19): categorías siempre a la vista (O entre ellas; «Todos» = sin filtro), y un panel
 * con tecnología, estado, tipo y disponibilidad: plegado por defecto (no desplaza la galería) y
 * abierto si la URL ya trae alguno de esos filtros. Entre
 * grupos, Y. Solo se ofrecen opciones con datos reales: sin demo ni caso de estudio publicados,
 * esos filtros no aparecen; sin fechas verificadas, tampoco el orden por actualización.
 */
export function ProjectFilters({ catalog, options, filter, sort, technologyName, onFilter, onSort }: Props) {
  const { t } = useI18n();
  const panelId = useId();
  const sortId = useId();
  const extra = activeFilterCount(filter) - filter.categories.length;
  const [open, setOpen] = useState(extra > 0);
  const count = (id: string) => catalog.projects.filter((p) => p.categoryIds.includes(id)).length;
  const set = (key: ListKey, value: string) => {
    onFilter({ ...filter, [key]: toggle(filter[key] as readonly string[], value) });
  };

  const chips: { key: string; label: string; remove: () => void }[] = [
    ...filter.technologies.map((id) => ({
      key: `t-${id}`,
      label: technologyName(id),
      remove: () => {
        set('technologies', id);
      },
    })),
    ...filter.statuses.map((id) => ({
      key: `s-${id}`,
      label: t.projects.development[id],
      remove: () => {
        set('statuses', id);
      },
    })),
    ...filter.types.map((id) => ({
      key: `y-${id}`,
      label: t.projects.productType[id],
      remove: () => {
        set('types', id);
      },
    })),
    ...(filter.featured
      ? [
          {
            key: 'f',
            label: t.projects.filterFeatured,
            remove: () => {
              onFilter({ ...filter, featured: false });
            },
          },
        ]
      : []),
    ...(filter.demo
      ? [
          {
            key: 'd',
            label: t.projects.filterDemo,
            remove: () => {
              onFilter({ ...filter, demo: false });
            },
          },
        ]
      : []),
    ...(filter.caseStudy
      ? [
          {
            key: 'c',
            label: t.projects.filterCaseStudy,
            remove: () => {
              onFilter({ ...filter, caseStudy: false });
            },
          },
        ]
      : []),
  ];

  return (
    <div className={styles.filters}>
      <div className={styles.row}>
        <div className={styles.categories} role="group" aria-label={t.projects.filterCategory}>
          <button
            type="button"
            className={styles.pill}
            aria-pressed={filter.categories.length === 0}
            onClick={() => {
              onFilter({ ...filter, categories: [] });
            }}
          >
            {t.projects.allCategories} <span className={styles.count}>{catalog.projects.length}</span>
          </button>
          {catalog.categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={styles.pill}
              aria-pressed={filter.categories.includes(c.id)}
              onClick={() => {
                set('categories', c.id);
              }}
            >
              {c.name} <span className={styles.count}>{count(c.id)}</span>
            </button>
          ))}
        </div>
        <div className={styles.tools}>
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => {
              setOpen((x) => !x);
            }}
          >
            <SlidersHorizontal aria-hidden="true" focusable="false" />
            {t.projects.filtersToggle}
            {extra > 0 && (
              <span className={styles.badge}>
                {format(extra === 1 ? t.projects.filtersActiveOne : t.projects.filtersActive, { n: extra })}
              </span>
            )}
            <ChevronDown className={styles.chevron} aria-hidden="true" focusable="false" />
          </button>
          <div className={styles.sort}>
            <label htmlFor={sortId}>{t.projects.sortLabel}</label>
            <select
              id={sortId}
              value={sort}
              onChange={(event) => {
                onSort(event.target.value as ProjectSort);
              }}
            >
              <option value="relevance">{t.projects.sort.relevance}</option>
              <option value="featured">{t.projects.sort.featured}</option>
              <option value="name">{t.projects.sort.name}</option>
              {options.updated && <option value="updated">{t.projects.sort.updated}</option>}
            </select>
          </div>
        </div>
      </div>

      <div id={panelId} className={styles.panel} hidden={!open}>
        <p className={styles.rule}>{t.projects.filterRule}</p>
        <div className={styles.groups}>
          {options.technologies.length > 0 && (
            <Group legend={t.projects.filterTechnology} wide>
              {options.technologies.map((id) => (
                <Check
                  key={id}
                  label={technologyName(id)}
                  checked={filter.technologies.includes(id)}
                  onChange={() => {
                    set('technologies', id);
                  }}
                />
              ))}
            </Group>
          )}
          <Group legend={t.projects.filterStatus}>
            {options.statuses.map((id: ProjectDevelopmentStatus) => (
              <Check
                key={id}
                label={t.projects.development[id]}
                checked={filter.statuses.includes(id)}
                onChange={() => {
                  set('statuses', id);
                }}
              />
            ))}
          </Group>
          <Group legend={t.projects.filterType}>
            {options.types.map((id: ProjectProductType) => (
              <Check
                key={id}
                label={t.projects.productType[id]}
                checked={filter.types.includes(id)}
                onChange={() => {
                  set('types', id);
                }}
              />
            ))}
          </Group>
          {(options.featured || options.demo || options.caseStudy) && (
            <Group legend={t.projects.filterAvailability}>
              {options.featured && (
                <Check
                  label={t.projects.filterFeatured}
                  checked={filter.featured}
                  onChange={() => {
                    onFilter({ ...filter, featured: !filter.featured });
                  }}
                />
              )}
              {options.demo && (
                <Check
                  label={t.projects.filterDemo}
                  checked={filter.demo}
                  onChange={() => {
                    onFilter({ ...filter, demo: !filter.demo });
                  }}
                />
              )}
              {options.caseStudy && (
                <Check
                  label={t.projects.filterCaseStudy}
                  checked={filter.caseStudy}
                  onChange={() => {
                    onFilter({ ...filter, caseStudy: !filter.caseStudy });
                  }}
                />
              )}
            </Group>
          )}
        </div>
      </div>

      {chips.length > 0 && (
        <ul className={styles.chips} aria-label={t.projects.activeFilters}>
          {chips.map((chip) => (
            <li key={chip.key}>
              <button type="button" className={styles.chip} onClick={chip.remove}>
                {chip.label}
                <X aria-hidden="true" focusable="false" />
                <span className="visually-hidden">{t.projects.removeFilter}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Group({
  legend,
  wide = false,
  children,
}: {
  readonly legend: string;
  readonly wide?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <fieldset className={styles.group} data-wide={wide || undefined}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.options}>{children}</div>
    </fieldset>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: () => void;
}) {
  return (
    <label className={styles.check}>
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );
}
