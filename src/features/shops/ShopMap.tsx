import { useMessages } from '../../i18n';
import MapView, { Marker } from 'react-native-maps';
import type { Shop } from './api/shops';

export default function ShopMap({ shop }: { shop: Shop }) {
  const messages = useMessages();
  return (
    <MapView style={{ height: 240 }} accessibilityLabel={messages.map.replace('{name}', () => shop.name)}
      initialRegion={{ ...shop.coordinates, latitudeDelta: 0.012, longitudeDelta: 0.012 }}>
      <Marker coordinate={shop.coordinates} title={shop.name} />
    </MapView>
  );
}
