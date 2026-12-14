import { describe, expect, it } from 'vitest';
import { ConfigError, parseConfig } from '../../src/app/config/env';

describe('parseConfig', () => {
  it('usa valores seguros por defecto', () => {
    expect(parseConfig({ PROD: true })).toEqual({
      apiBaseUrl: '/api/v1',
      contentSource: 'api',
      requestTimeoutMs: 10000,
    });
  });

  it('normaliza la barra final de la URL base', () => {
    expect(parseConfig({ PROD: false, VITE_API_BASE_URL: '/api/v1/' }).apiBaseUrl).toBe('/api/v1');
  });

  it('permite datos de demostración solo fuera de producción', () => {
    expect(parseConfig({ PROD: false, VITE_CONTENT_SOURCE: 'demo' }).contentSource).toBe('demo');
    expect(() => parseConfig({ PROD: true, VITE_CONTENT_SOURCE: 'demo' })).toThrow(ConfigError);
  });

  it('rechaza valores inválidos', () => {
    expect(() => parseConfig({ PROD: false, VITE_CONTENT_SOURCE: 'otro' })).toThrow(ConfigError);
    expect(() => parseConfig({ PROD: false, VITE_API_BASE_URL: 'http://otro-sitio/api' })).toThrow(
      ConfigError,
    );
    expect(() => parseConfig({ PROD: false, VITE_API_TIMEOUT_MS: '50' })).toThrow(ConfigError);
  });
});
