import { ArrowRight, Lock, LogIn, Search, X } from 'lucide-react';
import { useId, useMemo, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../components/ui/Button/Button';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { ACCOUNT_PATHS } from '../account/accountPaths';
import { useAuth } from '../account/auth-context';
import { matchesSearch } from './data/appSearch';
import { appPath, USEFUL_APPS } from './data/appsRegistry';
import styles from './AppsPage.module.css';

const MAX_QUERY = 80;

/** «Aplicaciones útiles»: catálogo de herramientas que funcionan en el navegador, con buscador. */
export function AppsPage() {
  const { locale, t } = useI18n();
  useDocumentMeta(t.apps.title, t.apps.description);
  const [params, setParams] = useSearchParams();
  const query = (params.get('q') ?? '').slice(0, MAX_QUERY);
  const ids = { search: useId(), count: useId() };
  const auth = useAuth();
  // Bloqueadas hasta ingresar (mientras se consulta la sesión no se muestra el candado).
  const locked = auth.status === 'anonymous';

  const results = useMemo(
    () =>
      USEFUL_APPS.filter((app) => {
        const texts = t.apps.items[app.id];
        const features = app.features.map((f) => t.apps.features[f]).join(' ');
        return matchesSearch(`${texts.name} ${texts.summary} ${texts.keywords} ${features}`, query);
      }),
    [query, t],
  );

  // La consulta vive en la URL (?q=): se puede compartir y sobrevive a «atrás».
  const setQuery = (value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value.slice(0, MAX_QUERY));
    else next.delete('q');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && query) {
      event.preventDefault();
      setQuery('');
    }
  };

  const count = query.trim()
    ? format(results.length === 1 ? t.apps.search.countOne : t.apps.search.countMany, {
        count: results.length,
        total: USEFUL_APPS.length,
      })
    : format(t.apps.search.countAll, { total: USEFUL_APPS.length });

  return (
    <>
      <title>{t.apps.title}</title>
      <SectionContainer
        titleLevel={1}
        eyebrow={t.apps.eyebrow}
        title={t.apps.heading}
        description={t.apps.lead}
      >
        {locked && (
          <p className={styles.lockedBanner} role="note">
            <Lock aria-hidden="true" />
            {t.apps.locked.banner}
          </p>
        )}
        <div role="search" className={styles.searchBar}>
          <label htmlFor={ids.search} className={styles.searchLabel}>
            {t.apps.search.label}
          </label>
          <div className={styles.searchField}>
            <Search aria-hidden="true" className={styles.searchIcon} />
            <input
              id={ids.search}
              type="search"
              value={query}
              maxLength={MAX_QUERY}
              placeholder={t.apps.search.placeholder}
              autoComplete="off"
              spellCheck={false}
              aria-describedby={ids.count}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
              onKeyDown={onKeyDown}
            />
            {query && (
              <button
                type="button"
                className={styles.clear}
                aria-label={t.apps.search.clear}
                title={t.apps.search.clear}
                onClick={() => {
                  setQuery('');
                  document.getElementById(ids.search)?.focus();
                }}
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
          <p id={ids.count} className={styles.count} role="status">
            {count}
          </p>
        </div>

        {results.length > 0 ? (
          <ul className={styles.grid} aria-label={t.apps.listLabel}>
            {results.map((app) => {
              const texts = t.apps.items[app.id];
              const { Icon } = app;
              const headingId = `app-${app.slug}`;
              return (
                <li key={app.id} className={styles.card} data-locked={locked || undefined}>
                  {locked && (
                    <span className={styles.lockBadge}>
                      <Lock aria-hidden="true" />
                      {t.apps.locked.badge}
                    </span>
                  )}
                  <span className={styles.icon}>
                    <Icon aria-hidden="true" focusable="false" />
                  </span>
                  <h2 id={headingId} className={styles.name}>
                    {texts.name}
                  </h2>
                  <p className={styles.summary}>{texts.summary}</p>
                  <ul className={styles.features} aria-label={t.apps.featuresLabel}>
                    {app.features.map((feature) => (
                      <li key={feature}>{t.apps.features[feature]}</li>
                    ))}
                  </ul>
                  <ButtonLink
                    className={styles.open}
                    variant="primary"
                    size="sm"
                    to={
                      locked
                        ? `${localePath(locale, ACCOUNT_PATHS.login)}?volver=${encodeURIComponent(localePath(locale, appPath(app)))}`
                        : localePath(locale, appPath(app))
                    }
                    aria-describedby={headingId}
                    iconStart={locked ? <LogIn aria-hidden="true" /> : undefined}
                    iconEnd={locked ? undefined : <ArrowRight aria-hidden="true" />}
                  >
                    {locked ? t.apps.locked.openLocked : t.apps.openAction}
                  </ButtonLink>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p>{format(t.apps.search.empty, { query: query.trim() })}</p>
            <button
              type="button"
              className={styles.emptyAction}
              onClick={() => {
                setQuery('');
                document.getElementById(ids.search)?.focus();
              }}
            >
              {t.apps.search.showAll}
            </button>
          </div>
        )}
        <p className={styles.more}>{t.apps.more}</p>
      </SectionContainer>
    </>
  );
}
