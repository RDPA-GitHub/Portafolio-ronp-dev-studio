import { ArrowRight, Check, MessageSquare } from 'lucide-react';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../components/ui/Button/Button';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { SERVICE_LEVELS, SERVICES } from './data/servicesCatalog';
import { ProjectJourney } from './journey/ProjectJourney';
import { JOURNEY_TEXTS } from './journey/texts';
import { ClientPortal } from './portal/ClientPortal';
import { PORTAL_TEXTS } from './portal/texts';
import { SERVICES_TEXTS } from './texts';
import styles from './ServicesPage.module.css';

/**
 * Servicios: aplicaciones móviles, sistemas a medida y páginas web, cada uno con tres niveles de
 * alcance. Sin precios publicados: todas las llamadas a la acción llevan a Contacto.
 */
export function ServicesPage() {
  const { locale } = useI18n();
  const t = SERVICES_TEXTS[locale];
  const journey = JOURNEY_TEXTS[locale];
  const portal = PORTAL_TEXTS[locale];
  useDocumentMeta(t.title, t.description);
  const contact = localePath(locale, '/contacto');

  return (
    <>
      <title>{t.title}</title>
      <SectionContainer
        titleLevel={1}
        eyebrow={t.eyebrow}
        title={t.heading}
        description={t.lead}
        actions={
          <>
            <ButtonLink variant="primary" to={contact} iconStart={<MessageSquare aria-hidden="true" />}>
              {t.quote}
            </ButtonLink>
            <ButtonLink to={localePath(locale, '/proyectos')}>{t.seeProjects}</ButtonLink>
          </>
        }
      >
        <ul className={styles.overview} aria-label={t.overviewLabel}>
          {SERVICES.map(({ id, anchor, Icon }) => (
            <li key={id}>
              <a className={styles.overviewCard} href={`#${anchor}`}>
                <span className={styles.icon}>
                  <Icon aria-hidden="true" focusable="false" />
                </span>
                <span className={styles.overviewName}>{t.services[id].name}</span>
                <span className={styles.overviewSummary}>{t.services[id].summary}</span>
                <span className={styles.overviewMore} aria-hidden="true">
                  {t.viewLevels} <ArrowRight />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </SectionContainer>

      <SectionContainer
        id="como-trabajamos"
        variant="subtle"
        divider
        eyebrow={journey.eyebrow}
        title={journey.title}
        description={journey.lead}
      >
        <ProjectJourney />
      </SectionContainer>

      <SectionContainer
        id="seguimiento"
        divider
        eyebrow={portal.eyebrow}
        title={portal.title}
        description={portal.lead}
      >
        <ClientPortal />
      </SectionContainer>

      {SERVICES.map(({ id, anchor, Icon }) => {
        const service = t.services[id];
        return (
          <SectionContainer
            key={id}
            id={anchor}
            divider
            eyebrow={
              <span className={styles.eyebrowIcon}>
                <Icon aria-hidden="true" focusable="false" />
                {t.eyebrow}
              </span>
            }
            title={service.name}
            description={service.summary}
          >
            <p className={styles.ideal}>
              <strong>{t.idealForLabel}:</strong> {service.idealFor}
            </p>
            <ol className={styles.levels} aria-label={format(t.levelsLabel, { service: service.name })}>
              {SERVICE_LEVELS.map((level, index) => {
                const texts = service.levels[level];
                const rank = index + 1;
                return (
                  <li key={level} className={styles.level} data-level={level}>
                    <span
                      className={styles.meter}
                      role="img"
                      aria-label={format(t.levelOf, { n: String(rank) })}
                    >
                      {SERVICE_LEVELS.map((other, i) => (
                        <span key={other} data-on={i < rank || undefined} />
                      ))}
                    </span>
                    <h3 className={styles.levelName}>{texts.name}</h3>
                    <p className={styles.tagline}>{texts.tagline}</p>
                    <ul className={styles.includes} aria-label={t.includesLabel}>
                      {texts.includes.map((item) => (
                        <li key={item}>
                          <Check aria-hidden="true" focusable="false" />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <p className={styles.price}>{t.price}</p>
                    <ButtonLink
                      className={styles.levelAction}
                      variant={rank === SERVICE_LEVELS.length ? 'primary' : 'secondary'}
                      size="sm"
                      to={contact}
                      aria-label={`${t.askQuote}: ${service.name} · ${texts.name}`}
                    >
                      {t.askQuote}
                    </ButtonLink>
                  </li>
                );
              })}
            </ol>
          </SectionContainer>
        );
      })}

      <SectionContainer variant="subtle" divider title={t.allLevelsTitle}>
        <ul className={styles.allLevels}>
          {t.allLevels.map((item) => (
            <li key={item}>
              <Check aria-hidden="true" focusable="false" />
              {item}
            </li>
          ))}
        </ul>
      </SectionContainer>

      <SectionContainer
        variant="elevated"
        title={t.ctaTitle}
        description={t.ctaText}
        actions={
          <ButtonLink variant="primary" to={contact} iconEnd={<ArrowRight aria-hidden="true" />}>
            {t.quote}
          </ButtonLink>
        }
      />
    </>
  );
}
