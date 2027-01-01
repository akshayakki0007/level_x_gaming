import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/lib/theme';
import { Text } from './ui';

/** A tab screen: dark background, title bar, safe area at the top. */
export function Screen({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={s.header}>
        <Text variant="title" style={{ flex: 1 }}>{title}</Text>
        {right}
      </View>
      {children}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.bg2, borderBottomWidth: 1, borderColor: colors.line, minHeight: 56 },
});
