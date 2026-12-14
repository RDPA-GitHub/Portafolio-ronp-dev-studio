import { createBrowserRouter } from 'react-router';
import { initialLocaleRedirect, LOCALE_STORAGE_KEY } from '../../i18n/config';
import { safeStorage } from '../../utils/storage';
import { routes } from './routes';

// Preferencia de idioma guardada: se aplica ANTES de crear el router (sin pintar la otra versión).
const redirect = initialLocaleRedirect(window.location.pathname, safeStorage.get(LOCALE_STORAGE_KEY));
if (redirect) {
  window.history.replaceState(
    window.history.state,
    '',
    `${redirect}${window.location.search}${window.location.hash}`,
  );
}

export const router = createBrowserRouter(routes);
