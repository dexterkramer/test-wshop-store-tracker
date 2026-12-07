import { create } from 'zustand';
import { errorMessageKey } from '../api/client';

type MessageKey = ReturnType<typeof errorMessageKey> | 'favoriteAdded' | 'favoriteRemoved' | 'favoriteReadError' | 'favoriteWriteError';
interface Notice {
  key: MessageKey;
  kind: 'success' | 'error';
}

export const useFeedback = create<{ notice: Notice | null }>(() => ({ notice: null }));

export function notify(key: MessageKey, kind: Notice['kind']) {
  useFeedback.setState({ notice: { key, kind } });
}

export function notifyQueryError(error: unknown) {
  if (error instanceof Error && error.name === 'AbortError') return;
  notify(errorMessageKey(error), 'error');
}
