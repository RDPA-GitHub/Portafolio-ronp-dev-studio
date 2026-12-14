import { createContext } from 'react';
import type { ContentSource } from '../../services/content/ContentSource';

/** Inyección del origen de contenido: la aplicación usa el configurado; las pruebas, uno falso. */
export const ContentSourceContext = createContext<ContentSource | null>(null);
