import { useEffect, useMemo } from 'react';
import { Outlet } from 'react-router';
import type { Locale } from '../../i18n/config';
import { messages } from '../../i18n/config';
import { I18nContext } from '../../i18n/i18n-context';

/**
 * Raíz de cada idioma: fija el idioma (contexto + atributo lang) y la estructura accesible mínima.
 * El encabezado, la navegación y el pie se incorporan aquí en P003.
 */
export function LocaleLayout({ locale }: { readonly locale: Locale }) {
  const value = useMemo(() => ({ locale, t: messages[locale] }), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <I18nContext value={value}>
      <a className="skip-link" href="#main">
        {value.t.a11y.skipToContent}
      </a>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </I18nContext>
  );
}
