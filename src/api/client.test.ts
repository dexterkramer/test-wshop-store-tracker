import { afterEach, expect, jest, test } from '@jest/globals';
import { getShopById, listShops } from '../features/shops/api/shops';
import { InvalidResponseError, NetworkError, errorMessageKey } from './client';
import { notifyQueryError, useFeedback } from '../feedback/feedback';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
  useFeedback.setState({ notice: null });
});

test.each(['invalid JSON', '{"items":null,"nextPage":null}', '{"items":[{}],"nextPage":null}', '{"items":[],"nextPage":0}'])(
  'rejects malformed catalog data: %s', async body => {
    globalThis.fetch = async () => new Response(body);
    await expect(listShops()).rejects.toBeInstanceOf(InvalidResponseError);
  },
);

test('rejects invalid coordinates before passing detail data to the map', async () => {
  globalThis.fetch = async () => new Response(JSON.stringify({
    id: 'a', name: 'Cafe', address: 'Paris', openingHours: 'Monday', coordinates: { latitude: 91, longitude: 2 },
  }));
  await expect(getShopById('a')).rejects.toBeInstanceOf(InvalidResponseError);
});

test('maps server and network failures to local keys and leaves canceled requests silent', async () => {
  globalThis.fetch = async () => new Response('private server detail', { status: 503 });
  await expect(listShops().catch(errorMessageKey)).resolves.toBe('serviceError');
  globalThis.fetch = async () => { throw new TypeError('Network unavailable'); };
  await expect(listShops()).rejects.toBeInstanceOf(NetworkError);
  const abort = Object.assign(new Error('Canceled'), { name: 'AbortError' });
  globalThis.fetch = jest.fn<() => Promise<Response>>().mockRejectedValue(abort);
  await expect(listShops()).rejects.toBe(abort);
  notifyQueryError(abort);
  expect(useFeedback.getState().notice).toBeNull();
});
