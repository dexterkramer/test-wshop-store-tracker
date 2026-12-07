import '../../global.css';
import { LanguageProvider, useMessages } from '../i18n';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { AppState, Button, Text, View } from 'react-native';
import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFavorites } from '../features/favorites/favoritesStore';
import { FeedbackBanner } from '../feedback/FeedbackBanner';
import { notifyQueryError } from '../feedback/feedback';
import { useEffect, useRef } from 'react';
import { reportError, reportQueryError } from '../monitoring/errors';

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError(error, query) {
      reportQueryError(error, query.queryKey);
      notifyQueryError(error);
    },
  }),
});

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const messages = useMessages();
  const reported = useRef<Error | null>(null);
  useEffect(() => {
    if (reported.current === error) return;
    reported.current = error;
    reportError('screen.render', error);
  }, [error]);
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
      <Text accessibilityRole="alert">{messages.screenError}</Text>
      <Button title={messages.retry} onPress={() => void retry()} />
    </View>
  );
}

export default function RootLayout() {
  return <LanguageProvider><RootStack /></LanguageProvider>;
}

function RootStack() {
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void useFavorites.getState().refresh();
    });
    return () => subscription.remove();
  }, []);
  const messages = useMessages();
  return (
    <QueryClientProvider client={queryClient}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: messages.appName }} />
      </Stack>
      <FeedbackBanner />
    </QueryClientProvider>
  );
}
