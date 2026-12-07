import { Stack } from 'expo-router';
import { useMessages } from '../i18n';

export default function ShopStack() {
  const messages = useMessages();
  return (
    <Stack screenOptions={{ title: messages.details }}>
      <Stack.Screen name="index" options={{ title: messages.appName }} />
    </Stack>
  );
}
