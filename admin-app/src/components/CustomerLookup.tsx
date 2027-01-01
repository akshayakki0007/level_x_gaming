import { useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { digitsOnly } from '@/lib/format';
import { useCustomerLookup } from '@/lib/queries';
import { colors, radius } from '@/lib/theme';
import type { CreditRules, Customer } from '@/lib/types';
import { useDebounced } from '@/lib/useDebounced';
import { Field, Text } from './ui';

/**
 * Phone + name with the customer lookup (spec Section 7): from 3 digits, matches whose phone starts with them;
 * at 10 digits, "Found: …" (fills the name) or "New customer: add a name to save them".
 */
export function CustomerLookup({
  phone, name, onPhone, onName, onCustomer, phoneError, nameError,
}: {
  phone: string;
  name: string;
  onPhone: (v: string) => void;
  onName: (v: string) => void;
  onCustomer?: (c: Customer | null, rules: CreditRules | null) => void;
  phoneError?: string;
  nameError?: string;
}) {
  const debounced = useDebounced(phone, 250);
  const lookup = useCustomerLookup(debounced.length >= 3 ? debounced : '');
  const matches = useMemo(
    () => (lookup.data?.customers ?? []).filter((c) => c.phone.startsWith(debounced)),
    [lookup.data, debounced],
  );
  const complete = phone.length === 10 && debounced === phone;
  const found = complete ? matches.find((c) => c.phone === phone) ?? null : null;
  const settled = complete && !lookup.isFetching && !!lookup.data;

  // Fill the name once when a customer is found, if it's empty.
  const filledFor = useRef<number | null>(null);
  useEffect(() => {
    if (found && filledFor.current !== found.id) {
      filledFor.current = found.id;
      if (!name.trim()) onName(found.name);
    }
    if (!found) filledFor.current = null;
  }, [found, name, onName]);

  const rules = lookup.data?.credit_rules ?? null;
  const foundId = found?.id ?? null;
  const foundKey = found ? `${found.id}:${found.credits}:${found.winback_offer?.id ?? ''}` : '';
  useEffect(() => {
    onCustomer?.(found, rules);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foundId, foundKey, rules]);

  const suggestions = phone.length >= 3 && phone.length < 10 && debounced === phone ? matches : [];

  return (
    <View style={{ gap: 10 }}>
      <Field
        label="Customer mobile"
        value={phone}
        onChangeText={(t) => onPhone(digitsOnly(t))}
        keyboardType="number-pad"
        placeholder="10-digit number"
        maxLength={10}
        error={phoneError}
      />
      {suggestions.length > 0 && (
        <View style={s.list}>
          {suggestions.map((c) => (
            <Pressable key={c.id} style={s.item} onPress={() => { onPhone(c.phone); onName(c.name); }}>
              <Text numberOfLines={1} style={{ flex: 1 }}>{c.name}</Text>
              <Text variant="muted">{c.phone}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {settled && found && (
        <Text style={{ color: colors.green }}>
          Found: {found.name} · {found.visits} visit{found.visits === 1 ? '' : 's'} · {found.credits} credits
        </Text>
      )}
      {settled && !found && <Text style={{ color: colors.primaryLight }}>New customer: add a name to save them</Text>}
      <Field label="Customer name" value={name} onChangeText={onName} maxLength={100} autoCapitalize="words" error={nameError} />
    </View>
  );
}

const s = StyleSheet.create({
  list: { backgroundColor: colors.card2, borderRadius: radius.input, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  item: { flexDirection: 'row', gap: 10, paddingHorizontal: 12, minHeight: 44, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
