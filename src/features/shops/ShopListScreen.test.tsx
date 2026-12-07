import { expect, jest, test } from '@jest/globals';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createShopFetch } from '../../mocks/shopFetch';
import ShopListScreen from './ShopListScreen';

import { deviceLocales } from '../../i18n/deviceLocales';
jest.mock('../../i18n/deviceLocales', () => ({ deviceLocales: jest.fn() }));

test.each([
  ['fr-FR', 'Rechercher un magasin par nom', 'Aucun magasin trouvé.'],
  ['en-GB', 'Search shops by name', 'No shops found.'],
])('searches beyond the first page and displays an empty result in %s', async (locale, label, empty) => {
  jest.mocked(deviceLocales).mockReturnValue([locale]);
  const originalFetch = globalThis.fetch;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const transport = jest.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(createShopFetch(originalFetch));
  globalThis.fetch = transport;
  try {
    await render(<QueryClientProvider client={client}><ShopListScreen /></QueryClientProvider>);
    await screen.findByText('Café Belleville');
    const search = screen.getByLabelText(label);
    transport.mockClear();
    await fireEvent.changeText(search, 'ca');
    await fireEvent.changeText(search, 'cafe');
    await fireEvent.changeText(search, 'cafe batignolles');
    expect(transport).not.toHaveBeenCalled();
    await screen.findByText('Café Batignolles');
    expect(transport).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Café Belleville')).toBeNull();
    await fireEvent.changeText(search, 'xyz');
    await screen.findByText(empty);
    await fireEvent.changeText(search, 'pending search');
    await fireEvent.changeText(search, '');
    await screen.findByText('Café Belleville');
    expect(screen.queryByText(empty)).toBeNull();
  } finally {
    globalThis.fetch = originalFetch;
    client.clear();
  }
}, 30000);

test('keeps existing shops during a page-two failure and retries that page once', async () => {
  jest.mocked(deviceLocales).mockReturnValue(['en']);
  const originalFetch = globalThis.fetch;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const requests: number[] = [];
  globalThis.fetch = createShopFetch(originalFetch, url => {
    const page = Number(url.searchParams.get('page'));
    requests.push(page);
    if (page === 2 && requests.length === 2) return new Response(null, { status: 503 });
    const shop = { id: String(page), name: 'Shop ' + page, address: 'Paris',
      openingHours: '9–5', coordinates: { latitude: 48, longitude: 2 } };
    return new Response(JSON.stringify({ items: [shop], nextPage: page === 1 ? 2 : null }));
  });
  try {
    await render(<QueryClientProvider client={client}><ShopListScreen /></QueryClientProvider>);
    const first = await screen.findByText('Shop 1');
    await fireEvent(first, 'endReached', { distanceFromEnd: 0 });
    const retry = await screen.findByRole('button', { name: 'Try again' });
    expect(screen.getByText('The service is temporarily unavailable.')).toBeTruthy();
    expect(screen.getByText('Shop 1')).toBeTruthy();
    await fireEvent.press(retry);
    await screen.findByText('Shop 2');
    expect(screen.getAllByText('Shop 1')).toHaveLength(1);
    expect(screen.getAllByText('Shop 2')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(requests).toEqual([1, 2, 2]);
  } finally {
    globalThis.fetch = originalFetch;
    client.clear();
  }
});

test.each([
  ['en', 'Waiting for connection…'],
  ['fr', 'En attente de connexion…'],
])('resumes an offline catalog automatically in %s', async (locale, waiting) => {
  jest.mocked(deviceLocales).mockReturnValue([locale]);
  const originalFetch = globalThis.fetch;
  const transport = jest.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(createShopFetch(originalFetch));
  globalThis.fetch = transport;
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  const wasOnline = onlineManager.isOnline();
  onlineManager.setOnline(false);
  try {
    await render(<QueryClientProvider client={client}><ShopListScreen /></QueryClientProvider>);
    expect(screen.getByText(waiting)).toBeTruthy();
    expect(transport).not.toHaveBeenCalled();
    await act(async () => { onlineManager.setOnline(true); });
    await screen.findByText('Café Belleville');
    expect(screen.queryByText(waiting)).toBeNull();
    expect(transport).toHaveBeenCalledTimes(1);
  } finally {
    onlineManager.setOnline(wasOnline);
    globalThis.fetch = originalFetch;
    client.clear();
  }
});

test('clearing a matching filter reloads only the first unfiltered page', async () => {
  jest.mocked(deviceLocales).mockReturnValue(['en']);
  const originalFetch = globalThis.fetch;
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } } });
  const requests: string[] = [];
  let catalogName = 'Original catalog entry';
  globalThis.fetch = createShopFetch(originalFetch, url => {
    const term = url.searchParams.get('search') ?? '';
    const page = Number(url.searchParams.get('page'));
    requests.push(term + '/' + page);
    const name = term ? 'Matching shop' : page === 1 ? catalogName : 'Second page shop';
    const item = { id: term || String(page), name, address: 'Paris', openingHours: '9-5',
      coordinates: { latitude: 48, longitude: 2 } };
    return new Response(JSON.stringify({ items: [item], nextPage: !term && page === 1 ? 2 : null }));
  });
  try {
    await render(<QueryClientProvider client={client}><ShopListScreen /></QueryClientProvider>);
    const first = await screen.findByText(catalogName);
    await fireEvent(first, 'endReached', { distanceFromEnd: 0 });
    await screen.findByText('Second page shop');
    const input = screen.getByLabelText('Search shops by name');
    await fireEvent.changeText(input, 'Matching');
    await screen.findByText('Matching shop');
    catalogName = 'Updated catalog entry';
    await fireEvent.changeText(input, '');
    await screen.findByText(catalogName);
    expect(screen.queryByText('Matching shop')).toBeNull();
    expect(screen.queryByText('Second page shop')).toBeNull();
    expect(requests).toEqual(['/1', '/2', 'Matching/1', '/1']);
  } finally {
    globalThis.fetch = originalFetch;
    client.clear();
  }
});
