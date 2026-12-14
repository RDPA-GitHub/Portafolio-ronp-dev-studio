import type { HttpClient } from '../api/httpClient';
import type { PublicSettings } from '../../types/content';
import type { ContentSource } from './ContentSource';

/** Contenido real desde la API REST. Los fallos se propagan como ApiError: nunca se sustituyen por demo. */
export function createApiContentSource(http: HttpClient): ContentSource {
  return {
    kind: 'api',
    getPublicSettings: (signal) => http.get<PublicSettings>('/settings/public', { signal }),
  };
}
