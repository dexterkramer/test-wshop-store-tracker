import { WaitingForConnection } from '../../ui/WaitingForConnection';
import { errorMessageKey } from '../../api/client';
import { useLanguage, useMessages } from '../../i18n';
import { useQuery } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Button,
  FlatList,
  Text,
  View,
} from 'react-native';
import { ListPage } from '../../ui/ListPage';
import { shopDetailQuery, ShopApiError, ShopRow } from '../shops';
import { useFavorites } from './favoritesStore';
import FavoriteButton from './FavoriteButton';

function FavoriteRow({ id }: { id: string }) {
  const language = useLanguage();
  const messages = useMessages();
  const shop = useQuery(shopDetailQuery(id, language));

  if (shop.data) {
    return (
      <ShopRow
        shop={shop.data}
        detailPath="/favorites/[id]"
      />
    );
  }

  if (shop.isPaused) {
    return <WaitingForConnection />;
  }

  if (shop.isPending) {
    return (
      <ActivityIndicator
        accessibilityLabel={messages.loadingShop}
      />
    );
  }

  if (shop.error instanceof ShopApiError && shop.error.status === 404) {
    return (
      <View>
        <Text>{messages.unavailable}</Text>
        <FavoriteButton id={id} />
      </View>
    );
  }

  return (
    <View>
      <Text accessibilityRole="alert">
        {messages[errorMessageKey(shop.error)]}
      </Text>

      <Button
        title={messages.retry}
        onPress={() => void shop.refetch()}
      />
    </View>
  );
}

const renderFavorite = ({ item }: { item: string }) => (
  <FavoriteRow id={item} />
);

const keyExtractor = (id: string) => id;

export default function FavoritesScreen() {
  const messages = useMessages();

  const ids = useFavorites(state => state.ids);
  const status = useFavorites(state => state.status);
  const refresh = useFavorites(state => state.refresh);

  return (
    <ListPage
      edges={['left', 'right']}
      title={messages.favorites}
    >
      {status === 'error' ? (
        <View>
          <Text accessibilityRole="alert">
            {messages.favoriteReadError}
          </Text>

          <Button
            title={messages.retry}
            onPress={refresh}
          />
        </View>
      ) : (
        <FlatList
          data={ids}
          keyExtractor={keyExtractor}
          renderItem={renderFavorite}
          ListEmptyComponent={
            <Text>{messages.emptyFavorites}</Text>
          }
        />
      )}
    </ListPage>
  );
}