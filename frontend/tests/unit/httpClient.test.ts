import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/services/api/ApiError';
import { createHttpClient } from '../../src/services/api/httpClient';

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

function client(fetchImpl: typeof fetch, timeoutMs = 1000) {
  return createHttpClient({ baseUrl: '/api/v1', timeoutMs, fetchImpl });
}

describe('httpClient', () => {
  it('hace GET del mismo origen con JSON y devuelve el cuerpo', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(json({ ok: true }));
    await expect(client(fetchImpl).get('/settings/public')).resolves.toEqual({ ok: true });

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(url).toBe('/api/v1/settings/public');
    expect(init?.method).toBe('GET');
    expect(init?.credentials).toBe('same-origin');
    expect(init?.headers).toMatchObject({ Accept: 'application/json' });
  });

  it('convierte un Problem Details en ApiError con estado y requestId', async () => {
    const problem = {
      type: 'urn:x',
      title: 'Autenticación requerida',
      status: 401,
      requestId: 'req-12345678',
    };
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(json(problem, 401, { 'Content-Type': 'application/problem+json' }));
    const error = await client(fetchImpl)
      .get('/admin/x')
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      kind: 'http',
      status: 401,
      requestId: 'req-12345678',
      message: 'Autenticación requerida',
    });
  });

  it('usa el X-Request-Id de la respuesta si el error no trae cuerpo', async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('', { status: 502, headers: { 'X-Request-Id': 'proxy-abcdefgh' } }));
    await expect(client(fetchImpl).get('/x')).rejects.toMatchObject({
      kind: 'http',
      status: 502,
      requestId: 'proxy-abcdefgh',
    });
  });

  it('distingue fallo de red', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(client(fetchImpl).get('/x')).rejects.toMatchObject({ kind: 'network' });
  });

  it('corta la solicitud al superar el tiempo máximo', async () => {
    const fetchImpl = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('aborted', 'AbortError'));
          });
        }),
    );
    await expect(client(fetchImpl, 20).get('/lenta')).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('respeta la cancelación pedida por quien llama sin convertirla en error de API', async () => {
    const controller = new AbortController();
    const fetchImpl = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('aborted', 'AbortError'));
          });
        }),
    );
    const pending = client(fetchImpl).get('/x', { signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.not.toBeInstanceOf(ApiError);
  });

  it('envía el token CSRF de la cookie en las escrituras, nunca en las lecturas', async () => {
    document.cookie = 'XSRF-TOKEN=token%20csrf';
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(json({})));
    const http = client(fetchImpl);
    await http.post('/contact', { a: 1 });
    await http.get('/x');

    expect(fetchImpl.mock.calls[0]![1]?.headers).toMatchObject({
      'X-XSRF-TOKEN': 'token csrf',
      'Content-Type': 'application/json',
    });
    expect(fetchImpl.mock.calls[0]![1]?.body).toBe('{"a":1}');
    expect(fetchImpl.mock.calls[1]![1]?.headers).not.toHaveProperty('X-XSRF-TOKEN');
    document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT';
  });

  it('señala una respuesta que no es JSON', async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response('<html>', { status: 200 }));
    await expect(client(fetchImpl).get('/x')).rejects.toMatchObject({ kind: 'parse' });
  });
});
