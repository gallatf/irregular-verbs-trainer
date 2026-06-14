import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'sf-symbols-typescript';
import { Tabs } from 'expo-router';
import { Text } from 'react-native';

import Colors from '@/constants/Colors';
import { useColorScheme } from '@/components/useColorScheme';
import { useClientOnlyValue } from '@/components/useClientOnlyValue';

function TabIcon({ symbol, emoji, color }: { symbol: SFSymbol; emoji: string; color: string }) {
  return (
    <SymbolView
      name={symbol}
      tintColor={color}
      size={28}
      fallback={<Text style={{ fontSize: 24, color }}>{emoji}</Text>}
    />
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme].tint,
        // Disable the static render of the header on web
        // to prevent a hydration error in React Navigation v6.
        headerShown: useClientOnlyValue(false, true),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Practice',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="rectangle.on.rectangle" emoji="🎓" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="two"
        options={{
          title: 'Report',
          tabBarIcon: ({ color }) => (
            <TabIcon symbol="chart.bar" emoji="📊" color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
