import { useI18n } from '../../../../i18n/i18n-context';
import type { FeaturedTechnology, HeroContent } from '../../types/home.types';
import { ProfessionalActions } from '../ProfessionalActions/ProfessionalActions';
import { TechIcon } from '../TechIcon/TechIcon';
import styles from './HeroIntroduction.module.css';

interface Props {
  readonly content: HeroContent;
  readonly stack: readonly FeaturedTechnology[];
  readonly titleId: string;
}

/**
 * Presentación profesional: saludo + nombre (h1, con «Peña» en el degradado de marca), roles,
 * eslogan, descripción, acciones y stack. El texto está siempre en el DOM: la entrada animada solo
 * desplaza y aclara, nunca retiene el contenido (y desaparece con movimiento reducido).
 */
export function HeroIntroduction({ content, stack, titleId }: Props) {
  const { t } = useI18n();
  const { profile } = content;
  return (
    <div className={styles.intro}>
      <h1 id={titleId} className={styles.title}>
        <span className={styles.greeting}>
          <b aria-hidden="true">&gt;_</b>
          {profile.greeting}
        </span>{' '}
        <span className={styles.name}>
          {profile.givenName}{' '}
          <span className={styles.family} data-text={profile.familyName}>
            {profile.familyName}
          </span>
        </span>
      </h1>
      <p className={styles.roles} data-enter="1">
        {profile.roles.map((role, index) => (
          <span key={role}>
            {index > 0 && <i aria-hidden="true" />}
            {role}
          </span>
        ))}
      </p>
      <p className={styles.slogan} data-enter="2">
        {t.meta.slogan}
      </p>
      <p className={styles.description} data-enter="3">
        {profile.description}
      </p>
      <div data-enter="4">
        <ProfessionalActions content={content} />
      </div>
      <div className={styles.stack} data-enter="5">
        <p className={styles.stackLabel}>{t.home.heroStack}</p>
        <ul>
          {stack.map((tech) => (
            <li key={tech.id} data-tech={tech.id}>
              <TechIcon id={tech.id} />
              {tech.name}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
