import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, Text } from 'react-native';
import type { Shop } from './api/shops';

interface ShopRowProps {
  shop: Shop;
  detailPath?: '/shops/[id]' | '/favorites/[id]';
}

export const ShopRow = memo(function ShopRow({ shop, detailPath = '/shops/[id]' }: ShopRowProps) {
  return (
    <Pressable accessibilityRole="link" className="gap-1 border-b border-line py-4 active:bg-pressed focus:bg-pressed" onPress={() => router.push({ pathname: detailPath, params: { id: shop.id } })}>
      <Text className="text-label font-semibold text-ink">{shop.name}</Text>
      <Text className="text-body text-muted">{shop.address}</Text>
    </Pressable>
  );
});
