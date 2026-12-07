import { favoritesStorage } from './favoritesStorage';
import { notify } from '../../feedback/feedback';
import { reportError } from '../../monitoring/errors';
import { create } from 'zustand';

interface FavoritesState {
  ids: string[];
  status: 'ready' | 'error';
  writes: Partial<Record<string, 'error'>>;
  refresh: () => void;
  addFavorite: (id: string) => void;
  removeFavorite: (id: string) => void;
}

export function createFavoritesStore(
  storage = favoritesStorage
) {
  return create<FavoritesState>((set, get) => {
    function refresh(): void {
      try {
        set({
          ids: storage.loadIds(),
          status: 'ready',
        });
      } catch (error) {
        reportError('favorites.load', error);

        set({ status: 'error' });

        notify('favoriteReadError', 'error');
      }
    }

    function write(id: string, selected: boolean): void {
      if (get().status !== 'ready') return;

      try {
        const changed = storage.contains(id) !== selected;

        if (changed) {
          if (selected) {
            storage.add(id);
          } else {
            storage.remove(id);
          }
        }

        const ids = storage.loadIds();

        set(state => {
          const writes = { ...state.writes };
          delete writes[id];

          return {
            ids,
            writes,
            status: 'ready',
          };
        });

        if (changed) {
          notify(
            selected ? 'favoriteAdded' : 'favoriteRemoved',
            'success'
          );
        }
      } catch (error) {
        reportError(
          selected ? 'favorites.add' : 'favorites.remove',
          error
        );

        set(state => ({
          writes: {
            ...state.writes,
            [id]: 'error',
          },
        }));

        notify('favoriteWriteError', 'error');
      }
    }

    let ids: string[] = [];
    let status: FavoritesState['status'] = 'ready';

    try {
      ids = storage.loadIds();
    } catch (error) {
      reportError('favorites.load', error);
      status = 'error';
    }

    return {
      ids,
      status,
      writes: {},
      refresh,
      addFavorite: id => write(id, true),
      removeFavorite: id => write(id, false),
    };
  });
}

export const useFavorites = createFavoritesStore();