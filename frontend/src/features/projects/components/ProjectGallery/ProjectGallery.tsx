import { ChevronDown } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { useI18n } from '../../../../i18n/i18n-context';
import { format } from '../../../../i18n/config';
import type { ProjectView } from '../../types/project.types';
import { ProjectCard, ProjectCardSkeleton } from '../ProjectCard/ProjectCard';
import { ProjectEmptyState } from '../ProjectEmptyState/ProjectEmptyState';
import styles from './ProjectGallery.module.css';

interface Props {
  readonly projects: readonly ProjectView[];
  readonly categoryName: (id: string) => string;
  readonly query: string;
  readonly onPreview: (slug: string, opener: HTMLElement) => void;
  readonly onClear: () => void;
}

/**
 * Galería (§13): cuadrícula responsive de 1 a 3 columnas, en el orden elegido (el DOM sigue el
 * orden visual: lectura y tabulación coherentes). Con tres proyectos, columnas iguales mantienen el
 * equilibrio; la presencia de los destacados la da la presentación superior.
 */
/** Tarjetas por tanda: con catálogos grandes no se pinta todo de una vez (§34). */
export const GALLERY_PAGE_SIZE = 24;

export function ProjectGallery({ projects, categoryName, query, onPreview, onClear }: Props) {
  const { t } = useI18n();
  const list = useRef<HTMLUListElement>(null);
  const [limit, setLimit] = useState(GALLERY_PAGE_SIZE);
  // Otros resultados (búsqueda, filtro u orden): vuelve a la primera tanda.
  const [seen, setSeen] = useState(projects);
  if (seen !== projects) {
    setSeen(projects);
    setLimit(GALLERY_PAGE_SIZE);
  }
  if (projects.length === 0) return <ProjectEmptyState onClear={onClear} />;
  const shown = projects.slice(0, limit);
  const rest = projects.length - shown.length;
  const showMore = () => {
    const first = shown.length;
    setLimit((n) => n + GALLERY_PAGE_SIZE);
    // El foco pasa a la primera tarjeta nueva (el botón desaparece o se desplaza).
    requestAnimationFrame(() => {
      list.current?.children[first]?.querySelector<HTMLElement>('h3 button')?.focus();
    });
  };
  return (
    <>
      <ul ref={list} className={styles.grid} aria-label={t.projects.galleryLabel}>
        {shown.map((project, index) => (
          <li
            key={project.id}
            className={styles.item}
            style={{ animationDelay: `${String(Math.min(index % GALLERY_PAGE_SIZE, 8) * 45)}ms` }}
          >
            <ProjectCard project={project} categoryName={categoryName} query={query} onPreview={onPreview} />
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <div className={styles.more}>
          <Button variant="secondary" iconStart={<ChevronDown aria-hidden="true" />} onClick={showMore}>
            {format(t.projects.showMore, { n: Math.min(rest, GALLERY_PAGE_SIZE) })}
          </Button>
        </div>
      )}
    </>
  );
}

export function ProjectGallerySkeleton() {
  return (
    <div className={styles.grid}>
      {[0, 1, 2].map((n) => (
        <ProjectCardSkeleton key={n} />
      ))}
    </div>
  );
}
