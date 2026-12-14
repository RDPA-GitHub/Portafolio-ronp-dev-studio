import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { StateMessage } from '../../components/feedback/StateMessage';
import { localePrefix } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';

/**
 * Ruta inexistente. En una SPA el servidor responde 200; el estado HTTP 404 real para los
 * buscadores lo resuelve el prerender + Nginx en P017 (ver FRONTEND_ARCHITECTURE.md).
 */
export function NotFoundPage() {
  const { locale, t } = useI18n();
  return (
    <StateMessage
      icon={<Compass size={28} />}
      title={t.notFound.title}
      action={<Link to={localePrefix(locale) || '/'}>{t.notFound.back}</Link>}
    >
      <title>{t.meta.notFoundTitle}</title>
      <meta name="robots" content="noindex" />
      {t.notFound.text}
    </StateMessage>
  );
}
