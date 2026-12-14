import { RotateCcw, TriangleAlert } from 'lucide-react';
import { format } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { Button } from '../../ui/Button/Button';
import { StateMessage } from '../StateMessage/StateMessage';

interface Props {
  readonly title: string;
  readonly message: string;
  /** Código de seguimiento de la API (X-Request-Id), para soporte. */
  readonly requestId?: string | undefined;
  readonly onRetry?: (() => void) | undefined;
  readonly level?: 1 | 2;
}

/** Error recuperable de interfaz: mensaje claro, código de seguimiento y reintento. Sin detalles técnicos. */
export function ErrorState({ title, message, requestId, onRetry, level = 2 }: Props) {
  const { t } = useI18n();
  return (
    <StateMessage
      icon={<TriangleAlert />}
      title={title}
      level={level}
      role="alert"
      action={
        onRetry && (
          <Button variant="secondary" iconStart={<RotateCcw aria-hidden="true" />} onClick={onRetry}>
            {t.states.retry}
          </Button>
        )
      }
    >
      <p>{message}</p>
      {requestId && <p>{format(t.states.requestId, { id: requestId })}</p>}
    </StateMessage>
  );
}
