import { createMMKV } from 'react-native-mmkv';

const prefix = 'favorite.';

let instance: ReturnType<typeof createMMKV> | undefined;

function database() {
  return instance ??= createMMKV({
    id: 'storetracker.favorites',
  });
}

function membershipKey(id: string): string {
  return prefix + id
    .replaceAll('%', '%25')
    .replaceAll('\\', '%5C');
}

function extractId(key: string): string {
  return key
    .slice(prefix.length)
    .replaceAll('%5C', '\\')
    .replaceAll('%25', '%');
}

function isValidTimestamp(value: unknown): value is number {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value > 0;
}

export const favoritesStorage = {
  loadIds(): string[] {
    const db = database();

    return db.getAllKeys()
      .filter(key => key.startsWith(prefix))
      .map(key => ({
        id: extractId(key),
        addedAt: db.getNumber(key),
      }))
      .filter(
        (favorite): favorite is { id: string; addedAt: number } =>
          isValidTimestamp(favorite.addedAt)
      )
      .sort((a, b) =>
        b.addedAt - a.addedAt || a.id.localeCompare(b.id)
      )
      .map(favorite => favorite.id);
  },

  contains(id: string): boolean {
    return isValidTimestamp(
      database().getNumber(membershipKey(id))
    );
  },

  add(id: string): void {
    const db = database();
    const key = membershipKey(id);

    if (!isValidTimestamp(db.getNumber(key))) {
      db.set(key, Date.now());
    }
  },

  remove(id: string): void {
    database().remove(membershipKey(id));
  },

  subscribe(listener: () => void): () => void {
    const subscription = database()
      .addOnValueChangedListener(key => {
        if (key.startsWith(prefix)) {
          listener();
        }
      });

    return () => subscription.remove();
  },
};