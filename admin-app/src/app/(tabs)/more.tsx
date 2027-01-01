import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { confirm } from '@/components/Confirm';
import { Screen } from '@/components/Screen';
import { Button, Card, SwitchRow, Text } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { usePref } from '@/lib/prefs';
import { colors } from '@/lib/theme';

export default function More() {
  const { user, logout } = useAuth();
  const [keepAwake, setKeepAwake] = usePref('keepAwake');

  const onLogout = async () => {
    if (await confirm({ title: 'Log out?', message: 'You will need the admin email and password to log in again.', confirmLabel: 'Log out' })) {
      await logout();
    }
  };

  return (
    <Screen title="More">
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
        <Card style={s.user}>
          <View style={s.avatar}>
            <Ionicons name="person" size={22} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="heading">{user?.name}</Text>
            <Text variant="muted">{user?.email}</Text>
          </View>
        </Card>

        <Text variant="label">Settings</Text>
        <Card>
          <SwitchRow
            label="Keep screen on"
            hint="While the Stations screen is open, so a counter phone or tablet stays on."
            value={keepAwake}
            onChange={setKeepAwake}
          />
        </Card>

        <Text variant="label">Coming in the next updates</Text>
        <Card style={{ gap: 6 }}>
          <Text variant="muted">Win Back, Shop Setup (Rate Card, stations, snacks, QR codes), Game List and the default credit limit.</Text>
          <Text variant="dim">Use the web admin panel for these for now.</Text>
        </Card>

        <Button title="Log out" icon="log-out-outline" kind="secondary" onPress={onLogout} />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  user: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
