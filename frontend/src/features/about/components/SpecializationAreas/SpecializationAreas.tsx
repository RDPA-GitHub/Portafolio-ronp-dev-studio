import { BadgeCheck, BookOpen, FlaskConical, FolderGit2, Target, type LucideIcon } from 'lucide-react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { AreaNature, SpecializationArea } from '../../types/about.types';
import { AboutIcon } from '../AboutIcon/AboutIcon';
import styles from './SpecializationAreas.module.css';

/** Cada naturaleza tiene ícono y texto propios: no se comunica solo con color. */
const NATURE_ICON: Record<AreaNature, LucideIcon> = {
  verified: BadgeCheck,
  ownProjects: FolderGit2,
  specialization: Target,
  learning: BookOpen,
  research: FlaskConical,
};

/** Seis áreas en bloques equilibrados. Sin niveles, porcentajes ni «experto». */
export function SpecializationAreas({ areas }: { readonly areas: readonly SpecializationArea[] }) {
  const { t } = useI18n();
  if (areas.length === 0) return null;
  return (
    <SectionContainer
      id="especializacion"
      eyebrow={t.about.areasEyebrow}
      title={t.about.areasTitle}
      description={t.about.areasLead}
      width="wide"
    >
      <ul className={styles.grid} data-reveal>
        {areas.map((area) => {
          const Nature = NATURE_ICON[area.nature];
          return (
            <li key={area.id} className={styles.area}>
              <div className={styles.head}>
                <span className={styles.icon}>
                  <AboutIcon id={area.icon} />
                </span>
                <h3 className={styles.title}>{area.title}</h3>
              </div>
              <p className={styles.text}>{area.description}</p>
              <p className={styles.nature} data-nature={area.nature}>
                <Nature aria-hidden="true" />
                <span>
                  <span className="visually-hidden">{t.about.natureLabel}: </span>
                  {t.about.nature[area.nature]}
                </span>
              </p>
              <ul className={styles.items}>
                {area.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </SectionContainer>
  );
}
