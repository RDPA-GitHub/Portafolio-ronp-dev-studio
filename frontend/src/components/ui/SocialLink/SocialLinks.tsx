import { Mail } from 'lucide-react';
import type { ReactElement } from 'react';
import { publicProfileLinks, type ProfileLink, type ProfileLinkKind } from '../../../app/config/profile';
import { useI18n } from '../../../i18n/i18n-context';
import { GithubIcon, LinkedinIcon } from './brandIcons';
import styles from './SocialLinks.module.css';
import { cx } from '../../../utils/cx';

const ICONS: Record<ProfileLinkKind, () => ReactElement> = {
  github: GithubIcon,
  linkedin: LinkedinIcon,
  email: () => <Mail aria-hidden="true" />,
};

interface Props {
  /** icon: solo íconos (encabezado); labeled: ícono + nombre (menú móvil y pie). */
  readonly variant?: 'icon' | 'labeled';
  /** Solo para pruebas y vistas de catálogo: por defecto, los perfiles aprobados en profile.ts. */
  readonly links?: readonly ProfileLink[];
  readonly className?: string | undefined;
}

/**
 * Enlaces a perfiles profesionales. Solo muestra URLs aprobadas y válidas (https al dominio
 * oficial o mailto). Sin ninguna, no renderiza nada: nunca enlaces vacíos ni inventados.
 * Los externos abren en otra pestaña con rel="noopener noreferrer" y lo anuncian.
 */
export function SocialLinks({ variant = 'icon', links, className }: Props) {
  const { t } = useI18n();
  const items = publicProfileLinks(links);
  if (items.length === 0) return null;

  return (
    <ul className={cx(styles.list, styles[variant], className)} aria-label={t.social.label}>
      {items.map(({ kind, href }) => {
        const Icon = ICONS[kind];
        const external = kind !== 'email';
        const name = t.social[kind];
        return (
          <li key={kind}>
            <a
              className={cx(styles.link)}
              href={href}
              // El nombre accesible incluye el nombre visible y avisa de la pestaña nueva.
              {...(external
                ? { target: '_blank', rel: 'noopener noreferrer', 'aria-label': `${name} ${t.a11y.newTab}` }
                : {})}
              title={variant === 'icon' ? name : undefined}
            >
              <Icon />
              <span className={variant === 'icon' ? 'visually-hidden' : undefined}>{name}</span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
