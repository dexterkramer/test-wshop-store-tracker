import { useLocalSearchParams } from 'expo-router';
import ShopDetailScreen from './ShopDetailScreen';

export default function ShopDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ShopDetailScreen key={id} id={id} />;
}
