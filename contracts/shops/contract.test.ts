import { test } from '@jest/globals';
import { MOCK_API_ORIGIN } from '../../src/config/env';
import { createShopFetch } from '../../src/mocks/shopFetch';
import { verifyShops } from './verify.cjs';

test('mock provider satisfies the shared Shops HTTP contract', async () => {
  await verifyShops(MOCK_API_ORIGIN, createShopFetch(async () => {
    throw new Error('Unexpected request outside the mock API');
  }));
});
