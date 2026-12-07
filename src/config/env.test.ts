import { expect, jest, test } from '@jest/globals';
import { MOCK_API_ORIGIN, resolveApiConfig } from './env';

test('defaults to the offline catalog and rejects invalid settings', () => {
  expect(resolveApiConfig()).toEqual({ mode: 'mock', baseUrl: MOCK_API_ORIGIN });
  expect(() => resolveApiConfig('staging')).toThrow('EXPO_PUBLIC_API_MODE');
  for (const url of [undefined, '/api/v1', 'ftp://example.com', 'https://', 'https://example.com/?token=x']) {
    expect(() => resolveApiConfig('remote', url)).toThrow('EXPO_PUBLIC_API_BASE_URL');
  }
});

test('remote startup leaves fetch intact and shop requests preserve the backend path', async () => {
  const original = globalThis.fetch;
  const transport = jest.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>().mockResolvedValue(
    new Response(JSON.stringify({ items: [], nextPage: null })),
  );
  const signal = new AbortController().signal;
  process.env.EXPO_PUBLIC_API_MODE = 'remote';
  process.env.EXPO_PUBLIC_API_BASE_URL = 'https://staging.example.com/api/v1/';
  globalThis.fetch = transport;
  try {
    await jest.isolateModulesAsync(async () => {
      jest.requireActual('../mocks/start');
      expect(globalThis.fetch).toBe(transport);
      const { listShops } = jest.requireActual<typeof import('../features/shops/api/shops')>('../features/shops/api/shops');
      await expect(listShops({ search: 'bike', language: 'en', signal })).resolves.toEqual({ items: [], nextPage: null });
      expect(transport).toHaveBeenCalledWith(
        'https://staging.example.com/api/v1/shops?search=bike&page=1&pageSize=20',
        { headers: { 'Accept-Language': 'en' }, signal },
      );
    });
  } finally {
    globalThis.fetch = original;
    process.env.EXPO_PUBLIC_API_MODE = 'mock';
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
  }
});
