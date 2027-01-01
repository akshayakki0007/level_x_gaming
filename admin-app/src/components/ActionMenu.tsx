import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet } from 'react-native';
import { colors } from '@/lib/theme';
import { Sheet, Text, type IconName } from './ui';

export type MenuItem = { label: string; icon: IconName; onPress: () => void; danger?: boolean; hint?: string };

/** The ⋯ menu for a row, as a small sheet. */
export function ActionMenu({ title, items, visible, onClose }: { title: string; items: MenuItem[]; visible: boolean; onClose: () => void }) {
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      {items.map((it) => (
        <Pressable key={it.label} style={({ pressed }) => [s.item, pressed && { opacity: 0.7 }]}
          onPress={() => { onClose(); it.onPress(); }}>
          <Ionicons name={it.icon} size={22} color={it.danger ? colors.red : colors.primaryLight} />
          <Text style={[{ flex: 1 }, it.danger && { color: colors.red }]}>
            {it.label}
            {it.hint ? <Text variant="dim">{`\n${it.hint}`}</Text> : null}
          </Text>
        </Pressable>
      ))}
    </Sheet>
  );
}

const s = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingVertical: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
