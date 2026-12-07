import { afterEach, beforeEach, expect, jest, test } from '@jest/globals';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMMKV } from 'react-native-mmkv';
import { favoritesStorage } from '../favorites/favoritesStorage';
import { useFavorites } from '../favorites/favoritesStore';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createShopFetch } from '../../mocks/shopFetch';
import ShopDetailScreen from './ShopDetailScreen';

jest.mock('../../i18n/deviceLocales', () => ({
  deviceLocales: () => ['fr-FR'],
}));

jest.mock('./ShopMap', () => () => null);

const db = createMMKV({ id: 'storetracker.favorites' });

beforeEach(() => {
  db.getAllKeys().forEach(key => db.remove(key));
  useFavorites.getState().refresh();
});

afterEach(() => {
  db.getAllKeys().forEach(key => db.remove(key));
  useFavorites.getState().refresh();
});

test('opens a shop by ID, saves it as a favorite and removes it', async () => {
  const originalFetch = globalThis.fetch;
  const client = new QueryClient();

  globalThis.fetch = createShopFetch(originalFetch);

  try {
    await render(
      <QueryClientProvider client={client}>
        <ShopDetailScreen id="shop-10-1" />
      </QueryClientProvider>
    );

    await screen.findByText('Café Batignolles');

    expect(
      screen.getByText('2 rue des Batignolles, Paris')
    ).toBeTruthy();

    expect(
      screen.getByText('Horaires d’ouverture')
    ).toBeTruthy();

    await fireEvent.press(
      await screen.findByRole('button', {
        name: 'Ajouter aux favoris',
        disabled: false,
      })
    );

    const remove = await screen.findByRole('button', {
      name: 'Retirer des favoris',
    });

    expect(favoritesStorage.loadIds()).toContain('shop-10-1');

    await fireEvent.press(remove);

    await screen.findByRole('button', {
      name: 'Ajouter aux favoris',
    });

    expect(favoritesStorage.loadIds()).not.toContain('shop-10-1');
  } finally {
    globalThis.fetch = originalFetch;
    client.clear();
  }
}, 30000);