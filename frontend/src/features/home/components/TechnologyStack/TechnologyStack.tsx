import { ArrowRight } from 'lucide-react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import type { FeaturedTechnology } from '../../types/home.types';
import { TechIcon } from '../TechIcon/TechIcon';
import styles from './TechnologyStack.module.css';

/** Tecnologías principales (6–8): nombre, ícono y uso. Sin niveles ni porcentajes. Completo en P006. */
export function TechnologyStack({
  id,
  items,
}: {
  readonly id: string;
  readonly items: readonly FeaturedTechnology[];
}) {
  const { locale, t } = useI18n();
  return (
    <SectionContainer
      id={id}
      eyebrow={t.home.stackEyebrow}
      title={t.home.stackTitle}
      description={t.home.stackLead}
      actions={
        <ButtonLink
          to={localePath(locale, 'skills')}
          variant="ghost"
          iconEnd={<ArrowRight aria-hidden="true" />}
        >
          {t.home.stackAll}
        </ButtonLink>
      }
    >
      <ul className={styles.grid}>
        {items.map((tech) => (
          <li key={tech.id} className={styles.item} data-tech={tech.id}>
            <span className={styles.icon}>
              <TechIcon id={tech.id} />
            </span>
            <span className={styles.text}>
              <span className={styles.name}>{tech.name}</span>
              <span className={styles.role}>{tech.role}</span>
            </span>
          </li>
        ))}
      </ul>
    </SectionContainer>
  );
}
