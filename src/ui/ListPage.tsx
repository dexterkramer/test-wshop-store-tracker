import type { PropsWithChildren } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import tokens from './tokens.json';

export function ScreenTitle({ children }: PropsWithChildren) {
  return <Text accessibilityRole="header" className="text-heading font-bold text-ink">{children}</Text>;
}

export function ListPage({ title, edges, children }: PropsWithChildren<{ title: string; edges: Edge[] }>) {
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: tokens.colors.canvas }}>
      <View className="w-full max-w-page flex-1 self-center px-gutter">
        <View className="mb-4 mt-6"><ScreenTitle>{title}</ScreenTitle></View>
        {children}
      </View>
    </SafeAreaView>
  );
}
