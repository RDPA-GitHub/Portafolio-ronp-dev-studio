import { Outlet, useLocation } from 'react-router';
import { useI18n } from '../../../i18n/i18n-context';
import { BackToTop } from '../BackToTop/BackToTop';
import { Footer } from '../Footer/Footer';
import { Header } from '../Header/Header';
import styles from './PublicLayout.module.css';

/**
 * Estructura del portafolio público: salto al contenido, encabezado, contenido principal con
 * transición de entrada entre páginas, pie y «volver arriba».
 */
export function PublicLayout() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main">
        {t.a11y.skipToContent}
      </a>
      <Header />
      <main id="main" tabIndex={-1} className={styles.main}>
        {/* La clave por ruta reinicia la animación de entrada en cada cambio de página. */}
        <div key={pathname} className={styles.page}>
          <Outlet />
        </div>
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}
