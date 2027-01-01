import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useBilling } from '@/lib/queries';
import { colors, fonts } from '@/lib/theme';
import type { IconName } from '@/components/ui';

function icon(name: IconName) {
  return function TabIcon({ color, size }: { color: unknown; size: number }) {
    return <Ionicons name={name} color={color as string} size={size} />;
  };
}

export default function TabsLayout() {
  // Badge: sessions waiting to be billed, refreshed every 30 s (Billing polls faster while open).
  const billing = useBilling(30000);
  const waiting = billing.data?.sessions.length ?? 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryLight,
        tabBarInactiveTintColor: colors.dim,
        tabBarStyle: { backgroundColor: colors.bg2, borderTopColor: colors.line },
        tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 11 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Stations', tabBarIcon: icon('game-controller-outline') }} />
      <Tabs.Screen
        name="billing"
        options={{
          title: 'Billing',
          tabBarIcon: icon('receipt-outline'),
          tabBarBadge: waiting > 0 ? waiting : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.gold, color: '#1a1300', fontFamily: fonts.bodyBold },
        }}
      />
      <Tabs.Screen name="customers" options={{ title: 'Customers', tabBarIcon: icon('people-outline') }} />
      <Tabs.Screen name="reports" options={{ title: 'Reports', tabBarIcon: icon('bar-chart-outline') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('ellipsis-horizontal-circle-outline') }} />
    </Tabs>
  );
}
