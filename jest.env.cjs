process.env.EXPO_PUBLIC_API_MODE = 'mock';
delete process.env.EXPO_PUBLIC_API_BASE_URL;
delete process.env.EXPO_PUBLIC_SENTRY_DSN;

jest.mock('@sentry/react-native', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
}), { virtual: true });

jest.mock('react-native-mmkv', () => {
  const databases = new Map();

  return {
    createMMKV: ({ id }) => {
      if (!databases.has(id)) {
        databases.set(id, new Map());
      }

      const values = databases.get(id);

      return {
        getAllKeys: () => [...values.keys()],

        getBoolean: key => {
          const value = values.get(key);
          return typeof value === 'boolean' ? value : undefined;
        },

        getNumber: key => {
          const value = values.get(key);
          return typeof value === 'number' ? value : undefined;
        },

        contains: key => values.has(key),

        set: (key, value) => {
          values.set(key, value);
        },

        remove: key => values.delete(key),

        clearAll: () => values.clear(),
      };
    },
  };
}, { virtual: true });