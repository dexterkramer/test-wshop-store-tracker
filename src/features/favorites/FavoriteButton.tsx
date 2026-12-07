import tokens from '../../ui/tokens.json';
import { useMessages } from '../../i18n';
import { Button, Text, View } from 'react-native';
import { useFavorites } from './favoritesStore';

export default function FavoriteButton({ id }: { id: string }) {
  const messages = useMessages();

  const status = useFavorites(state => state.status);
  const selected = useFavorites(state => state.ids.includes(id));
  const write = useFavorites(state => state.writes[id]);
  const refresh = useFavorites(state => state.refresh);

  const action = useFavorites(state =>
    selected ? state.removeFavorite : state.addFavorite
  );

  if (status === 'error') {
    return (
      <View>
        <Text accessibilityRole="alert">
          {messages.favoriteReadError}
        </Text>

        <Button
          title={messages.retry}
          onPress={refresh}
        />
      </View>
    );
  }

  return (
    <View>
      <Button
        color={tokens.colors.action}
        title={selected ? messages.remove : messages.add}
        onPress={() => action(id)}
      />

      {write === 'error' && (
        <Text accessibilityRole="alert">
          {messages.favoriteWriteError}
        </Text>
      )}
    </View>
  );
}