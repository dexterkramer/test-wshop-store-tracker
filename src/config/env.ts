export const MOCK_API_ORIGIN = 'https://storetracker.invalid';

export type ApiConfig =
  | { mode: 'mock'; baseUrl: typeof MOCK_API_ORIGIN }
  | { mode: 'remote'; baseUrl: string };

export function resolveApiConfig(mode = 'mock', baseUrl?: string): ApiConfig {
  if (mode === 'mock') return { mode, baseUrl: MOCK_API_ORIGIN };
  if (mode !== 'remote') {
    throw new Error('EXPO_PUBLIC_API_MODE must be mock or remote.');
  }
  const invalidUrl = 'EXPO_PUBLIC_API_BASE_URL must be an absolute HTTP(S) URL without credentials, query or fragment.';
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl) || /[?#\s\\]/.test(baseUrl)) throw new Error(invalidUrl);
  let url: URL;
  try {
    url = new URL(baseUrl);
  } catch {
    throw new Error(invalidUrl);
  }
  if (!url.hostname || url.username || url.password) throw new Error(invalidUrl);
  return { mode, baseUrl: url.href.replace(/\/+$/, '') };
}

export const apiConfig = resolveApiConfig(
  process.env.EXPO_PUBLIC_API_MODE,
  process.env.EXPO_PUBLIC_API_BASE_URL,
);
