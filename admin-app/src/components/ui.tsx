import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Switch as RNSwitch, Text as RNText, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, radius, TOUCH } from '@/lib/theme';
import { ConfirmHost } from './Confirm';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type Variant = 'body' | 'muted' | 'dim' | 'heading' | 'title' | 'label';

export function Text({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <RNText {...rest} style={[styles[variant], style]} />;
}

type ButtonKind = 'primary' | 'secondary' | 'danger' | 'success' | 'ghost' | 'amber';

export function Button({
  title, onPress, kind = 'primary', icon, disabled, loading, style, small, iconOnly,
}: {
  title: string;
  onPress?: () => void;
  kind?: ButtonKind;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  small?: boolean;
  /** Show just the icon; the title is still read out by screen readers. */
  iconOnly?: boolean;
}) {
  const bg: Record<ButtonKind, string> = {
    primary: colors.primary, secondary: colors.card2, danger: colors.red, success: colors.greenDark,
    ghost: 'transparent', amber: colors.amber,
  };
  const fg = kind === 'amber' ? '#1a1300' : kind === 'ghost' ? colors.primaryLight : '#fff';
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!off }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        { backgroundColor: bg[kind], opacity: off ? 0.5 : pressed ? 0.8 : 1 },
        kind === 'secondary' && { borderWidth: 1, borderColor: colors.line },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={iconOnly ? 22 : small ? 16 : 18} color={fg} />}
          {!iconOnly && <RNText style={[styles.buttonText, small && { fontSize: 14 }, { color: fg }]} numberOfLines={1}>
            {title}
          </RNText>}
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.muted }: { icon: IconName; onPress: () => void; label: string; color?: string }) {
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress} hitSlop={6}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  );
}

export function Card({ children, style, onPress }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void }) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && { opacity: 0.85 }]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.pill, { borderColor: color + '66', backgroundColor: color + '22' }]}>
      <RNText style={[styles.pillText, { color }]}>{label.toUpperCase()}</RNText>
    </View>
  );
}

export function Field({
  label, error, hint, style, inputStyle, ...rest
}: TextInputProps & { label?: string; error?: string; hint?: string; style?: StyleProp<ViewStyle>; inputStyle?: StyleProp<TextStyle> }) {
  return (
    <View style={[{ gap: 6 }, style]}>
      {label ? <Text variant="label">{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.dim}
        selectionColor={colors.primaryLight}
        {...rest}
        style={[styles.input, error ? { borderColor: colors.red } : null, inputStyle]}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text variant="dim">{hint}</Text> : null}
    </View>
  );
}

export function SwitchRow({ label, value, onChange, hint, disabled }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return (
    <View style={styles.switchRow}>
      <View style={{ flex: 1 }}>
        <Text>{label}</Text>
        {hint ? <Text variant="dim">{hint}</Text> : null}
      </View>
      <RNSwitch
        value={value}
        onValueChange={onChange}
        disabled={disabled}
        trackColor={{ true: colors.primary, false: colors.card2 }}
        thumbColor="#fff"
      />
    </View>
  );
}

/** Two or more mutually exclusive choices. */
export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="button" accessibilityState={{ selected: active }}
            style={[styles.segment, active && { backgroundColor: colors.primary }]}>
            <RNText style={[styles.segmentText, active && { color: '#fff' }]}>{o.label}</RNText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label?: string }) {
  return (
    <View style={styles.stepper}>
      <Pressable accessibilityLabel={`Less ${label ?? ''}`} onPress={() => onChange(Math.max(min, value - 1))} disabled={value <= min}
        style={[styles.stepBtn, value <= min && { opacity: 0.35 }]}>
        <Ionicons name="remove" size={20} color="#fff" />
      </Pressable>
      <RNText style={styles.stepValue}>{value}</RNText>
      <Pressable accessibilityLabel={`More ${label ?? ''}`} onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max}
        style={[styles.stepBtn, value >= max && { opacity: 0.35 }]}>
        <Ionicons name="add" size={20} color="#fff" />
      </Pressable>
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!active }}
      style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      <RNText style={[styles.chipText, active && { color: '#fff' }]}>{label}</RNText>
    </Pressable>
  );
}

/** Bottom sheet. Android back closes it (Modal onRequestClose). */
export function Sheet({
  visible, onClose, title, children, footer, full,
}: { visible: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode; full?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} onRequestClose={onClose} animationType="slide" transparent statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
        <View style={[styles.sheet, full && { height: '92%' }, { paddingBottom: insets.bottom + 12 }]}>
          <View style={styles.sheetHeader}>
            <Text variant="title" style={{ flex: 1 }} numberOfLines={1}>{title}</Text>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </View>
          <ScrollView style={full ? { flex: 1 } : undefined} contentContainerStyle={{ padding: 16, gap: 14 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
          {footer ? <View style={styles.sheetFooter}>{footer}</View> : null}
        </View>
        {visible && <ConfirmHost inline />}
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function Skeleton({ height = 120, style }: { height?: number; style?: StyleProp<ViewStyle> }) {
  const [pulse] = useState(() => new Animated.Value(0.4));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 0.9, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.4, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={[{ height, borderRadius: radius.card, backgroundColor: colors.card, opacity: pulse }, style]} />;
}

export function EmptyState({ icon, title, message, action }: { icon: IconName; title: string; message?: string; action?: ReactNode }) {
  return (
    <View style={styles.state}>
      <Ionicons name={icon} size={44} color={colors.dim} />
      <Text variant="heading" style={{ textAlign: 'center' }}>{title}</Text>
      {message ? <Text variant="muted" style={{ textAlign: 'center' }}>{message}</Text> : null}
      {action}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.state}>
      <Ionicons name="warning-outline" size={44} color={colors.red} />
      <Text style={{ textAlign: 'center' }}>{message}</Text>
      <Button title="Retry" icon="refresh" onPress={onRetry} kind="secondary" />
    </View>
  );
}

export function Row({ label, value, strong, color }: { label: string; value: string; strong?: boolean; color?: string }) {
  return (
    <View style={styles.row}>
      <Text variant={strong ? 'body' : 'muted'} style={strong ? { fontFamily: fonts.bodyBold } : undefined}>{label}</Text>
      <Text style={[{ fontVariant: ['tabular-nums'] }, strong && { fontFamily: fonts.headingBold, fontSize: 18 }, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  body: { color: colors.text, fontFamily: fonts.body, fontSize: 15 },
  muted: { color: colors.muted, fontFamily: fonts.body, fontSize: 14 },
  dim: { color: colors.dim, fontFamily: fonts.body, fontSize: 13 },
  heading: { color: colors.text, fontFamily: fonts.heading, fontSize: 18 },
  title: { color: colors.text, fontFamily: fonts.headingBold, fontSize: 22 },
  label: { color: colors.dim, fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.4, textTransform: 'uppercase' },
  error: { color: colors.red, fontFamily: fonts.body, fontSize: 13 },
  button: {
    minHeight: TOUCH, borderRadius: radius.input, paddingHorizontal: 16, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 8,
  },
  buttonSmall: { minHeight: 38, paddingHorizontal: 12 },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 15 },
  iconButton: { width: TOUCH, height: TOUCH, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: 14 },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, alignSelf: 'flex-start' },
  pillText: { fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 1 },
  input: {
    minHeight: TOUCH, backgroundColor: colors.card2, borderRadius: radius.input, borderWidth: 1, borderColor: colors.line,
    paddingHorizontal: 12, color: colors.text, fontFamily: fonts.body, fontSize: 16,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: TOUCH },
  segmented: { flexDirection: 'row', backgroundColor: colors.card2, borderRadius: radius.input, padding: 3, borderWidth: 1, borderColor: colors.line },
  segment: { flex: 1, minHeight: 38, borderRadius: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  segmentText: { color: colors.muted, fontFamily: fonts.bodyBold, fontSize: 14 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepBtn: { width: TOUCH, height: TOUCH, borderRadius: radius.input, backgroundColor: colors.card2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line },
  stepValue: { minWidth: 36, textAlign: 'center', color: colors.text, fontFamily: fonts.headingBold, fontSize: 18, fontVariant: ['tabular-nums'] },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, justifyContent: 'center' },
  chipText: { color: colors.muted, fontFamily: fonts.bodyMedium, fontSize: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { backgroundColor: colors.bg2, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '92%', borderTopWidth: 1, borderColor: colors.line },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4, paddingTop: 8, borderBottomWidth: 1, borderColor: colors.line },
  sheetFooter: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderColor: colors.line, gap: 10 },
  state: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
});
