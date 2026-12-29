import { AccountButton } from '../../../features/account/AccountButton';
import { useScrolledPast } from '../../../hooks/useScrolledPast';
import { HEADER_HOME_LINK_ID } from '../../../utils/motion';
import { BrandLogo } from '../../brand/BrandLogo/BrandLogo';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher/LanguageSwitcher';
import { SocialLinks } from '../../ui/SocialLink/SocialLinks';
import { ThemeSwitcher, ThemeToggle } from '../../ui/ThemeSwitcher/ThemeSwitcher';
import { MobileNavigation } from '../MobileNavigation/MobileNavigation';
import { Navbar } from '../Navbar/Navbar';
import { NavigationProgress } from '../NavigationProgress/NavigationProgress';
import { PageContainer } from '../PageContainer/PageContainer';
import styles from './Header.module.css';

/**
 * Encabezado: identidad (izquierda) · navegación (centro) · preferencias (derecha).
 * Fijo arriba, de altura estable. Transparente sobre el inicio de la página y, al desplazarse,
 * gana superficie, borde y desenfoque. Qué se muestra en cada ancho lo decide solo el CSS
 * (sin medir en JS, sin saltos): ver Header.module.css.
 */
export function Header() {
  const scrolled = useScrolledPast('8px');
  return (
    <header className={styles.header} data-scrolled={scrolled}>
      <PageContainer width="wide" className={styles.inner}>
        <BrandLogo id={HEADER_HOME_LINK_ID} className={styles.brand} />
        <Navbar className={styles.navbar} />
        <div className={styles.actions}>
          <SocialLinks className={styles.social} />
          <LanguageSwitcher placement="header" className={styles.language} />
          <ThemeSwitcher className={styles.theme} />
          <ThemeToggle className={styles.themeToggle} />
          <AccountButton className={styles.account} />
          <MobileNavigation className={styles.menu} />
        </div>
      </PageContainer>
      <NavigationProgress />
    </header>
  );
}
