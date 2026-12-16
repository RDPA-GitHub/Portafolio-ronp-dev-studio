import { FileClock } from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { ErrorState } from '../../../components/feedback/ErrorState/ErrorState';
import { LoadingState } from '../../../components/feedback/LoadingState/LoadingState';
import { PageContainer } from '../../../components/layout/PageContainer/PageContainer';
import { SectionContainer } from '../../../components/layout/SectionContainer/SectionContainer';
import { useDocumentMeta } from '../../../hooks/useDocumentMeta';
import { format } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { NotFoundPage } from '../../system/NotFoundPage';
import { useProjectCatalog } from '../hooks/useProjectCatalog';
import { brandStyle } from '../lib/branding';
import { projectBySlug } from '../services/projectCatalog';
import type { ProjectCatalog, ProjectView } from '../types/project.types';
import type { TechnologyCatalog } from '../../technology/types/technology.types';
import { CaseStudyTechnologies } from './components/CaseStudyParts/CaseStudyTechnologies';
import { EngineeringChallenges } from './components/CaseStudyParts/EngineeringChallenges';
import { PerformanceOverview } from './components/CaseStudyParts/PerformanceOverview';
import { ProblemSolution } from './components/CaseStudyParts/ProblemSolution';
import { ProjectContactCTA } from './components/CaseStudyParts/ProjectContactCTA';
import { ProjectDemo } from './components/CaseStudyParts/ProjectDemo';
import { ProjectEvidence } from './components/CaseStudyParts/ProjectEvidence';
import { ProjectInterfaceGallery } from './components/CaseStudyParts/ProjectInterfaceGallery';
import { ProjectOverview } from './components/CaseStudyParts/ProjectOverview';
import { ProjectPager } from './components/CaseStudyParts/ProjectPager';
import { ProjectRoadmap } from './components/CaseStudyParts/ProjectRoadmap';
import { SecurityOverview } from './components/CaseStudyParts/SecurityOverview';
import { TechnicalDecisions } from './components/CaseStudyParts/TechnicalDecisions';
import { FeatureExplorer } from './components/FeatureExplorer/FeatureExplorer';
import { ProjectHero } from './components/ProjectHero/ProjectHero';
import {
  ProjectSectionNavigation,
  type SectionAnchor,
} from './components/ProjectSectionNavigation/ProjectSectionNavigation';
import { RelatedProjects } from './components/RelatedProjects/RelatedProjects';
import { CASE_STUDY_LOADERS } from './data/caseStudies';
import { useCaseStudy, type CaseStudyState } from './hooks/useCaseStudy';
import type { CaseStudyProvider } from './services/caseStudyProvider';
import { useTr } from './lib/presentation';
import { adjacentProjects, relatedProjects } from './services/caseStudyContent';
import type { CaseStudySectionId, ProjectCaseStudy } from './types/caseStudy.types';
import styles from './ProjectDetailPage.module.css';
import { useCaseStudyText } from './i18n/useCaseStudyText';

/** El explorador de arquitectura es el componente más pesado: fragmento propio, bajo demanda. */
const loadExplorer = () => import('./components/ArchitectureExplorer/ArchitectureExplorer');
const ArchitectureExplorer = lazy(loadExplorer);

/** Identificador del modelo → ancla pública estable de la página (la URL usa slugs en español). */
const SECTION_ANCHOR: Record<CaseStudySectionId, SectionAnchor> = {
  overview: 'resumen',
  problem: 'problema',
  features: 'funcionalidades',
  architecture: 'arquitectura',
  technologies: 'tecnologias',
  interfaces: 'interfaces',
  decisions: 'decisiones',
  challenges: 'retos',
  security: 'seguridad',
  performance: 'rendimiento',
  roadmap: 'evolucion',
  evidence: 'evidencias',
  demos: 'demos',
  related: 'relacionados',
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const DEFAULT_ORDER: readonly SectionAnchor[] = [
  'resumen',
  'problema',
  'funcionalidades',
  'arquitectura',
  'flujos',
  'tecnologias',
  'interfaces',
  'decisiones',
  'retos',
  'seguridad',
  'rendimiento',
  'evolucion',
  'evidencias',
  'demos',
  'relacionados',
];

/** Contenido sin publicar (o caso de estudio en revisión): la página no se indexa (§36, §44). */
function useNoIndex(active: boolean) {
  useEffect(() => {
    if (!active) return;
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
  }, [active]);
}

/** SOLO DESARROLLO: `?bench=N` sustituye la arquitectura por una sintética de N nodos (§34, §40). */
function useBenchProvider(): CaseStudyProvider | undefined {
  const [provider, setProvider] = useState<CaseStudyProvider>();
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const n = Number(new URLSearchParams(window.location.search).get('bench'));
    if (!Number.isInteger(n) || n < 4 || n > 500) return;
    let active = true;
    void import('./dev/syntheticArchitecture').then((m) => {
      if (active) setProvider(m.syntheticCaseStudyProvider(n));
    });
    return () => {
      active = false;
    };
  }, []);
  return provider;
}

/** Búsqueda de la galería de origen (filtros), si se llegó desde ella; nunca otra cosa. */
function useGallerySearch(): string {
  const { state } = useLocation() as { state: unknown };
  const value = state && typeof state === 'object' && 'gallerySearch' in state ? state.gallerySearch : '';
  return typeof value === 'string' && value.startsWith('?') && value.length < 500 ? value : '';
}

/**
 * /proyectos/:slug — RONP Project Intelligence (P008). Un único motor para todos los proyectos:
 * la página se compone con las secciones que tienen contenido autorizado. Sin caso de estudio,
 * muestra la ficha validada del catálogo como caso «en preparación» (nunca contenido inventado).
 * Un slug inexistente, privado o no publicado es «no encontrado»: esos proyectos ni siquiera
 * existen en el catálogo publicado.
 */
export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const { t } = useI18n();
  const cst = useCaseStudyText();
  const catalog = useProjectCatalog();
  const valid = slug.length <= 80 && SLUG.test(slug);
  const bench = useBenchProvider();
  const study = useCaseStudy(valid ? slug : '', bench);
  const expected = valid && Object.hasOwn(CASE_STUDY_LOADERS, slug);
  // El explorador se pide en paralelo con el contenido del caso (sin cascada de peticiones).
  useEffect(() => {
    if (expected) void loadExplorer();
  }, [expected]);
  if (!valid) return <NotFoundPage />;
  if (catalog.status === 'loading') return <LoadingState label={cst.loading} />;
  if (catalog.status === 'error')
    return (
      <PageContainer>
        <ErrorState
          title={t.projects.errorTitle}
          message={t.projects.errorText}
          onRetry={catalog.retry}
          level={1}
        />
      </PageContainer>
    );
  const project = catalog.status === 'ready' ? projectBySlug(catalog.catalog, slug) : undefined;
  if (catalog.status !== 'ready' || !project) return <NotFoundPage />;
  return (
    <CaseStudyPage
      project={project}
      catalog={catalog.catalog}
      technologies={catalog.technologies}
      study={study}
    />
  );
}

function CaseStudyPage({
  project,
  catalog,
  technologies,
  study: state,
}: {
  readonly project: ProjectView;
  readonly catalog: ProjectCatalog;
  readonly technologies: TechnologyCatalog;
  readonly study: CaseStudyState;
}) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const gallerySearch = useGallerySearch();
  const study: ProjectCaseStudy | null = state.status === 'ready' ? state.study : null;
  const pending = state.status === 'loading' && Object.hasOwn(CASE_STUDY_LOADERS, project.slug);
  const title = format(c.title, { name: project.name });
  useDocumentMeta(title, project.shortDescription);
  useNoIndex(project.verification !== 'verified' || study?.publicationStatus !== 'published');

  const categoryName = (id: string) => catalog.categories.find((k) => k.id === id)?.name ?? id;
  const related = useMemo(() => relatedProjects(catalog, project), [catalog, project]);
  const { previous, next } = adjacentProjects(catalog, project);
  const techName = (id: string) => technologies.technologies.find((x) => x.id === id)?.name;
  const decisionTitle = (id: string) => {
    const d = study?.technicalDecisions.find((x) => x.id === id);
    return d ? `${d.reference ? `${d.reference} · ` : ''}${tr(d.title)}` : undefined;
  };
  const nodes = study?.architectures.flatMap((a) => a.nodes) ?? [];

  const present: Record<SectionAnchor, boolean> = {
    resumen: study !== null,
    problema: study?.problemSolution !== undefined,
    funcionalidades: (study?.features.length ?? 0) > 0,
    arquitectura: (study?.architectures.length ?? 0) > 0,
    flujos: study?.architectures.some((a) => a.flows.length > 0) ?? false,
    tecnologias: project.technologies.length > 0,
    interfaces: project.media.length > 0,
    decisiones: (study?.technicalDecisions.length ?? 0) > 0,
    retos: (study?.engineeringChallenges.length ?? 0) > 0,
    seguridad: (study?.securityControls.length ?? 0) > 0,
    rendimiento: (study?.performanceMetrics.length ?? 0) + (study?.performanceNotes.length ?? 0) > 0,
    evolucion: (study?.milestones.length ?? 0) > 0,
    evidencias: (study?.evidence.length ?? 0) > 0,
    demos: (study?.demos.length ?? 0) > 0,
    relacionados: related.length > 0,
  };
  const custom = (study?.sectionOrder ?? []).map((id) => SECTION_ANCHOR[id]);
  const order = [...custom, ...DEFAULT_ORDER.filter((s) => !custom.includes(s))];
  const sections = order.filter((s) => present[s]);

  const block = (id: SectionAnchor) => {
    switch (id) {
      case 'resumen':
        return study && <ProjectOverview key={id} project={project} overview={study.overview} />;
      case 'problema':
        return study?.problemSolution && <ProblemSolution key={id} model={study.problemSolution} />;
      case 'funcionalidades':
        return (
          study && (
            <FeatureExplorer
              key={id}
              project={project}
              categories={study.featureCategories}
              features={study.features}
            />
          )
        );
      case 'arquitectura':
        return (
          study && (
            <SectionContainer
              key={id}
              id="arquitectura"
              eyebrow={c.archEyebrow}
              title={c.archTitle}
              width="wide"
              variant="subtle"
            >
              <Suspense
                fallback={
                  <div className={styles.explorerFallback}>
                    <LoadingState label={c.loading} />
                  </div>
                }
              >
                <ArchitectureExplorer
                  architectures={study.architectures}
                  technologyName={techName}
                  decisionTitle={decisionTitle}
                />
              </Suspense>
            </SectionContainer>
          )
        );
      case 'tecnologias':
        return <CaseStudyTechnologies key={id} project={project} catalog={catalog} nodes={nodes} />;
      case 'interfaces':
        return <ProjectInterfaceGallery key={id} project={project} />;
      case 'decisiones':
        return study && <TechnicalDecisions key={id} decisions={study.technicalDecisions} />;
      case 'retos':
        return study && <EngineeringChallenges key={id} challenges={study.engineeringChallenges} />;
      case 'seguridad':
        return study && <SecurityOverview key={id} controls={study.securityControls} />;
      case 'rendimiento':
        return (
          study && (
            <PerformanceOverview key={id} metrics={study.performanceMetrics} notes={study.performanceNotes} />
          )
        );
      case 'evolucion':
        return study && <ProjectRoadmap key={id} milestones={study.milestones} />;
      case 'evidencias':
        return study && <ProjectEvidence key={id} items={study.evidence} />;
      case 'demos':
        return study && <ProjectDemo key={id} demos={study.demos} />;
      case 'relacionados':
        return <RelatedProjects key={id} items={related} categoryName={categoryName} />;
      case 'flujos':
        return null; // dentro del explorador de arquitectura
    }
  };

  return (
    <article
      className={styles.page}
      style={brandStyle(project.branding)}
      data-case-study={study ? 'available' : 'partial'}
    >
      <title>{title}</title>
      <ProjectHero
        project={project}
        categories={project.categoryIds.map(categoryName).join(' · ')}
        gallerySearch={gallerySearch}
        hasCaseStudy={study !== null}
        anchors={{
          // Mientras carga un caso que existe, sus accesos ya se muestran: la cabecera no se reordena.
          architecture: present.arquitectura || pending,
          interfaces: present.interfaces,
          features: present.funcionalidades || pending,
        }}
      />
      <ProjectSectionNavigation sections={sections} />
      {state.status === 'loading' && <LoadingState label={c.loading} />}
      {state.status === 'error' && (
        <PageContainer>
          <ErrorState title={c.errorTitle} message={c.errorText} onRetry={state.retry} level={2} />
        </PageContainer>
      )}
      {state.status === 'none' && (
        <PageContainer>
          <div className={styles.notice} role="note">
            <FileClock aria-hidden="true" focusable="false" />
            <div>
              <h2 className={styles.noticeTitle}>{c.partialTitle}</h2>
              <p className={styles.noticeText}>{c.partialText}</p>
            </div>
          </div>
        </PageContainer>
      )}
      {sections.map(block)}
      <ProjectPager previous={previous} next={next} />
      <ProjectContactCTA slug={project.slug} />
    </article>
  );
}
