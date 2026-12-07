import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createShopFetch } from '../../mocks/shopFetch';
import FavoriteButton from './FavoriteButton';
import FavoritesScreen from './FavoritesScreen';
import { createFavoritesStore, useFavorites } from './favoritesStore';
import { favoritesStorage } from './favoritesStorage';
import { createMMKV } from 'react-native-mmkv';

jest.mock('../../i18n/deviceLocales', () => ({
  deviceLocales: () => ['fr-FR'],
}));

const db = createMMKV({ id: 'storetracker.favorites' });

beforeEach(() => {
  db.getAllKeys().forEach(key => db.remove(key));
  useFavorites.getState().refresh();
});

afterEach(() => {
  db.getAllKeys().forEach(key => db.remove(key));
  useFavorites.getState().refresh();
});

test('restores a saved shop and updates the list when its detail button changes', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = createShopFetch(originalFetch);

  const client = new QueryClient();
  const id = 'shop-10-1';

  try {
    favoritesStorage.add(id);
    useFavorites.getState().refresh();

    await render(
      <QueryClientProvider client={client}>
        <FavoritesScreen />
        <FavoriteButton id={id} />
      </QueryClientProvider>
    );

    await screen.findByText('Café Batignolles');

    await fireEvent.press(
      await screen.findByRole('button', {
        name: 'Retirer des favoris',
      })
    );

    await screen.findByText(/Aucun favori/);

    const restarted = createFavoritesStore();

    expect(restarted.getState().ids).toEqual([]);
    expect(favoritesStorage.contains(id)).toBe(false);

    await fireEvent.press(
      await screen.findByRole('button', {
        name: 'Ajouter aux favoris',
      })
    );

    await screen.findByText('Café Batignolles');

    expect(favoritesStorage.contains(id)).toBe(true);
    expect(createFavoritesStore().getState().ids).toEqual([id]);
  } finally {
    globalThis.fetch = originalFetch;
    client.clear();
  }
}, 30000);