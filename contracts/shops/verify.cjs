const assert = require('node:assert/strict');

function checkShop(shop) {
  assert.ok(typeof shop.id === 'string' && shop.id.length > 0, 'expected a stable string ID');
  for (const field of ['name', 'address', 'openingHours']) {
    assert.equal(typeof shop[field], 'string', field);
  }
  for (const [field, limit] of [['latitude', 90], ['longitude', 180]]) {
    const value = shop.coordinates?.[field];
    assert.ok(Number.isFinite(value) && Math.abs(value) <= limit, field);
  }
}

// The same consumer expectations run against the in-process mock and an HTTP provider.
async function verifyShops(baseUrl, transport = fetch) {
  async function get(path, language, status = 200) {
    const response = await transport(baseUrl.replace(/\/+$/, '') + path, {
      headers: { 'Accept-Language': language },
      signal: AbortSignal.timeout(10000),
    });
    const context = language + ' GET ' + path;
    assert.equal(response.status, status, context);
    assert.match(response.headers.get('Content-Type') ?? '', /^application\/json\b/i, context);
    assert.equal(response.headers.get('Content-Language'), language, context);
    return response.json();
  }

  // The provider seeds a bounded search result with at least two records.
  const seen = new Set();
  for (let page = 1; ; page++) {
    assert.ok(page <= 20, 'Belleville contract fixture must terminate within 20 pages');
    const result = await get('/shops?search=Belleville&pageSize=1&page=' + page, 'en');
    assert.ok(Array.isArray(result.items));
    assert.equal(result.items.length, 1, 'expected one shop per page');
    const [shop] = result.items;
    checkShop(shop);
    assert.match(shop.name, /Belleville/i);
    assert.ok(!seen.has(shop.id), 'duplicate ID across pages: ' + shop.id);
    seen.add(shop.id);
    if (result.nextPage === null) break;
    assert.equal(result.nextPage, page + 1);
  }
  assert.ok(seen.size >= 2, 'expected multiple pages');

  const missingMessages = [];
  for (const [language, name] of [['en', 'Belleville Bakery'], ['fr', 'Boulangerie Belleville']]) {
    const list = await get('/shops?page=1&pageSize=20&search=' + encodeURIComponent(name), language);
    assert.equal(list.nextPage, null);
    assert.equal(list.items.length, 1, 'expected one localized match');
    const shop = list.items[0];
    checkShop(shop);
    assert.equal(shop.name, name);
    assert.equal(shop.id, 'shop-1-5');
    const detail = await get('/shops/' + encodeURIComponent(shop.id), language);
    checkShop(detail);
    for (const field of ['id', 'name', 'address', 'openingHours', 'coordinates']) {
      assert.deepEqual(detail[field], shop[field], 'list/detail mismatch: ' + field);
    }
    const error = await get('/shops/storetracker-contract-missing', language, 404);
    assert.ok(typeof error.message === 'string' && error.message.trim(), 'expected a missing-shop message');
    missingMessages.push(error.message);
  }
  assert.notEqual(missingMessages[0], missingMessages[1], 'expected localized 404 messages');
}

module.exports = { verifyShops };

if (require.main === module) {
  const baseUrl = process.argv[2];
  if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
    console.error('Usage: node contracts/shops/verify.cjs <backend-base-url>');
    process.exitCode = 1;
  } else {
    verifyShops(baseUrl).then(() => console.log('Shops contract passed.')).catch(error => {
      console.error(error.message);
      process.exitCode = 1;
    });
  }
}
