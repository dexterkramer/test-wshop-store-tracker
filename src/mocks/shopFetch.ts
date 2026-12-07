import { MOCK_API_ORIGIN } from '../config/env';
import { shops } from './shops';
import en from './locales/en.json';
import fr from './locales/fr.json';
import { languageFor, type Language } from '../i18n/language';

function catalog(language: Language) {
  const { names, hours, errors } = language === 'fr' ? fr : en;
  const labels: Record<string, string> = names;
  return {
    shops: shops.map(shop => ({ ...shop, name: labels[shop.id], openingHours: hours[shop.openingHours] })),
    errors,
  };
}

const catalogs = { en: catalog('en'), fr: catalog('fr') };

function normalize(value: string) {
  return value.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function shopResponse(url: URL, method: string, language: Language) {
  const { shops, errors } = catalogs[language];
  const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json', 'Content-Language': language, Vary: 'Accept-Language' },
  });
  if (method !== 'GET') return json({ message: errors.method }, 405);
  if (url.pathname === '/shops') {
    const page = Number(url.searchParams.get('page') ?? 1);
    const pageSize = Number(url.searchParams.get('pageSize') ?? 20);
    if (![page, pageSize].every(n => Number.isSafeInteger(n) && n > 0)) {
      return json({ message: errors.pagination }, 400);
    }
    const search = normalize(url.searchParams.get('search') ?? '');
    const matches = search ? shops.filter(shop => normalize(shop.name).includes(search)) : shops;
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    return json({ items: matches.slice(start, end), nextPage: end < matches.length ? page + 1 : null });
  }
  const shop = shops.find(item => url.pathname === `/shops/${item.id}`);
  return shop ? json(shop) : json({ message: errors.missing }, 404);
}

export function createShopFetch(
  fallback: typeof fetch,
  override?: (url: URL, method: string) => Response | undefined,
): typeof fetch {
  return async (input, init) => {
    const address = typeof input === 'string' ? input : 'url' in input ? input.url : input.href;
    if (!address.startsWith(MOCK_API_ORIGIN + '/')) return fallback(input, init);

    const request = typeof input === 'object' && 'method' in input ? input : undefined;
    const signal = init?.signal ?? request?.signal;
    if (signal?.aborted) throw signal.reason ?? new Error('Request aborted');
    const url = new URL(address);
    const method = (init?.method ?? request?.method ?? 'GET').toUpperCase();
    const header = new Headers(init?.headers ?? request?.headers).get('Accept-Language') ?? '';
    const preferences = header.split(',').map(entry => {
      const [tag, weight = 'q=1'] = entry.trim().split(/\s*;\s*/);
      return { tag, quality: Number(weight.replace(/^q=/i, '')) };
    }).filter(entry => entry.quality > 0 && entry.quality <= 1).sort((a, b) => b.quality - a.quality);
    const language = languageFor(preferences.map(entry => entry.tag));
    return override?.(url, method) ?? shopResponse(url, method, language);
  };
}
