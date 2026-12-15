import { FolderKanban, MessageSquareText } from 'lucide-react';
import { useId } from 'react';
import { localePath } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { PageContainer } from '../../layout/PageContainer/PageContainer';
import { ButtonLink } from '../../ui/Button/Button';
import styles from './ContactCTA.module.css';

/** Texto de una invitación al contacto. La acción principal lleva siempre a /contacto (P011). */
export interface ContactCTAContent {
  readonly eyebrow: string;
  readonly title: string;
  readonly text: string;
  readonly action: string;
  /** Acción secundaria opcional hacia los proyectos. */
  readonly projectsAction?: string;
}

/** Cierre de página compartido por la portada (P004) y Sobre mí (P005). */
export function ContactCTA({ content }: { readonly content: ContactCTAContent }) {
  const { locale } = useI18n();
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <PageContainer>
        <div className={styles.panel}>
          <p className={styles.eyebrow}>{content.eyebrow}</p>
          <h2 id={titleId} className={styles.title}>
            {content.title}
          </h2>
          <p className={styles.text}>{content.text}</p>
          <div className={styles.actions}>
            <ButtonLink
              to={localePath(locale, 'contacto')}
              variant="primary"
              size="lg"
              iconStart={<MessageSquareText aria-hidden="true" />}
            >
              {content.action}
            </ButtonLink>
            {content.projectsAction ? (
              <ButtonLink
                to={localePath(locale, 'proyectos')}
                variant="secondary"
                size="lg"
                iconStart={<FolderKanban aria-hidden="true" />}
              >
                {content.projectsAction}
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
