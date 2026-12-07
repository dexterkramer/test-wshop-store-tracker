import { apiConfig } from '../config/env';
import { createShopFetch } from './shopFetch';

if (apiConfig.mode === 'mock') {
  globalThis.fetch = createShopFetch(globalThis.fetch.bind(globalThis));
}
