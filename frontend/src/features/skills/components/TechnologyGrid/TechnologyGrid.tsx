import type { CSSProperties } from 'react';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { TechnologyGlyph } from '../../../technology/components/TechnologyGlyph/TechnologyGlyph';
import type { CategoryView, TechnologyView } from '../../../technology/types/technology.types';
import type { Selection } from '../../lib/explorerState';
import { StatusBadge } from '../TechnologyBadge/StatusBadge';
import { Highlight } from './Highlight';
import styles from './TechnologyGrid.module.css';

interface Props {
  readonly categories: readonly CategoryView[];
  readonly technologies: readonly TechnologyView[];
  readonly selection: Selection | null;
  readonly query: string;
  readonly onSelect: (selection: Selection) => void;
}

/**
 * Vista Cuadrícula (§18): equivalente accesible y la vista por defecto en móvil. Mismos datos,
 * filtros y selección que el universo; agrupada por especialidad, cada tarjeta es un botón.
 */
export function TechnologyGrid({ categories, technologies, selection, query, onSelect }: Props) {
  const { t } = useI18n();
  const groups = categories
    .map((category) => ({
      category,
      items: technologies.filter((tech) => tech.categoryIds[0] === category.id),
    }))
    .filter((g) => g.items.length > 0);
  return (
    <div className={styles.grid}>
      {groups.map(({ category, items }) => (
        <section key={category.id} className={styles.group} aria-labelledby={`grid-${category.id}`}>
          <h3
            id={`grid-${category.id}`}
            className={styles.groupTitle}
            style={{ '--node-color': `var(--color-category-${category.id})` } as CSSProperties}
          >
            <span className={styles.groupMark} aria-hidden="true" />
            {category.name}
            <span className={styles.groupCount}>{format(t.skills.gridCount, { n: items.length })}</span>
          </h3>
          <ul className={styles.cards}>
            {items.map((tech) => {
              const selected = selection?.kind === 'technology' && selection.id === tech.id;
              return (
                <li key={tech.id}>
                  <button
                    type="button"
                    className={styles.card}
                    aria-pressed={selected}
                    data-pending={tech.knowledge[0] === 'pendingValidation' || undefined}
                    style={{ '--node-color': `var(--color-category-${category.id})` } as CSSProperties}
                    onClick={() => {
                      onSelect({ kind: 'technology', id: tech.id });
                    }}
                  >
                    <span className={styles.icon} style={{ '--glyph-size': '1.375rem' } as CSSProperties}>
                      <TechnologyGlyph icon={tech.icon} className={styles.svg} />
                    </span>
                    <span className={styles.body}>
                      <span className={styles.name}>
                        <Highlight text={tech.name} query={query} />
                      </span>
                      <span className={styles.description}>{tech.description}</span>
                      <span className={styles.meta}>
                        {tech.knowledge[0] && <StatusBadge status={tech.knowledge[0]} />}
                        <span className={styles.type}>{t.skills.type[tech.type]}</span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
