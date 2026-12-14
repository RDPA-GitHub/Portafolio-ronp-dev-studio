import { useEffect, useMemo } from 'react';
import { Outlet } from 'react-router';
import type { Locale } from '../../../i18n/config';
import { messages } from '../../../i18n/config';
import { I18nContext } from '../../../i18n/i18n-context';
import { ScrollManager } from '../ScrollManager/ScrollManager';

/**
 * Raíz de cada idioma, común a TODAS las zonas del sitio: fija el idioma (contexto + atributo
 * lang del documento) y la gestión de desplazamiento. No dibuja nada propio: el portafolio usa
 * PublicLayout y el futuro panel administrativo tendrá su AdminLayout, sin heredar la navegación pública.
 */
export function RootLayout({ locale }: { readonly locale: Locale }) {
  const value = useMemo(() => ({ locale, t: messages[locale] }), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <I18nContext value={value}>
      <ScrollManager />
      <Outlet />
    </I18nContext>
  );
}
