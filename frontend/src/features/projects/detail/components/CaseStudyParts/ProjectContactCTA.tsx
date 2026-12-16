import { MessageSquare } from 'lucide-react';
import { PageContainer } from '../../../../../components/layout/PageContainer/PageContainer';
import { ButtonLink } from '../../../../../components/ui/Button/Button';
import { localePath } from '../../../../../i18n/config';
import { useI18n } from '../../../../../i18n/i18n-context';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/**
 * Llamado a la acción contextual (§33). Lleva a la ruta de contacto con el proyecto como contexto
 * (solo el slug público); el envío real del formulario corresponde a P011.
 */
export function ProjectContactCTA({ slug }: { readonly slug: string }) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const c = cst;
  return (
    <section className={styles.cta} aria-labelledby="case-study-cta">
      <PageContainer>
        <div className={styles.ctaInner}>
          <p className={styles.eyebrow}>{c.ctaEyebrow}</p>
          <h2 id="case-study-cta" className={styles.ctaTitle}>
            {c.ctaTitle}
          </h2>
          <p className={styles.ctaText}>{c.ctaText}</p>
          <ButtonLink
            to={`${localePath(locale, 'contacto')}?proyecto=${encodeURIComponent(slug)}`}
            variant="primary"
            size="lg"
            iconStart={<MessageSquare aria-hidden="true" />}
          >
            {c.ctaAction}
          </ButtonLink>
        </div>
      </PageContainer>
    </section>
  );
}
