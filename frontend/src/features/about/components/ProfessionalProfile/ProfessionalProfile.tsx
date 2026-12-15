import { useId } from 'react';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProfessionalProfile as Profile } from '../../types/about.types';
import styles from './ProfessionalProfile.module.css';

/** Perfil editorial en dos áreas: datos de identidad a la izquierda, relato a la derecha. */
export function ProfessionalProfile({ profile }: { readonly profile: Profile }) {
  const { t } = useI18n();
  const titleId = useId();
  const { identity } = profile;
  return (
    <section className={styles.section} aria-labelledby={titleId} data-reveal>
      <PageContainer>
        <div className={styles.grid}>
          <div className={styles.aside}>
            <p className={styles.eyebrow}>{t.about.profileEyebrow}</p>
            <h2 id={titleId} className={styles.title}>
              {t.about.profileTitle}
            </h2>
            <dl className={styles.facts}>
              <div>
                <dt>{t.about.formationLabel}</dt>
                <dd>{identity.formation}</dd>
              </div>
              <div>
                <dt>{t.about.focusLabel}</dt>
                <dd>{identity.roles.filter((role) => role !== identity.formation).join(' · ')}</dd>
              </div>
            </dl>
          </div>
          <div className={styles.story}>
            {profile.paragraphs.map((paragraph, index) => (
              <p key={paragraph} data-lead={index === 0 || undefined}>
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
