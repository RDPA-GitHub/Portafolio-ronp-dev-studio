import { Download, FolderGit2 } from 'lucide-react';
import { useId } from 'react';
import { PROFILE_CV, type ProfileCv } from '../../../../app/config/profile';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { buttonClass } from '../../../../components/ui/Button/buttonClass';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { HeroContent } from '../../types/home.types';
import styles from './ProfessionalActions.module.css';

interface Props {
  readonly content: HeroContent;
  /** CV aprobado; null = aún no disponible (se muestra deshabilitado, nunca un enlace roto). */
  readonly cv?: ProfileCv | null;
}

/** Acciones principales del Hero: explorar proyectos (ruta de P003) y descargar el CV si existe. */
export function ProfessionalActions({ content, cv = PROFILE_CV }: Props) {
  const { locale, t } = useI18n();
  const noteId = useId();
  const { primaryAction, cvAction } = content;
  return (
    <div className={styles.actions} role="group" aria-label={t.home.actionsLabel}>
      <ButtonLink
        to={localePath(locale, 'proyectos')}
        variant="primary"
        size="lg"
        className={styles.cta}
        iconStart={<FolderGit2 aria-hidden="true" />}
      >
        {primaryAction.label}
      </ButtonLink>
      {cv ? (
        <a
          className={buttonClass('outline', 'lg')}
          href={cv.href}
          download={cv.fileName}
          type="application/pdf"
        >
          <Download aria-hidden="true" />
          <span>
            {cvAction.label}
            <span className={styles.format}> · {cv.sizeLabel}</span>
          </span>
        </a>
      ) : (
        <span className={styles.pending}>
          <button type="button" className={buttonClass('outline', 'lg')} disabled aria-describedby={noteId}>
            <Download aria-hidden="true" />
            <span>{cvAction.label}</span>
          </button>
          <span id={noteId} className={styles.note}>
            {cvAction.unavailable}
          </span>
        </span>
      )}
    </div>
  );
}
