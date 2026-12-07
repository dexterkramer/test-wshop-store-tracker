import { Text } from 'react-native';
import { useMessages } from '../i18n';

export function WaitingForConnection() {
  const messages = useMessages();
  return <Text accessibilityLiveRegion="polite">{messages.waitingForConnection}</Text>;
}
