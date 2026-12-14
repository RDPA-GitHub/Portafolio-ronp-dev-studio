import { House, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { StateMessage } from '../../components/feedback/StateMessage/StateMessage';
import { ButtonLink } from '../../components/ui/Button/Button';
import { localePath } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';

/**
 * Límite de errores de las páginas: un fallo al cargar o dibujar una ruta muestra este mensaje
 * DENTRO del layout (encabezado y pie siguen operativos). Sin detalles técnicos para el visitante.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const { locale, t } = useI18n();

  useEffect(() => {
    // Diagnóstico en la consola del navegador; el registro centralizado llega con la observabilidad.
    console.error(error);
  }, [error]);

  return (
    <StateMessage
      icon={<TriangleAlert />}
      title={t.routeError.title}
      role="alert"
      action={
        <ButtonLink variant="primary" to={localePath(locale, '')} iconStart={<House aria-hidden="true" />}>
          {t.notFound.back}
        </ButtonLink>
      }
    >
      <title>{t.meta.errorTitle}</title>
      <p>{t.routeError.text}</p>
    </StateMessage>
  );
}
