import { FlaskConical, FolderKanban } from 'lucide-react';
import { useId } from 'react';
import { Isotipo } from '../../../../components/brand/Isotipo';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { format, localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { BrandVision } from '../../types/about.types';
import styles from './RonpVision.module.css';

/**
 * Propósito de la marca como identidad profesional personal: sin empresa, equipo ni clientes
 * declarados, y sin productos o servicios comerciales inventados.
 */
export function RonpVision({ vision, author }: { readonly vision: BrandVision; readonly author: string }) {
  const { locale, t } = useI18n();
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId} data-reveal>
      <PageContainer>
        <div className={styles.panel}>
          <div className={styles.brand}>
            <Isotipo className={styles.isotipo} height="100%" />
            <p className={styles.eyebrow}>{t.about.visionEyebrow}</p>
            <h2 id={titleId} className={styles.name}>
              {t.meta.siteName}
            </h2>
            <p className={styles.signature}>{format(t.about.visionSignature, { name: author })}</p>
          </div>
          <div className={styles.body}>
            <blockquote className={styles.statement}>
              <p>{vision.statement}</p>
            </blockquote>
            <p className={styles.slogan}>{t.meta.slogan}</p>
            <p className={styles.note}>{vision.identityNote}</p>
            <div className={styles.actions}>
              <ButtonLink
                to={localePath(locale, 'proyectos')}
                variant="primary"
                iconStart={<FolderKanban aria-hidden="true" />}
              >
                {t.about.heroProjects}
              </ButtonLink>
              <ButtonLink
                to={localePath(locale, 'tech-lab')}
                variant="secondary"
                iconStart={<FlaskConical aria-hidden="true" />}
              >
                {t.about.visionTechLab}
              </ButtonLink>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
