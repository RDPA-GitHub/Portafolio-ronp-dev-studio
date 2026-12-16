import { useNavigate } from 'react-router';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { format, localePath } from '../../../../../i18n/config';
import { useI18n } from '../../../../../i18n/i18n-context';
import { ProjectCard } from '../../../components/ProjectCard/ProjectCard';
import type { RelatedProject } from '../../services/caseStudyContent';
import styles from './RelatedProjects.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/**
 * Proyectos relacionados (§32): reutiliza la tarjeta de la galería. La vista previa abre la
 * galería con ese proyecto (mismo comportamiento que en P007). Las coincidencias se rotulan como
 * tales, nunca como dependencias.
 */
export function RelatedProjects({
  items,
  categoryName,
}: {
  readonly items: readonly RelatedProject[];
  readonly categoryName: (id: string) => string;
}) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const navigate = useNavigate();
  const c = cst;
  return (
    <SectionContainer
      id="relacionados"
      eyebrow={c.relatedEyebrow}
      title={c.relatedTitle}
      description={c.relatedLead}
    >
      <ul className={styles.grid}>
        {items.map((r) => (
          <li key={r.project.id} className={styles.item}>
            <ProjectCard
              project={r.project}
              categoryName={categoryName}
              onPreview={(slug) => {
                void navigate(`${localePath(locale, 'proyectos')}?proyecto=${encodeURIComponent(slug)}`);
              }}
            />
            <p className={styles.reason}>
              {r.sameFamily && <span>{c.relatedFamily}</span>}
              {r.sharedTechnologies.length > 0 && (
                <span>{format(c.relatedShares, { names: r.sharedTechnologies.slice(0, 4).join(', ') })}</span>
              )}
            </p>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
