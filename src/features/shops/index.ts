// Public Shops API for feature consumers such as Favorites.

/** Query options shared by ID and language so both tabs reuse the same cached detail. */
export { shopDetailQuery } from './api/shopDetailQuery';
/** Renders a shop summary. Pass detailPath to open details inside the current tab. */
export { ShopRow } from './ShopRow';
/** HTTP error type used to distinguish a removed shop (404) from a retryable failure. */
export { ShopApiError } from './api/shops';
