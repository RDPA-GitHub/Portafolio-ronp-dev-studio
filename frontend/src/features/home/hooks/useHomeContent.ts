import { useI18n } from '../../../i18n/i18n-context';
import { localHomeContentProvider, type HomeContentProvider } from '../services/homeContentProvider';
import type { HomeContent } from '../types/home.types';

/** Contenido de la portada en el idioma activo. */
export function useHomeContent(provider: HomeContentProvider = localHomeContentProvider): HomeContent {
  const { locale } = useI18n();
  return provider.getHomeContent(locale);
}
