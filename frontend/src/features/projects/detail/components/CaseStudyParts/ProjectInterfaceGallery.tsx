import { useState } from 'react';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../../i18n/i18n-context';
import { ProjectMediaGallery } from '../../../components/ProjectMediaGallery/ProjectMediaGallery';
import type { ProjectMediaType, ProjectView } from '../../../types/project.types';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/**
 * Galería de interfaces (§22): reutiliza la galería de P007 (miniaturas, ampliación, teclado y
 * gestos). Si conviven tipos de recurso distintos, se puede filtrar por su naturaleza.
 */
export function ProjectInterfaceGallery({ project }: { readonly project: ProjectView }) {
  const { t } = useI18n();
  const cst = useCaseStudyText();
  const c = cst;
  const [type, setType] = useState<ProjectMediaType | 'all'>('all');
  const types = [...new Set(project.media.map((m) => m.mediaType))];
  const media = type === 'all' ? project.media : project.media.filter((m) => m.mediaType === type);
  return (
    <SectionContainer
      id="interfaces"
      eyebrow={c.interfacesEyebrow}
      title={c.interfacesTitle}
      description={c.interfacesLead}
      variant="subtle"
    >
      {types.length > 1 && (
        <div className={styles.segmented} role="group" aria-label={c.interfacesFilter}>
          {(['all', ...types] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => {
                setType(value);
              }}
            >
              {value === 'all' ? c.interfacesAll : t.projects.mediaType[value]}
            </button>
          ))}
        </div>
      )}
      <div className={styles.gallery}>
        <ProjectMediaGallery key={type} name={project.name} branding={project.branding} media={media} />
      </div>
    </SectionContainer>
  );
}
