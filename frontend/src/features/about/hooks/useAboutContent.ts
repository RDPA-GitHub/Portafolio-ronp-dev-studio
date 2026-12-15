import { useMemo } from 'react';
import { useI18n } from '../../../i18n/i18n-context';
import {
  localAboutContentProvider,
  type AboutContentProvider,
  type PublishedAboutContent,
} from '../services/aboutContentProvider';

/** Contenido publicable de «Sobre mí» en el idioma activo. */
export function useAboutContent(
  provider: AboutContentProvider = localAboutContentProvider,
): PublishedAboutContent {
  const { locale } = useI18n();
  return useMemo(() => provider.getAboutContent(locale), [provider, locale]);
}
