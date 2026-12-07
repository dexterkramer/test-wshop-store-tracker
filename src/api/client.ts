import { apiConfig } from '../config/env';
import type { Language } from '../i18n/language';

export class ApiError extends Error {
  constructor(public readonly status: number, message?: string) {
    super(message ?? `Request failed (HTTP ${status})`);
    this.name = 'ApiError';
  }
}

export class NetworkError extends Error {}
export class InvalidResponseError extends Error {}

export function errorMessageKey(error: unknown) {
  if (error instanceof NetworkError) return 'networkError';
  if (error instanceof InvalidResponseError) return 'invalidResponse';
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return 'accessError';
    if (error.status === 404) return 'missing';
    if (error.status === 429) return 'rateLimitError';
    if (error.status >= 500) return 'serviceError';
  }
  return 'requestError';
}

export async function getJson<T>(path: `/${string}`, language: Language, validate: (body: unknown) => body is T, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiConfig.baseUrl + path, { signal, headers: { 'Accept-Language': language } });
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) throw error;
    throw new NetworkError('Fetch failed', { cause: error });
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, typeof body?.message === 'string' ? body.message : undefined);
  }
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) throw error;
    throw new InvalidResponseError('Invalid JSON response', { cause: error });
  }
  if (!validate(body)) throw new InvalidResponseError('Unexpected response shape');
  return body;
}
