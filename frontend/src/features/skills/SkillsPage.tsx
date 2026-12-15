import { useEffect, useMemo, useState } from 'react';
import { ErrorState } from '../../components/feedback/ErrorState/ErrorState';
import { LoadingState } from '../../components/feedback/LoadingState/LoadingState';
import { StateMessage } from '../../components/feedback/StateMessage/StateMessage';
import { PageContainer } from '../../components/layout/PageContainer/PageContainer';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ContactCTA } from '../../components/sections/ContactCTA/ContactCTA';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useI18n } from '../../i18n/i18n-context';
import { prefersReducedMotion } from '../../utils/motion';
import { useTechnologyCatalog } from '../technology/hooks/useTechnologyCatalog';
import {
  localTechnologyProvider,
  type TechnologyContentProvider,
} from '../technology/services/technologyContentProvider';
import type { TechnologyCatalog } from '../technology/types/technology.types';
import { AIEcosystem } from './components/AIEcosystem/AIEcosystem';
import { FeaturedTechnologies } from './components/FeaturedTechnologies/FeaturedTechnologies';
import { InfrastructureTools } from './components/InfrastructureTools/InfrastructureTools';
import { ProjectApplications } from './components/ProjectApplications/ProjectApplications';
import { SkillsHero } from './components/SkillsHero/SkillsHero';
import { TechnologyExplorer } from './components/TechnologyExplorer/TechnologyExplorer';
import { FEATURED_TECHNOLOGY_IDS } from './data/featuredTechnologies';
import { useSkillsExplorer } from './hooks/useSkillsExplorer';
import { Boxes } from 'lucide-react';
import styles from './SkillsPage.module.css';

/** SOLO DESARROLLO: `?bench=N` sustituye el catálogo por uno sintético para medir (§29). */
function useBenchProvider(): TechnologyContentProvider | null {
  const [provider, setProvider] = useState<TechnologyContentProvider | null>(null);
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const n = Number(new URLSearchParams(window.location.search).get('bench'));
    if (!Number.isInteger(n) || n < 1 || n > 400) return;
    void import('./dev/syntheticCatalog').then(({ syntheticCatalog }) => {
      setProvider({ kind: 'local', source: syntheticCatalog(n) });
    });
  }, []);
  return provider;
}

/**
 * Skills (P006): héroe compacto → explorador (búsqueda, filtros, vista, Technology Universe o
 * cuadrícula, leyenda, detalle) → tecnologías principales → aplicación en proyectos →
 * ecosistema de IA → infraestructura → invitación a los proyectos.
 */
export function SkillsPage() {
  const { t } = useI18n();
  useDocumentMeta(t.skills.title, t.skills.description);
  const bench = useBenchProvider();
  const state = useTechnologyCatalog(bench ?? localTechnologyProvider);
  return (
    <div className={styles.page}>
      <title>{t.skills.title}</title>
      <SkillsHero />
      {state.status === 'ready' ? (
        <SkillsContent catalog={state.catalog} />
      ) : (
        <SectionContainer id="universo">
          {state.status === 'loading' && <LoadingState label={t.skills.loading} />}
          {state.status === 'error' && (
            <ErrorState title={t.skills.errorTitle} message={t.skills.errorText} onRetry={state.retry} />
          )}
          {state.status === 'empty' && (
            <StateMessage icon={<Boxes />} title={t.skills.emptyTitle} level={2}>
              <p>{t.skills.emptyText}</p>
            </StateMessage>
          )}
        </SectionContainer>
      )}
    </div>
  );
}

function SkillsContent({ catalog }: { readonly catalog: TechnologyCatalog }) {
  const { t } = useI18n();
  const explorer = useSkillsExplorer(catalog);
  const { dispatch } = explorer;

  /** Abre el detalle de una tecnología desde las secciones inferiores y lleva al explorador. */
  const open = (id: string) => {
    const category = catalog.technologies.find((x) => x.id === id)?.categoryIds[0];
    if (category) dispatch({ type: 'expand', ids: [category] });
    dispatch({ type: 'select', selection: { kind: 'technology', id } });
    document
      .getElementById('universo')
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  const featured = useMemo(
    () => FEATURED_TECHNOLOGY_IDS.flatMap((id) => catalog.technologies.find((x) => x.id === id) ?? []),
    [catalog],
  );
  const ai = useMemo(() => catalog.technologies.filter((x) => x.categoryIds[0] === 'ai'), [catalog]);

  return (
    <>
      <section id="universo" className={styles.explorer} aria-labelledby="skills-explorer-title">
        <PageContainer width="wide">
          <div className={styles.explorerHead}>
            <h2 id="skills-explorer-title" className={styles.explorerTitle}>
              {t.skills.explorerTitle}
            </h2>
            <p className={styles.explorerLead}>{t.skills.explorerLead}</p>
          </div>
          <TechnologyExplorer catalog={catalog} explorer={explorer} />
        </PageContainer>
      </section>
      <FeaturedTechnologies technologies={featured} onOpen={open} />
      <ProjectApplications catalog={catalog} onOpen={open} />
      <AIEcosystem technologies={ai} onOpen={open} />
      <InfrastructureTools />
      <ContactCTA
        content={{
          eyebrow: t.skills.ctaEyebrow,
          title: t.skills.ctaTitle,
          text: t.skills.ctaText,
          action: t.skills.ctaContact,
          projectsAction: t.skills.ctaProjects,
        }}
      />
    </>
  );
}
