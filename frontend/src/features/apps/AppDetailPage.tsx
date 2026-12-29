import { ArrowLeft } from 'lucide-react';
import { Suspense } from 'react';
import { useParams } from 'react-router';
import { LoadingState } from '../../components/feedback/LoadingState/LoadingState';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../components/ui/Button/Button';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { RequireAccount } from '../account/RequireAccount';
import { NotFoundPage } from '../system/NotFoundPage';
import { APPS_PATH, findApp, type UsefulApp } from './data/appsRegistry';

/** /aplicaciones/:slug — una aplicación del catálogo; un slug desconocido muestra el 404. */
export function AppDetailPage() {
  const { slug } = useParams();
  const app = findApp(slug);
  return app ? <AppView key={app.id} app={app} /> : <NotFoundPage />;
}

function AppView({ app }: { readonly app: UsefulApp }) {
  const { locale, t } = useI18n();
  const texts = t.apps.items[app.id];
  const title = format(t.apps.pageTitle, { name: texts.name });
  useDocumentMeta(title, texts.summary);
  const { Component } = app;
  return (
    <>
      <title>{title}</title>
      <SectionContainer
        titleLevel={1}
        eyebrow={t.apps.heading}
        title={texts.name}
        description={texts.summary}
        width="wide"
        spacing="compact"
        actions={
          <ButtonLink
            variant="ghost"
            size="sm"
            to={localePath(locale, APPS_PATH)}
            iconStart={<ArrowLeft aria-hidden="true" />}
          >
            {t.apps.back}
          </ButtonLink>
        }
      >
        <RequireAccount appName={texts.name}>
          <Suspense fallback={<LoadingState label={t.apps.loading} />}>
            <Component />
          </Suspense>
        </RequireAccount>
      </SectionContainer>
    </>
  );
}
