import { afterEach, expect, it, jest } from '@jest/globals';
import { captureException } from '@sentry/react-native';
import { ApiError } from '../api/client';
import { reportError, reportQueryError } from './errors';

afterEach(() => {
  delete process.env.EXPO_PUBLIC_SENTRY_DSN;
  jest.clearAllMocks();
});

it('captures a sanitized shop failure once with the original code location', () => {
  process.env.EXPO_PUBLIC_SENTRY_DSN = 'test';
  const error = new ApiError(503, 'private response');
  reportQueryError(error, ['shops', 'detail', 'private shop']);
  expect(captureException).toHaveBeenCalledTimes(1);
  expect(captureException).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'shops.detail', stack: expect.stringContaining('errors.test') }),
    { tags: expect.objectContaining({ operation: 'shops.detail', category: 'http', status: 503 }) },
  );
  expect(JSON.stringify(jest.mocked(captureException).mock.calls)).not.toContain('private');
  expect((jest.mocked(captureException).mock.calls[0][0] as Error).stack).not.toContain('private response');
});

it('skips missing shops, cancelled requests and unconfigured delivery', () => {
  process.env.EXPO_PUBLIC_SENTRY_DSN = 'test';
  reportError('shops.detail', new ApiError(404));
  reportError('shops.list', Object.assign(new Error(), { name: 'AbortError' }));
  delete process.env.EXPO_PUBLIC_SENTRY_DSN;
  reportError('favorites.add', new Error());
  expect(captureException).not.toHaveBeenCalled();
});
