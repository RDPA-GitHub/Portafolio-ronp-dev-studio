import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { errorCode, retryAfter } from './accountApi';

/** Traduce un error de la API de cuentas a un mensaje para el usuario. */
export function useErrorText(): (error: unknown) => string {
  const { t } = useI18n();
  const errors = t.account.errors as Record<string, string>;
  return (error) => {
    const code = errorCode(error);
    const template = errors[code] ?? errors.unknown ?? '';
    const minutes = Math.max(1, Math.ceil((retryAfter(error) ?? 60) / 60));
    return format(template, { minutes });
  };
}
