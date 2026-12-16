import {
  Accessibility,
  Blocks,
  Database,
  FileText,
  FlaskConical,
  Globe,
  LayoutDashboard,
  LayoutGrid,
  Mail,
  Network,
  Orbit,
  Palette,
  Rocket,
  Search,
  Server,
  Settings,
  ShieldCheck,
  User,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { SectionContainer } from '../../../../../components/layout/SectionContainer/SectionContainer';
import { format } from '../../../../../i18n/config';
import { ProjectVisual } from '../../../components/ProjectVisual/ProjectVisual';
import type { ProjectView } from '../../../types/project.types';
import { useTr } from '../../lib/presentation';
import type { FeatureCategory, FeatureIcon, ProjectFeature } from '../../types/caseStudy.types';
import { StatusBadge } from '../CaseStudyParts/StatusBadge';
import styles from './FeatureExplorer.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

const ICONS: Record<FeatureIcon, LucideIcon> = {
  layout: LayoutDashboard,
  user: User,
  orbit: Orbit,
  grid: LayoutGrid,
  network: Network,
  languages: Globe,
  palette: Palette,
  accessibility: Accessibility,
  test: FlaskConical,
  workflow: Workflow,
  server: Server,
  shield: ShieldCheck,
  database: Database,
  settings: Settings,
  mail: Mail,
  file: FileText,
  rocket: Rocket,
  blueprint: Blocks,
};

const SEARCH_FROM = 10;

/**
 * Feature Explorer (§12): categorías, búsqueda (si el volumen lo justifica), tarjetas y un panel de
 * detalle con módulo, estado, dependencias navegables, beneficio esperado, evidencia y capturas.
 */
export function FeatureExplorer({
  project,
  categories,
  features,
}: {
  readonly project: ProjectView;
  readonly categories: readonly FeatureCategory[];
  readonly features: readonly ProjectFeature[];
}) {
  const cst = useCaseStudyText();
  const tr = useTr();
  const c = cst;
  const [category, setCategory] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>(features[0]?.id ?? '');
  const detailId = useId();
  const searchId = useId();

  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return features.filter(
      (f) =>
        (category === 'all' || f.categoryId === category) &&
        (q === '' || `${tr(f.name)} ${tr(f.description)} ${f.module}`.toLocaleLowerCase().includes(q)),
    );
  }, [features, category, query, tr]);

  const current = features.find((f) => f.id === selected);
  const media = current ? project.media.filter((m) => current.mediaIds.includes(m.id)) : [];
  const byId = new Map(features.map((f) => [f.id, f]));

  const select = (id: string) => {
    const f = byId.get(id);
    if (!f) return;
    if (category !== 'all' && f.categoryId !== category) setCategory('all');
    setQuery('');
    setSelected(id);
  };

  return (
    <SectionContainer
      id="funcionalidades"
      eyebrow={c.featuresEyebrow}
      title={c.featuresTitle}
      description={c.featuresLead}
    >
      <div className={styles.toolbar}>
        <div className={styles.categories} role="group" aria-label={c.featuresCategories}>
          {[
            { id: 'all', label: c.featuresAll },
            ...categories.map((k) => ({ id: k.id, label: tr(k.name) })),
          ].map((k) => (
            <button
              key={k.id}
              type="button"
              className={styles.chip}
              aria-pressed={category === k.id}
              onClick={() => {
                setCategory(k.id);
              }}
            >
              {k.label}
            </button>
          ))}
        </div>
        {features.length >= SEARCH_FROM && (
          <div className={styles.search}>
            <label htmlFor={searchId} className="visually-hidden">
              {c.featuresSearch}
            </label>
            <Search aria-hidden="true" focusable="false" />
            <input
              id={searchId}
              type="search"
              value={query}
              placeholder={c.featuresSearch}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
            />
          </div>
        )}
      </div>
      <p className={styles.count} aria-live="polite">
        {format(c.featureCount, { n: visible.length })}
      </p>
      <div className={styles.layout}>
        {visible.length === 0 ? (
          <p className={styles.empty}>{c.featuresEmpty}</p>
        ) : (
          <ul className={styles.grid}>
            {visible.map((f) => {
              const Icon = ICONS[f.icon];
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    className={styles.feature}
                    aria-pressed={selected === f.id}
                    aria-controls={detailId}
                    onClick={() => {
                      setSelected(f.id);
                    }}
                  >
                    <Icon aria-hidden="true" focusable="false" className={styles.icon} />
                    <span className={styles.featureName}>{tr(f.name)}</span>
                    <StatusBadge status={f.status} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div id={detailId} className={styles.detail} aria-live="polite">
          {current && (
            <>
              <p className={styles.detailMeta}>
                {tr(categories.find((k) => k.id === current.categoryId)?.name ?? { es: '', en: '' })}
              </p>
              <h3 className={styles.detailTitle}>{tr(current.name)}</h3>
              <StatusBadge status={current.status} />
              <p>{tr(current.description)}</p>
              <dl className={styles.facts}>
                <div>
                  <dt>{c.featureModule}</dt>
                  <dd>
                    <code>{current.module}</code>
                  </dd>
                </div>
                <div>
                  <dt>{c.featureBenefit}</dt>
                  <dd>
                    {tr(current.expectedBenefit)} <span className={styles.note}>({c.expectedNote})</span>
                  </dd>
                </div>
                {current.dependsOn.length > 0 && (
                  <div>
                    <dt>{c.featureDependsOn}</dt>
                    <dd className={styles.deps}>
                      {current.dependsOn.map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={styles.dep}
                          onClick={() => {
                            select(d);
                          }}
                        >
                          {tr(byId.get(d)?.name ?? { es: d, en: d })}
                        </button>
                      ))}
                    </dd>
                  </div>
                )}
                {current.evidence && (
                  <div>
                    <dt>{c.featureEvidence}</dt>
                    <dd>
                      <span className={styles.kind}>{c.evidenceKind[current.evidence.kind]}</span>{' '}
                      {tr(current.evidence.text)}
                    </dd>
                  </div>
                )}
              </dl>
              {media.length > 0 && (
                <div className={styles.media}>
                  <h4 className={styles.mediaTitle}>{c.featureMedia}</h4>
                  <div className={styles.thumbs}>
                    {media.map((m) => (
                      <figure key={m.id}>
                        <ProjectVisual
                          name={project.name}
                          branding={project.branding}
                          media={m}
                          size="card"
                        />
                        <figcaption>{m.caption}</figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </SectionContainer>
  );
}
