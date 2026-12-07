import { Platform } from 'react-native';
import * as Sentry from '@sentry/react-native';
import { ApiError, InvalidResponseError, NetworkError } from '../api/client';
import { apiConfig } from '../config/env';

type Operation = 'shops.list' | 'shops.detail' | 'query' | 'favorites.load' | 'favorites.add' | 'favorites.remove' | 'screen.render';

// Keep raw API messages and query parameters out of handled exceptions.
export function reportError(operation: Operation, error: unknown) {
  if (error instanceof Error && error.name === 'AbortError') return;
  if (operation === 'shops.detail' && error instanceof ApiError && error.status === 404) return;

  const event = {
    operation,
    category: categoryFor(operation, error),
    status: error instanceof ApiError ? error.status : undefined,
    platform: Platform.OS,
    apiMode: apiConfig.mode,
  };
  if (__DEV__ && process.env.NODE_ENV !== 'test') console.warn('[StoreTracker]', event);

  if (!process.env.EXPO_PUBLIC_SENTRY_DSN) return;

  const safeError = new Error(operation);
  safeError.name = event.category;
  if (error instanceof Error && error.stack) {
    const frames = error.stack.split('\n').filter(line => /^\s+at\s/.test(line));
    if (frames.length) safeError.stack = [safeError.name + ': ' + operation, ...frames].join('\n');
  }
  Sentry.captureException(safeError, { tags: event });
}

function categoryFor(operation: Operation, error: unknown) {
  if (error instanceof ApiError) return 'http';
  if (error instanceof InvalidResponseError) return 'invalid_response';
  if (error instanceof NetworkError) return 'network';
  if (operation.startsWith('favorites.')) return 'storage';
  return 'unexpected';
}

export function reportQueryError(error: unknown, key: readonly unknown[]) {
  const [feature, action] = key;
  if (feature === 'shops' && action === 'detail') reportError('shops.detail', error);
  else if (feature === 'shops' && action === 'list') reportError('shops.list', error);
  else reportError('query', error);
}
