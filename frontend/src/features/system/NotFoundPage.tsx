import { Compass, House } from 'lucide-react';
import { StateMessage } from '../../components/feedback/StateMessage/StateMessage';
import { ButtonLink } from '../../components/ui/Button/Button';
import { localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';

/**
 * Ruta inexistente (o /404). En una SPA el servidor responde 200; el estado HTTP 404 real para los
 * buscadores se resuelve con el prerender + Nginx (P017 y P022).
 */
export function NotFoundPage() {
  const { locale, t } = useI18n();
  return (
    <StateMessage
      icon={<Compass />}
      code={t.notFound.code}
      title={t.notFound.title}
      action={
        <ButtonLink variant="primary" to={localePath(locale, '')} iconStart={<House aria-hidden="true" />}>
          {t.notFound.back}
        </ButtonLink>
      }
    >
      <title>{t.meta.notFoundTitle}</title>
      <meta name="robots" content="noindex" />
      <p>{t.notFound.text}</p>
    </StateMessage>
  );
}
