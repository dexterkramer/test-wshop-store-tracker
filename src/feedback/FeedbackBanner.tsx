import tokens from '../ui/tokens.json';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMessages } from '../i18n';
import { useFeedback } from './feedback';

export function FeedbackBanner() {
  const notice = useFeedback(state => state.notice);
  const messages = useMessages();
  const { top } = useSafeAreaInsets();
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => {
      if (useFeedback.getState().notice === notice) useFeedback.setState({ notice: null });
    }, notice.kind === 'error' ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  if (!notice) return null;
  return (
    <View style={[styles.banner, { top: top + 8, backgroundColor: notice.kind === 'error' ? tokens.colors.danger : tokens.colors.action }]}>
      <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.message}>{messages[notice.key]}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={messages.dismiss} style={styles.dismiss}
        onPress={() => useFeedback.setState({ notice: null })}><Text style={styles.cross}>×</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', alignSelf: 'center', width: '92%', maxWidth: 620, zIndex: 10, paddingLeft: 16, borderRadius: 8, flexDirection: 'row', alignItems: 'center' },
  message: { flex: 1, color: 'white', paddingVertical: 12, fontSize: 16 },
  dismiss: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  cross: { color: 'white', fontSize: 24 },
});
