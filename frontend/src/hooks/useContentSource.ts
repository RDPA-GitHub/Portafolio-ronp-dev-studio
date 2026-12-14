import { useContext } from 'react';
import { ContentSourceContext } from '../app/providers/content-context';
import type { ContentSource } from '../services/content/ContentSource';

export function useContentSource(): ContentSource {
  const source = useContext(ContentSourceContext);
  if (!source) throw new Error('useContentSource debe usarse dentro de <AppProviders>');
  return source;
}
