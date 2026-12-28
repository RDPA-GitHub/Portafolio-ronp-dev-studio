import { ArrowRight } from 'lucide-react';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../components/ui/Button/Button';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { appPath, USEFUL_APPS } from './data/appsRegistry';
import styles from './AppsPage.module.css';

/** «Aplicaciones útiles»: catálogo de herramientas que funcionan en el navegador. */
export function AppsPage() {
  const { locale, t } = useI18n();
  useDocumentMeta(t.apps.title, t.apps.description);
  return (
    <>
      <title>{t.apps.title}</title>
      <SectionContainer
        titleLevel={1}
        eyebrow={t.apps.eyebrow}
        title={t.apps.heading}
        description={t.apps.lead}
      >
        <ul className={styles.grid} aria-label={t.apps.listLabel}>
          {USEFUL_APPS.map((app) => {
            const texts = t.apps.items[app.id];
            const { Icon } = app;
            const headingId = `app-${app.slug}`;
            return (
              <li key={app.id} className={styles.card}>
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
                  to={localePath(locale, appPath(app))}
                  aria-describedby={headingId}
                  iconEnd={<ArrowRight aria-hidden="true" />}
                >
                  {t.apps.openAction}
                </ButtonLink>
              </li>
            );
          })}
        </ul>
        <p className={styles.more}>{t.apps.more}</p>
      </SectionContainer>
    </>
  );
}
