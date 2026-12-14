import { ArrowLeft, Construction } from 'lucide-react';
import type { SectionId } from '../../app/navigation';
import { SectionContainer } from '../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../components/ui/Button/Button';
import { format, localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import type { Messages } from '../../i18n/locales/es/common';
import styles from './SectionPlaceholderPage.module.css';

interface Props {
  readonly section: SectionId | 'projectDetail';
  /** Valores para el resumen (por ejemplo, el slug del proyecto). */
  readonly values?: Record<string, string>;
}

type SectionTexts = Messages['sections'][SectionId | 'projectDetail'];

/**
 * Página TEMPORAL de una sección: usa el layout real y ambos temas, declara su estado de
 * desarrollo y lista su alcance previsto. No muestra datos profesionales ni simula funciones.
 */
export function SectionPlaceholderPage({ section, values = {} }: Props) {
  const { locale, t } = useI18n();
  const texts: SectionTexts = t.sections[section];
  return (
    <>
      <title>{format(t.meta.sectionTitle, { section: texts.title })}</title>
      <meta name="robots" content="noindex" />
      <SectionContainer
        titleLevel={1}
        eyebrow={t.states.underConstruction}
        title={texts.title}
        description={format(texts.summary, values)}
      >
        <div className={styles.layout}>
          <section className={styles.status} aria-labelledby={`${section}-status`}>
            <Construction className={styles.statusIcon} aria-hidden="true" />
            <div>
              <h2 id={`${section}-status`} className={styles.statusTitle}>
                {t.sections.statusTitle}
              </h2>
              <p className={styles.statusText}>{t.sections.statusText}</p>
            </div>
          </section>
          <section className={styles.planned} aria-labelledby={`${section}-planned`}>
            <h2 id={`${section}-planned`} className={styles.plannedTitle}>
              {t.sections.plannedTitle}
            </h2>
            <ul className={styles.plannedList}>
              {texts.planned.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        </div>
        <ButtonLink
          className={styles.back}
          variant="ghost"
          to={localePath(locale, '')}
          iconStart={<ArrowLeft aria-hidden="true" />}
        >
          {t.sections.backHome}
        </ButtonLink>
      </SectionContainer>
    </>
  );
}
