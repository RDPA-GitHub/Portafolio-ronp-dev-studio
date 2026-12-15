import { ArrowRight } from 'lucide-react';
import type { CSSProperties } from 'react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import { TechnologyGlyph } from '../../../technology/components/TechnologyGlyph/TechnologyGlyph';
import type { TechnologyView } from '../../../technology/types/technology.types';
import { StatusBadge } from '../TechnologyBadge/StatusBadge';
import styles from '../SkillsSections.module.css';

interface Props {
  readonly technologies: readonly TechnologyView[];
  readonly onOpen: (id: string) => void;
}

/** Tecnologías principales: acceso directo al detalle de cada una en el explorador. */
export function FeaturedTechnologies({ technologies, onOpen }: Props) {
  const { t } = useI18n();
  if (technologies.length === 0) return null;
  return (
    <SectionContainer
      eyebrow={t.skills.featuredEyebrow}
      title={t.skills.featuredTitle}
      description={t.skills.featuredLead}
    >
      <ul className={styles.featured}>
        {technologies.map((tech) => (
          <li key={tech.id} data-reveal="">
            <button
              type="button"
              className={styles.featuredCard}
              style={
                {
                  '--node-color': `var(--color-category-${tech.categoryIds[0] ?? 'backend'})`,
                  '--glyph-size': '1.75rem',
                } as CSSProperties
              }
              onClick={() => {
                onOpen(tech.id);
              }}
            >
              <span className={styles.featuredIcon}>
                <TechnologyGlyph icon={tech.icon} className={styles.featuredSvg} />
              </span>
              <span className={styles.featuredName}>{tech.name}</span>
              <span className={styles.featuredText}>{tech.description}</span>
              {tech.knowledge[0] && <StatusBadge status={tech.knowledge[0]} />}
              <ArrowRight className={styles.featuredArrow} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
