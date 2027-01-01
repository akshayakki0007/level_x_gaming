import { Image, StyleSheet, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';
import { Text } from './ui';

export function Brand({ size = 44, subtitle = 'ADMIN' }: { size?: number; subtitle?: string }) {
  return (
    <View style={s.row}>
      <Image source={require('../../assets/logo.png')} style={{ width: size, height: size, borderRadius: 10 }} />
      <View>
        <Text style={s.word}>
          LEVEL<Text style={[s.word, { color: colors.primaryLight }]}>X</Text>
        </Text>
        <Text variant="label">{subtitle}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  word: { fontFamily: fonts.headingBold, fontSize: 22, color: colors.text, letterSpacing: 1 },
});
