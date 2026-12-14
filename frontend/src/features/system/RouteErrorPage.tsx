import { TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useRouteError } from 'react-router';
import { StateMessage } from '../../components/feedback/StateMessage';
import { localePrefix } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';

/** Error inesperado al cargar o renderizar una ruta: mensaje controlado, sin detalles técnicos. */
export function RouteErrorPage() {
  const error = useRouteError();
  const { locale, t } = useI18n();

  useEffect(() => {
    // Diagnóstico en la consola del navegador; el registro centralizado de errores llega en fase de observabilidad.
    console.error(error);
  }, [error]);

  return (
    <StateMessage
      icon={<TriangleAlert size={28} />}
      title={t.routeError.title}
      action={<Link to={localePrefix(locale) || '/'}>{t.notFound.back}</Link>}
    >
      <title>{t.meta.errorTitle}</title>
      {t.routeError.text}
    </StateMessage>
  );
}
