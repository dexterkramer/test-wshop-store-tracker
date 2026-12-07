import { getJson } from '../../../api/client';
import { deviceLocales } from '../../../i18n/deviceLocales';
import { languageFor, type Language } from '../../../i18n/language';

export { ApiError as ShopApiError } from '../../../api/client';

export interface Shop {
  id: string;
  name: string;
  address: string;
  coordinates: { latitude: number; longitude: number };
  openingHours: string;
}

export interface ShopPage {
  items: Shop[];
  nextPage: number | null;
}

interface ListOptions {
  language?: Language;
  search?: string;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isShop(value: unknown): value is Shop {
  if (!isRecord(value) || !isRecord(value.coordinates)) return false;
  const { latitude, longitude } = value.coordinates;
  return typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.name === 'string' && typeof value.address === 'string' && typeof value.openingHours === 'string' &&
    typeof latitude === 'number' && Math.abs(latitude) <= 90 &&
    typeof longitude === 'number' && Math.abs(longitude) <= 180;
}

function isShopPage(value: unknown): value is ShopPage {
  return isRecord(value) && Array.isArray(value.items) && value.items.every(isShop) &&
    (value.nextPage === null || (typeof value.nextPage === 'number' && Number.isSafeInteger(value.nextPage) && value.nextPage > 0));
}

export function listShops({ search = '', page = 1, pageSize = 20, signal, language = languageFor(deviceLocales()) }: ListOptions = {}) {
  const params = new URLSearchParams({ search, page: String(page), pageSize: String(pageSize) });
  return getJson(`/shops?${params}`, language, isShopPage, signal);
}

export function getShopById(id: string, signal?: AbortSignal, language = languageFor(deviceLocales())) {
  return getJson(`/shops/${encodeURIComponent(id)}`, language, isShop, signal);
}
