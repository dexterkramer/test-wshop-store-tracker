import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { getShopById, listShops } from '../features/shops/api/shops';
import { MOCK_API_ORIGIN as SHOP_API_ORIGIN } from '../config/env';
import { createShopFetch } from './shopFetch';

const originalFetch = globalThis.fetch;
test.each([
  ['fr', 'boulangerie', 'Boulangerie Belleville', 'Mar–dim 07:00–19:00', 'Magasin introuvable.'],
  ['en', 'bakery', 'Belleville Bakery', 'Tue–Sun 07:00–19:00', 'Shop not found.'],
] as const)('serves localized search, detail and errors in %s', async (language, search, name, hours, error) => {
  const page = await listShops({ language, search });
  expect(page.items[0]).toMatchObject({ id: 'shop-1-5', name, openingHours: hours });
  expect(await getShopById('shop-1-5', undefined, language)).toEqual(page.items[0]);
  const response = await fetch(SHOP_API_ORIGIN + '/shops/missing', { headers: { 'Accept-Language': language } });
  expect(response.headers.get('Content-Language')).toBe(language);
  expect(await response.json()).toEqual({ message: error });
});
const fallback = jest.fn<() => Promise<Response>>();
beforeEach(() => {
  fallback.mockReset();
  globalThis.fetch = createShopFetch(fallback);
});
afterEach(() => { globalThis.fetch = originalFetch; });

test('pages return 60 distinct shops and stop at the last page', async () => {
  const pages = await Promise.all([1, 2, 3].map(page => listShops({ page })));
  expect(pages.map(page => page.nextPage)).toEqual([2, 3, null]);
  expect(pages.map(page => page.items.length)).toEqual([20, 20, 20]);
  expect(new Set(pages.flatMap(page => page.items.map(shop => shop.id))).size).toBe(60);
});

test('search finds a third-page shop before pagination and ignores accents', async () => {
  const page = await listShops({ search: '  CAFE BATIGNOLLES ' });
  expect(page.items.map(shop => shop.name)).toEqual(['Café Batignolles']);
  expect(page.nextPage).toBeNull();
  expect(await listShops({ search: 'missing-shop' })).toEqual({ items: [], nextPage: null });
});

test('detail resolves independently of list state and exposes HTTP errors', async () => {
  expect(await getShopById('shop-10-1')).toMatchObject({ name: 'Café Batignolles' });
  await expect(getShopById('unknown')).rejects.toMatchObject({ status: 404 });
  await expect(listShops({ pageSize: 0 })).rejects.toMatchObject({ status: 400 });
});

test('a one-off 503 can recover on the next request', async () => {
  const once = jest.fn<() => Response | undefined>().mockReturnValueOnce(new Response(null, { status: 503 }));
  globalThis.fetch = createShopFetch(fallback, once);
  await expect(listShops()).rejects.toMatchObject({ status: 503 });
  expect((await listShops()).items).toHaveLength(20);
});

test('only intercepts requests to the mock API', async () => {
  fallback.mockResolvedValue(new Response('outside'));
  expect(await (await fetch('https://example.org/shops')).text()).toBe('outside');
  expect((await fetch(SHOP_API_ORIGIN + '/shops', { method: 'POST' })).status).toBe(405);
  expect(fallback).toHaveBeenCalledTimes(1);
});
