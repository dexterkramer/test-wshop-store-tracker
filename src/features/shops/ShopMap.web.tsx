import { useMessages } from '../../i18n';
import type { Shop } from './api/shops';

export default function ShopMap({ shop }: { shop: Shop }) {
  const messages = useMessages();
  const { latitude, longitude } = shop.coordinates;
  const bbox = [longitude - 0.008, latitude - 0.004, longitude + 0.008, latitude + 0.004];
  const params = new URLSearchParams({ bbox: bbox.join(','), layer: 'mapnik', marker: [latitude, longitude].join(',') });
  return <iframe title={messages.map.replace('{name}', () => shop.name)} src={`https://www.openstreetmap.org/export/embed.html?${params}`}
    style={{ width: '100%', height: 240, border: 0 }} />;
}
