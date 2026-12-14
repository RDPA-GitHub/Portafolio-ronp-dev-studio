import type { AppConfig } from '../../app/config/env';
import { createHttpClient } from '../api/httpClient';
import { createApiContentSource } from './apiContentSource';
import type { ContentSource } from './ContentSource';
import { createDemoContentSource } from './demoContentSource';

export function createContentSource(config: AppConfig): ContentSource {
  if (config.contentSource === 'demo') return createDemoContentSource();
  return createApiContentSource(
    createHttpClient({ baseUrl: config.apiBaseUrl, timeoutMs: config.requestTimeoutMs }),
  );
}
