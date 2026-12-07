import { WaitingForConnection } from '../../ui/WaitingForConnection';
import { ScreenTitle } from '../../ui/ListPage';
import tokens from '../../ui/tokens.json';
import { errorMessageKey } from '../../api/client';
import { useLanguage, useMessages } from '../../i18n';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, Button, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import FavoriteButton from '../favorites/FavoriteButton';
import { ShopApiError } from './api/shops';
import { shopDetailQuery } from './api/shopDetailQuery';
import ShopMap from './ShopMap';

export default function ShopDetailScreen({ id }: { id: string }) {
  const language = useLanguage();
  const messages = useMessages();
  const query = useQuery(shopDetailQuery(id, language));
  const shop = query.data;
  const missing = query.error instanceof ShopApiError && query.error.status === 404;
  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: tokens.colors.canvas }}>
      <ScrollView contentContainerClassName="w-full max-w-page self-center gap-gutter p-gutter">
        {query.isPaused && !shop ? <WaitingForConnection /> : query.isPending ? <ActivityIndicator accessibilityLabel={messages.loadingShop} /> : shop ? (
          <>
            <ScreenTitle>{shop.name}</ScreenTitle>
            <View><Text className="mb-1 text-label font-semibold text-ink">{messages.address}</Text><Text className="text-body text-muted">{shop.address}</Text></View>
            <ShopMap shop={shop} />
            <View><Text className="mb-1 text-label font-semibold text-ink">{messages.hours}</Text><Text className="text-body text-muted">{shop.openingHours}</Text></View>
            <FavoriteButton id={id} />
          </>
        ) : (
          <>
            <Text accessibilityRole="alert">{messages[errorMessageKey(query.error)]}</Text>
            {!missing && <Button title={messages.retry} onPress={() => void query.refetch()} />}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
