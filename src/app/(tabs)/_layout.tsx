import tokens from '../../ui/tokens.json';
import { useMessages } from '../../i18n';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';

export default function TabLayout() {
  const messages = useMessages();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: tokens.colors.action }}>
      <Tabs.Screen name="(catalog)" options={{ title: messages.shops, tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>☰</Text> }} />
      <Tabs.Screen name="favorites" options={{ title: messages.favorites, tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>♥</Text> }} />
    </Tabs>
  );
}
