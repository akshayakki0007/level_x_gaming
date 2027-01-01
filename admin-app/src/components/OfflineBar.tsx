import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReachable } from '@/lib/connection';
import { colors, fonts } from '@/lib/theme';
import { Text } from './ui';

/** Red bar while the café server can't be reached. The last data stays on screen; queries retry on their own. */
export function OfflineBar() {
  const reachable = useReachable();
  const insets = useSafeAreaInsets();
  if (reachable) return null;
  return (
    <View style={[s.bar, { paddingTop: insets.top + 6 }]} accessibilityRole="alert">
      <Ionicons name="cloud-offline-outline" size={16} color="#fff" />
      <Text style={s.text}>{"Can't reach the café server"}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100, backgroundColor: colors.red, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 6 },
  text: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 13 },
});
