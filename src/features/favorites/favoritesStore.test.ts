import { expect, jest, test } from '@jest/globals';
import { createFavoritesStore } from './favoritesStore';
import { useFeedback } from '../../feedback/feedback';

function memoryStorage() {
  const saved = new Map<string, number>();
  let timestamp = 0;

  return {
    loadIds: () => [...saved.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => id),

    contains: (id: string) => saved.has(id),

    add: jest.fn((id: string): void => {
      if (!saved.has(id)) {
        saved.set(id, ++timestamp);
      }
    }),

    remove: jest.fn((id: string): void => {
      saved.delete(id);
    }),

    subscribe: jest.fn(
      (_listener: () => void) => () => {}
    ),
  };
}

test('a failed removal keeps the saved favorite until a retry succeeds', () => {
  const storage = memoryStorage();
  const store = createFavoritesStore(storage);

  const { addFavorite, removeFavorite } = store.getState();

  addFavorite('a');

  expect(useFeedback.getState().notice?.key).toBe('favoriteAdded');

  storage.remove.mockImplementationOnce(() => {
    throw new Error('Storage unavailable');
  });

  removeFavorite('a');

  expect(store.getState().ids).toEqual(['a']);
  expect(storage.loadIds()).toEqual(['a']);
  expect(store.getState().writes.a).toBe('error');
  expect(useFeedback.getState().notice?.key).toBe('favoriteWriteError');

  removeFavorite('a');

  expect(store.getState().writes.a).toBeUndefined();
  expect(useFeedback.getState().notice?.key).toBe('favoriteRemoved');
  expect(store.getState().ids).toEqual([]);
  expect(storage.loadIds()).toEqual([]);
});

test('successive favorite operations preserve chronological order and do not affect other shops', () => {
  const storage = memoryStorage();
  const store = createFavoritesStore(storage);

  const { addFavorite, removeFavorite } = store.getState();

  addFavorite('a');

  expect(store.getState().ids).toEqual(['a']);
  expect(storage.loadIds()).toEqual(['a']);

  addFavorite('b');

  expect(store.getState().ids).toEqual(['b', 'a']);
  expect(storage.loadIds()).toEqual(['b', 'a']);

  removeFavorite('a');

  expect(store.getState().ids).toEqual(['b']);
  expect(storage.loadIds()).toEqual(['b']);
  expect(store.getState().writes).toEqual({});
});

test('favorites survive store recreation and a removed favorite stays removed', () => {
  const storage = memoryStorage();
  const first = createFavoritesStore(storage);

  first.getState().addFavorite('cold-start-shop');

  const reopened = createFavoritesStore(storage);

  expect(reopened.getState().status).toBe('ready');
  expect(reopened.getState().ids).toContain('cold-start-shop');

  reopened.getState().removeFavorite('cold-start-shop');

  const reopenedAgain = createFavoritesStore(storage);

  expect(reopenedAgain.getState().status).toBe('ready');
  expect(reopenedAgain.getState().ids).not.toContain('cold-start-shop');
});

test('adding an existing favorite does not change its order', () => {
  const storage = memoryStorage();
  const store = createFavoritesStore(storage);

  const { addFavorite } = store.getState();

  addFavorite('a');
  addFavorite('b');
  addFavorite('a');

  expect(store.getState().ids).toEqual(['b', 'a']);
  expect(storage.loadIds()).toEqual(['b', 'a']);
});

test('removing and adding a favorite again moves it to the top', () => {
  const storage = memoryStorage();
  const store = createFavoritesStore(storage);

  const { addFavorite, removeFavorite } = store.getState();

  addFavorite('a');
  addFavorite('b');

  expect(store.getState().ids).toEqual(['b', 'a']);

  removeFavorite('a');
  addFavorite('a');

  expect(store.getState().ids).toEqual(['a', 'b']);
  expect(storage.loadIds()).toEqual(['a', 'b']);
});