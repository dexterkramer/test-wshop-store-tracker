import { expect, jest, test } from '@jest/globals';
import { onlineManager, QueryClient } from '@tanstack/react-query';

let notify!: (state: { isConnected: boolean; isInternetReachable: boolean | null }) => void;
jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: (listener: typeof notify) => {
    notify = listener;
    return () => {};
  },
}), { virtual: true });
jest.mock('../config/env', () => ({ apiConfig: { mode: 'remote' } }));

test('a shop request started offline completes once connectivity returns', async () => {
  jest.requireActual('./connectivity');
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  client.mount();
  try {
    notify({ isConnected: true, isInternetReachable: false });
    const queryKey = ['shops', 'list'];
    const queryFn = jest.fn(async () => [{ id: 'a' }]);
    const result = client.fetchQuery({ queryKey, queryFn });
    expect(client.getQueryState(queryKey)?.fetchStatus).toBe('paused');
    expect(queryFn).not.toHaveBeenCalled();
    notify({ isConnected: true, isInternetReachable: true });
    await expect(result).resolves.toEqual([{ id: 'a' }]);
    expect(queryFn).toHaveBeenCalledTimes(1);
  } finally {
    client.unmount();
    client.clear();
    onlineManager.setOnline(true);
  }
});
