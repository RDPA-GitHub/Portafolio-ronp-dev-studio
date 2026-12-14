import { CheckCircle2, CircleAlert, LoaderCircle, RotateCcw } from 'lucide-react';
import { useCallback, type ReactNode } from 'react';
import { Isotipo } from '../../components/brand/Isotipo';
import { LanguageSelector } from '../../components/ui/LanguageSelector';
import { ThemeSelector } from '../../components/ui/ThemeSelector';
import { useContentSource } from '../../hooks/useContentSource';
import { useResource } from '../../hooks/useResource';
import { useTheme } from '../../hooks/useTheme';
import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import type { Messages } from '../../i18n/locales/es/common';
import { isApiError } from '../../services/api/ApiError';
import styles from './InitPage.module.css';

type Tone = 'ok' | 'loading' | 'error';

function Check({
  label,
  tone,
  value,
  children,
}: {
  label: string;
  tone: Tone;
  value: string;
  children?: ReactNode;
}) {
  const Icon = tone === 'ok' ? CheckCircle2 : tone === 'loading' ? LoaderCircle : CircleAlert;
  return (
    <li className={styles.check} data-tone={tone}>
      <span className={styles.checkLabel}>{label}</span>
      <span className={styles.checkValue}>
        <Icon size={18} aria-hidden="true" className={tone === 'loading' ? styles.spin : undefined} />
        {value}
      </span>
      {children}
    </li>
  );
}

function errorReason(error: unknown, t: Messages): string {
  if (!isApiError(error)) return t.errors.unknown;
  if (error.kind === 'http') return format(t.errors.http, { status: error.status ?? '?' });
  return t.errors[error.kind];
}

/**
 * Pantalla técnica TEMPORAL de P002: verifica de punta a punta frontend → API → configuración.
 * No es la página de inicio definitiva (P003/P004).
 */
export function InitPage() {
  const { t } = useI18n();
  const { resolved } = useTheme();
  const source = useContentSource();
  const loadSettings = useCallback((signal: AbortSignal) => source.getPublicSettings(signal), [source]);
  const { state, retry } = useResource(loadSettings);

  return (
    <div className={styles.page}>
      <title>{t.meta.initTitle}</title>
      <div className={styles.tools}>
        <ThemeSelector />
        <LanguageSelector />
      </div>

      <header className={styles.hero}>
        <Isotipo height={96} title="RONP Dev Studio" className={styles.isotipo} />
        <p className={styles.eyebrow}>{t.init.eyebrow}</p>
        <h1 className={styles.title}>{t.meta.siteName}</h1>
        <p className={styles.slogan} lang="en">
          Engineering ideas. Building solutions.
        </p>
        <p className={styles.lead}>{t.init.lead}</p>
      </header>

      <section className={styles.panel} aria-labelledby="checks-title">
        <h2 id="checks-title" className={styles.panelTitle}>
          {t.init.checksTitle}
        </h2>
        <ul className={styles.checks} aria-live="polite">
          <Check label={t.init.frontend} tone="ok" value={t.init.frontendOk} />
          <Check label={t.init.tokens} tone="ok" value={t.init.tokensOk} />
          <Check label={t.init.theme} tone="ok" value={t.theme[resolved]} />
          <Check
            label={t.init.source}
            tone="ok"
            value={source.kind === 'api' ? t.init.sourceApi : t.init.sourceDemo}
          />
          {state.status === 'loading' && (
            <Check label={t.init.api} tone="loading" value={t.init.apiLoading} />
          )}
          {state.status === 'success' && (
            <Check label={t.init.api} tone="ok" value={t.init.apiOk}>
              <p className={styles.checkDetail}>
                {format(t.init.languages, { list: state.data.supportedLocales.join(' · ').toUpperCase() })}
              </p>
            </Check>
          )}
          {state.status === 'error' && (
            <Check label={t.init.api} tone="error" value={t.init.apiError}>
              <div className={styles.checkDetail} role="alert">
                <p>{format(t.init.apiErrorDetail, { reason: errorReason(state.error, t) })}</p>
                {isApiError(state.error) && state.error.requestId && (
                  <p className={styles.mono}>{format(t.init.requestId, { id: state.error.requestId })}</p>
                )}
                <button type="button" className={styles.retry} onClick={retry}>
                  <RotateCcw size={16} aria-hidden="true" />
                  {t.init.retry}
                </button>
              </div>
            </Check>
          )}
        </ul>
      </section>
    </div>
  );
}
