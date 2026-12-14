import { useState, type ReactNode } from 'react';
import { config } from '../config/env';
import { createContentSource } from '../../services/content/createContentSource';
import type { ContentSource } from '../../services/content/ContentSource';
import { ContentSourceContext } from './content-context';
import { ThemeProvider } from './ThemeProvider';

interface Props {
  readonly children: ReactNode;
  /** Solo para pruebas: sustituye el origen de contenido configurado. */
  readonly contentSource?: ContentSource;
}

/** Proveedores globales. El idioma no está aquí: lo define la URL (ver i18n y el router). */
export function AppProviders({ children, contentSource }: Props) {
  const [source] = useState(() => contentSource ?? createContentSource(config));
  return (
    <ThemeProvider>
      <ContentSourceContext value={source}>{children}</ContentSourceContext>
    </ThemeProvider>
  );
}
