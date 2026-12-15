import { ArrowLeft, Eye, FileClock } from 'lucide-react';
import { useEffect } from 'react';
import { useParams } from 'react-router';
import { ErrorState } from '../../components/feedback/ErrorState/ErrorState';
import { LoadingState } from '../../components/feedback/LoadingState/LoadingState';
import { PageContainer } from '../../components/layout/PageContainer/PageContainer';
import { ButtonLink } from '../../components/ui/Button/Button';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { NotFoundPage } from '../system/NotFoundPage';
import { ProjectStatus } from './components/ProjectStatus/ProjectStatus';
import { ProjectTechnologyStack } from './components/ProjectTechnologyStack/ProjectTechnologyStack';
import { ProjectVisual } from './components/ProjectVisual/ProjectVisual';
import { brandStyle } from './lib/branding';
import { useProjectCatalog } from './hooks/useProjectCatalog';
import { projectBySlug } from './services/projectCatalog';
import type { ProjectView } from './types/project.types';
import styles from './ProjectDetailPage.module.css';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Mientras el caso de estudio no exista, la página no se indexa (contenido temporal, §26 y §35). */
function useNoIndex() {
  useEffect(() => {
    // Una sola etiqueta robots: si el documento ya trae una (p. ej. la vista previa privada),
    // se le asegura «noindex» y se restaura al salir; si no, se crea y se retira.
    const existing = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (existing) {
      const previous = existing.content;
      if (!/\bnoindex\b/.test(previous)) existing.content = previous ? `noindex, ${previous}` : 'noindex';
      return () => {
        existing.content = previous;
      };
    }
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.append(tag);
    return () => {
      tag.remove();
    };
  }, []);
}

/**
 * Ruta /proyectos/:slug preparada para P008. Hoy muestra un estado temporal EXPLÍCITO: resumen
 * real del proyecto, aviso de que el caso de estudio está en preparación y acciones de regreso y
 * vista previa. No simula un caso de estudio. Un slug inexistente o inválido es «no encontrado».
 */
export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { t } = useI18n();
  const state = useProjectCatalog();
  const valid = slug.length <= 80 && SLUG.test(slug);
  if (!valid) return <NotFoundPage />;
  if (state.status === 'loading') return <LoadingState label={t.projects.loading} />;
  if (state.status === 'error')
    return (
      <PageContainer>
        <ErrorState
          title={t.projects.errorTitle}
          message={t.projects.errorText}
          onRetry={state.retry}
          level={1}
        />
      </PageContainer>
    );
  const project = state.status === 'ready' ? projectBySlug(state.catalog, slug) : undefined;
  if (!project) return <NotFoundPage />;
  return (
    <ProjectDetail
      project={project}
      categoryName={(id) =>
        state.status === 'ready' ? (state.catalog.categories.find((c) => c.id === id)?.name ?? id) : id
      }
    />
  );
}

function ProjectDetail({
  project,
  categoryName,
}: {
  readonly project: ProjectView;
  readonly categoryName: (id: string) => string;
}) {
  const { locale, t } = useI18n();
  const title = format(t.projects.detailTitle, { name: project.name });
  useDocumentMeta(title, project.shortDescription);
  useNoIndex();
  return (
    <article className={styles.page} style={brandStyle(project.branding)}>
      <title>{title}</title>
      <PageContainer>
        <ButtonLink
          to={localePath(locale, 'proyectos')}
          variant="ghost"
          iconStart={<ArrowLeft aria-hidden="true" />}
        >
          {t.projects.backToProjects}
        </ButtonLink>
        <div className={styles.layout}>
          <div className={styles.info}>
            <p className={styles.category}>{project.categoryIds.map(categoryName).join(' · ')}</p>
            <h1 className={styles.title}>{project.name}</h1>
            <p className={styles.value}>{project.valueProposition}</p>
            <p className={styles.text}>{project.description}</p>
            <ProjectStatus development={project.developmentStatus} deployment={project.deploymentStatus} />
            <ProjectTechnologyStack technologies={project.technologies} max={8} />
          </div>
          <ProjectVisual
            name={project.name}
            branding={project.branding}
            media={project.media[0]}
            size="stage"
            priority
          />
        </div>
        <div className={styles.notice} role="note">
          <FileClock aria-hidden="true" focusable="false" />
          <div>
            <h2 className={styles.noticeTitle}>{t.projects.detailPendingTitle}</h2>
            <p className={styles.noticeText}>{t.projects.detailPendingText}</p>
            <div className={styles.actions}>
              <ButtonLink
                to={`${localePath(locale, 'proyectos')}?proyecto=${project.slug}`}
                variant="primary"
                iconStart={<Eye aria-hidden="true" />}
              >
                {t.projects.openPreview}
              </ButtonLink>
              <ButtonLink to={localePath(locale, 'proyectos')} variant="secondary">
                {t.projects.backToProjects}
              </ButtonLink>
            </div>
          </div>
        </div>
      </PageContainer>
    </article>
  );
}
