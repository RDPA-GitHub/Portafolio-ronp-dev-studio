import { FolderSearch } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorState } from '../../components/feedback/ErrorState/ErrorState';
import { LoadingState } from '../../components/feedback/LoadingState/LoadingState';
import { StateMessage } from '../../components/feedback/StateMessage/StateMessage';
import { PageContainer } from '../../components/layout/PageContainer/PageContainer';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ContactCTA } from '../../components/sections/ContactCTA/ContactCTA';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { prefersReducedMotion } from '../../utils/motion';
import type { TechnologyCatalog } from '../technology/types/technology.types';
import { FeaturedShowcase } from './components/FeaturedShowcase/FeaturedShowcase';
import { ProjectFilters } from './components/ProjectFilters/ProjectFilters';
import { ProjectGallery, ProjectGallerySkeleton } from './components/ProjectGallery/ProjectGallery';
import { ProjectPreview } from './components/ProjectPreview/ProjectPreview';
import { ProjectSearch } from './components/ProjectSearch/ProjectSearch';
import { ProjectsHero, type ProjectStats } from './components/ProjectsHero/ProjectsHero';
import { ProjectTechnologyMatrix } from './components/ProjectTechnologyMatrix/ProjectTechnologyMatrix';
import { ProjectViewSwitcher } from './components/ProjectViewSwitcher/ProjectViewSwitcher';
import { useProjectCatalog } from './hooks/useProjectCatalog';
import { useProjectGallery } from './hooks/useProjectGallery';
import { EMPTY_PROJECT_FILTER } from './lib/filtering';
import { featuredProjects } from './services/projectCatalog';
import { localProjectProvider, type ProjectContentProvider } from './services/projectContentProvider';
import type { ProjectCatalog } from './types/project.types';
import styles from './ProjectsPage.module.css';

/** La vista Ecosystem se descarga solo al elegirla (code splitting). */
const ProjectEcosystem = lazy(() => import('./components/ProjectEcosystem/ProjectEcosystem'));

/** SOLO DESARROLLO: `?bench=N` sustituye el catálogo por uno sintético para medir (§34). */
function useBenchProvider(): ProjectContentProvider | null {
  const [provider, setProvider] = useState<ProjectContentProvider | null>(null);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const n = Number(new URLSearchParams(window.location.search).get('bench'));
    if (!Number.isInteger(n) || n < 1 || n > 500) return;
    void import('./dev/syntheticProjects').then(({ syntheticProjects }) => {
      setProvider({ kind: 'local', source: syntheticProjects(n) });
    });
  }, []);
  return provider;
}

/**
 * Proyectos (P007) — RONP Project Showcase: cabecera → destacados → galería (búsqueda, filtros,
 * orden, vista Showcase o Ecosystem) → tecnologías por proyecto → contacto. La vista previa es un
 * diálogo sobre la página; su estado vive en la URL (?proyecto=slug).
 */
export function ProjectsPage({ provider }: { readonly provider?: ProjectContentProvider }) {
  const { t } = useI18n();
  useDocumentMeta(t.projects.title, t.projects.description);
  const bench = useBenchProvider();
  const state = useProjectCatalog(bench ?? provider ?? localProjectProvider);
  const [ecosystemRequest, setEcosystemRequest] = useState(0);

  const stats: ProjectStats | null = useMemo(() => {
    if (state.status !== 'ready') return null;
    const applied = new Set(
      state.catalog.projects.flatMap((p) =>
        p.technologies.filter((x) => x.status === 'implemented').map((x) => x.id),
      ),
    );
    return {
      projects: state.catalog.projects.length,
      categories: state.catalog.categories.length,
      technologies: applied.size,
    };
  }, [state]);

  return (
    <div className={styles.page}>
      <title>{t.projects.title}</title>
      <ProjectsHero
        stats={stats}
        onEcosystem={
          state.status === 'ready'
            ? () => {
                setEcosystemRequest((n) => n + 1);
              }
            : null
        }
      />
      {state.status === 'ready' ? (
        <ProjectsContent
          catalog={state.catalog}
          technologies={state.technologies}
          ecosystemRequest={ecosystemRequest}
        />
      ) : (
        <SectionContainer id="galeria">
          {state.status === 'loading' && (
            <>
              <LoadingState label={t.projects.loading} />
              <ProjectGallerySkeleton />
            </>
          )}
          {state.status === 'error' && (
            <ErrorState title={t.projects.errorTitle} message={t.projects.errorText} onRetry={state.retry} />
          )}
          {state.status === 'empty' && (
            <StateMessage icon={<FolderSearch />} title={t.projects.noProjectsTitle} level={2}>
              <p>{t.projects.noProjectsText}</p>
            </StateMessage>
          )}
        </SectionContainer>
      )}
    </div>
  );
}

function ProjectsContent({
  catalog,
  technologies,
  ecosystemRequest,
}: {
  readonly catalog: ProjectCatalog;
  readonly technologies: TechnologyCatalog;
  readonly ecosystemRequest: number;
}) {
  const { t } = useI18n();
  const { state, update, options, results, categoryName } = useProjectGallery(catalog);
  const opener = useRef<HTMLElement | null>(null);
  const gallery = useRef<HTMLElement>(null);
  const featured = useMemo(() => featuredProjects(catalog), [catalog]);
  const technologyName = useCallback(
    (id: string) => technologies.technologies.find((x) => x.id === id)?.name ?? id,
    [technologies],
  );

  // «Ver ecosistema» desde la cabecera: cambia de vista y lleva a la galería.
  useEffect(() => {
    if (ecosystemRequest === 0) return;
    update((s) => ({ ...s, view: 'ecosystem' }), { sync: false });
    gallery.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, [ecosystemRequest, update]);

  const openPreview = useCallback(
    (slug: string, from: HTMLElement) => {
      opener.current = from;
      update((s) => ({ ...s, preview: slug }));
    },
    [update],
  );
  const closePreview = useCallback(() => {
    update((s) => ({ ...s, preview: null }));
  }, [update]);
  const returnFocus = useCallback(() => opener.current, []);

  const clearAll = useCallback(() => {
    update((s) => ({ ...s, filter: EMPTY_PROJECT_FILTER }));
  }, [update]);

  // Vista previa: proyecto de la URL; anterior/siguiente dentro de los resultados visibles.
  const preview = state.preview ? catalog.projects.find((p) => p.slug === state.preview) : undefined;
  const list = results.some((p) => p.id === preview?.id) ? results : catalog.projects;
  const position = preview ? list.findIndex((p) => p.id === preview.id) : -1;

  const filtered: ProjectCatalog = useMemo(() => {
    const ids = new Set(results.map((p) => p.id));
    return { ...catalog, projects: catalog.projects.filter((p) => ids.has(p.id)) };
  }, [catalog, results]);

  return (
    <>
      {featured.length > 0 && (
        <FeaturedShowcase projects={featured} categoryName={categoryName} onPreview={openPreview} />
      )}

      <section ref={gallery} id="galeria" className={styles.gallery} aria-labelledby="galeria-titulo">
        <PageContainer width="wide">
          <div className={styles.galleryHead}>
            <div>
              <p className={styles.eyebrow}>{t.projects.galleryEyebrow}</p>
              <h2 id="galeria-titulo" className={styles.galleryTitle} tabIndex={-1}>
                {t.projects.galleryTitle}
              </h2>
            </div>
            <ProjectViewSwitcher
              value={state.view}
              onChange={(view) => {
                update((s) => ({ ...s, view }));
              }}
            />
          </div>

          <div className={styles.controls}>
            <ProjectSearch
              value={state.filter.query}
              onChange={(query) => {
                update((s) => ({ ...s, filter: { ...s.filter, query } }));
              }}
            />
            <ProjectFilters
              catalog={catalog}
              options={options}
              filter={state.filter}
              sort={state.sort}
              technologyName={technologyName}
              onFilter={(filter) => {
                update((s) => ({ ...s, filter }));
              }}
              onSort={(sort) => {
                update((s) => ({ ...s, sort }));
              }}
            />
          </div>

          <p className={styles.count} role="status">
            {format(results.length === 1 ? t.projects.resultsOne : t.projects.results, {
              n: results.length,
              total: catalog.projects.length,
            })}
          </p>

          <div className={styles.view} key={state.view}>
            {state.view === 'showcase' ? (
              <ProjectGallery
                projects={results}
                categoryName={categoryName}
                query={state.filter.query}
                onPreview={openPreview}
                onClear={clearAll}
              />
            ) : (
              <Suspense fallback={<LoadingState label={t.projects.loadingEcosystem} />}>
                <ProjectEcosystem catalog={filtered} categoryName={categoryName} onPreview={openPreview} />
              </Suspense>
            )}
          </div>
        </PageContainer>
      </section>

      <ProjectTechnologyMatrix catalog={catalog} />

      <ContactCTA
        content={{
          eyebrow: t.projects.ctaEyebrow,
          title: t.projects.ctaTitle,
          text: t.projects.ctaText,
          action: t.projects.ctaContact,
        }}
      />

      {preview && (
        <ProjectPreview
          project={preview}
          categoryName={categoryName}
          previous={position > 0 ? list[position - 1] : undefined}
          next={position >= 0 && position < list.length - 1 ? list[position + 1] : undefined}
          onNavigate={(slug) => {
            update((s) => ({ ...s, preview: slug }));
          }}
          onClose={closePreview}
          returnFocus={returnFocus}
        />
      )}
    </>
  );
}
