import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { PageContainer } from '../../../../../components/layout/PageContainer/PageContainer';
import { localePath } from '../../../../../i18n/config';
import { useI18n } from '../../../../../i18n/i18n-context';
import type { ProjectView } from '../../../types/project.types';
import styles from './parts.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

/** Proyecto anterior y siguiente según el orden de la galería. */
export function ProjectPager({
  previous,
  next,
}: {
  readonly previous: ProjectView | undefined;
  readonly next: ProjectView | undefined;
}) {
  const { locale } = useI18n();
  const cst = useCaseStudyText();
  const c = cst;
  if (!previous || !next) return null;
  return (
    <PageContainer>
      <nav className={styles.pager} aria-label={c.pagerLabel}>
        <Link to={localePath(locale, `proyectos/${previous.slug}`)} rel="prev" className={styles.pagerLink}>
          <ArrowLeft aria-hidden="true" focusable="false" />
          <span>
            <span className={styles.pagerHint}>{c.previous}</span>
            <span className={styles.pagerName}>{previous.name}</span>
          </span>
        </Link>
        <Link
          to={localePath(locale, `proyectos/${next.slug}`)}
          rel="next"
          className={styles.pagerLink}
          data-next=""
        >
          <span>
            <span className={styles.pagerHint}>{c.next}</span>
            <span className={styles.pagerName}>{next.name}</span>
          </span>
          <ArrowRight aria-hidden="true" focusable="false" />
        </Link>
      </nav>
    </PageContainer>
  );
}
