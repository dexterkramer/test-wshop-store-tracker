import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import { createMMKV } from 'react-native-mmkv';
import { createShopFetch } from '../../mocks/shopFetch';
import { shops } from '../../mocks/shops';
import FavoritesScreen from './FavoritesScreen';
import { useFavorites } from './favoritesStore';
import { favoritesStorage } from './favoritesStorage';

const db = createMMKV({ id: 'storetracker.favorites' });

beforeEach(() => {
  db.getAllKeys().forEach(key => db.remove(key));
  useFavorites.getState().refresh();
});

afterEach(() => {
  db.getAllKeys().forEach(key => db.remove(key));
  useFavorites.getState().refresh();
});

test('fetches each favorite once with a cold query cache', async () => {
  const prior = globalThis.fetch;

  const calls = jest.fn<
    (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
  >(createShopFetch(prior));

  globalThis.fetch = calls;
  const client = new QueryClient();

  try {
    const ids = shops.slice(0, 10).map(shop => shop.id);

    ids.forEach(id => favoritesStorage.add(id));
    useFavorites.getState().refresh();

    await render(
      <QueryClientProvider client={client}>
        <FavoritesScreen />
      </QueryClientProvider>
    );

    await waitFor(() =>
      expect(
        client.getQueriesData({ queryKey: ['shops', 'detail'] })
          .filter(([, data]) => data)
      ).toHaveLength(10)
    );

    expect(calls).toHaveBeenCalledTimes(10);
  } finally {
    globalThis.fetch = prior;
    client.clear();
  }
});