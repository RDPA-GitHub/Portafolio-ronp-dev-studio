import { useI18n } from '../../../../i18n/i18n-context';
import type { TechnologyRelationshipType } from '../../../technology/types/technology.types';
import { RELATION_DASH, RELATION_TYPES } from './relationStyles';
import styles from './ConnectionLegend.module.css';

/** Leyenda de conexiones: muestra solo los tipos presentes en el catálogo publicado. */
export function ConnectionLegend({ types }: { readonly types: ReadonlySet<TechnologyRelationshipType> }) {
  const { t } = useI18n();
  const shown = RELATION_TYPES.filter((type) => types.has(type));
  return (
    <section className={styles.legend} aria-labelledby="skills-legend-title">
      <h3 id="skills-legend-title" className={styles.title}>
        {t.skills.legendTitle}
      </h3>
      <p className={styles.lead}>{t.skills.legendLead}</p>
      <ul className={styles.list}>
        {shown.map((type) => (
          <li key={type} className={styles.item}>
            <svg className={styles.sample} viewBox="0 0 48 12" aria-hidden="true" focusable="false">
              <line
                x1="2"
                y1="6"
                x2={type === 'dependsOn' ? 38 : 46}
                y2="6"
                strokeDasharray={RELATION_DASH[type]}
              />
              {type === 'dependsOn' && <path d="M38 1.5 L46 6 L38 10.5 z" className={styles.head} />}
            </svg>
            <span>{t.skills.relation[type]}</span>
          </li>
        ))}
      </ul>
      <p className={styles.note}>{t.skills.legendDirected}</p>
    </section>
  );
}
