import { MessageSquareText } from 'lucide-react';
import { useId } from 'react';
import { PageContainer } from '../../../../components/layout/PageContainer/PageContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ContactCTA } from '../../types/home.types';
import styles from './HomeContactCTA.module.css';

/** Cierre de la portada: invita al contacto (ruta de P003; el formulario real es P011). */
export function HomeContactCTA({ content }: { readonly content: ContactCTA }) {
  const { locale, t } = useI18n();
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <PageContainer>
        <div className={styles.panel}>
          <p className={styles.eyebrow}>{t.home.contactEyebrow}</p>
          <h2 id={titleId} className={styles.title}>
            {content.title}
          </h2>
          <p className={styles.text}>{content.text}</p>
          <ButtonLink
            to={localePath(locale, 'contacto')}
            variant="primary"
            size="lg"
            iconStart={<MessageSquareText aria-hidden="true" />}
          >
            {content.action}
          </ButtonLink>
        </div>
      </PageContainer>
    </section>
  );
}
