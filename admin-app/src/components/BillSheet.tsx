import { keepPreviousData, useQuery } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { api, ApiError, errorMessage } from '@/lib/api';
import { money } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';
import type { Adjustment, CreditRules, Customer, Invoice, InvoiceBody, PaymentMode } from '@/lib/types';
import { useDebounced } from '@/lib/useDebounced';
import { CustomerLookup } from './CustomerLookup';
import { Button, Card, Field, Row, Segmented, Sheet, SwitchRow, Text } from './ui';

const FLAT_RE = /^\d+(\.\d{1,2})?$/;

/** Bill sheet (spec Section 8): customer, credits, discount / increase, live totals, Mark as paid. */
export function BillSheet({
  visible, sessionIds, phone, name, onPhone, onName, onClose, onPaid, onStale,
}: {
  visible: boolean;
  sessionIds: number[];
  phone: string;
  name: string;
  onPhone: (v: string) => void;
  onName: (v: string) => void;
  onClose: () => void;
  onPaid: (invoice: Invoice) => void;
  /** Sessions were billed or changed elsewhere: refresh Billing. */
  onStale: () => void;
}) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [rules, setRules] = useState<CreditRules | null>(null);
  const [redeem, setRedeem] = useState(false);
  const [mode, setMode] = useState<'flat' | 'percent'>('flat');
  const [direction, setDirection] = useState<'discount' | 'increase'>('discount');
  const [valueText, setValueText] = useState('');
  const [onAccessories, setOnAccessories] = useState(true);
  const [paying, setPaying] = useState<PaymentMode | null>(null);

  // The parent mounts this sheet each time a bill is opened, so every bill starts fresh.
  const onCustomer = useCallback((c: Customer | null, r: CreditRules | null) => {
    setCustomer(c);
    if (r) setRules(r);
    setRedeem(false);
  }, []);

  const canRedeem = !!customer && !!rules && customer.credits >= rules.redeem_at;

  // The number in the box, or null while it isn't valid.
  const value = useMemo(() => {
    const v = valueText.trim();
    if (v === '') return 0;
    if (!FLAT_RE.test(v)) return null;
    const n = Number(v);
    if (mode === 'percent' ? n > 100 : n > 1000000) return null;
    return n;
  }, [valueText, mode]);
  const valueError = value === null ? (mode === 'percent' ? 'Enter a discount percentage between 0 and 100.' : 'Enter an amount like 50 or 20.50.') : undefined;

  const adjustment: Adjustment = {
    type: mode,
    value: mode === 'percent' ? value ?? 0 : (direction === 'discount' ? -1 : 1) * (value ?? 0),
    accessories: onAccessories,
  };
  const body: InvoiceBody = {
    session_ids: sessionIds,
    adjustment,
    redeem_credits: redeem && canRedeem,
    customer_name: name.trim() || null,
    customer_phone: phone.length === 10 ? phone : null,
  };
  // Debounce the JSON text, not the object: a new object each render would never settle.
  const bodyKey = useDebounced(JSON.stringify(body), 300);
  const debouncedBody = useMemo(() => JSON.parse(bodyKey) as InvoiceBody, [bodyKey]);

  const preview = useQuery({
    queryKey: ['invoice-preview', bodyKey],
    queryFn: ({ signal }) => api<{ invoice: Invoice }>('/admin/invoices/preview', { method: 'POST', body: debouncedBody, signal }),
    enabled: visible && sessionIds.length > 0 && value !== null,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 0,
  });
  const inv = preview.data?.invoice;
  const previewError = preview.error instanceof ApiError ? preview.error : null;

  useEffect(() => {
    if (previewError?.status === 422 && previewError.field('session_ids')) {
      Alert.alert('Billing changed', 'These sessions were billed or changed on another device.');
      onStale();
    }
  }, [previewError, onStale]);

  const pay = async (payment_mode: PaymentMode) => {
    if (value === null) return;
    if (phone && phone.length !== 10) {
      Alert.alert('Check the mobile number', 'Enter a 10-digit mobile number, or clear it.');
      return;
    }
    setPaying(payment_mode);
    try {
      const res = await api<{ invoice: Invoice }>('/admin/invoices', { method: 'POST', body: { ...body, payment_mode } });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onPaid(res.invoice);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422 && e.field('session_ids')) {
        Alert.alert('Billing changed', 'These sessions were billed or changed on another device.');
        onStale();
      } else {
        Alert.alert('Not paid', errorMessage(e));
      }
    } finally {
      setPaying(null);
    }
  };

  const creditsNote = (() => {
    if (!customer || !rules) return null;
    if (canRedeem) return null;
    const needed = rules.redeem_at - customer.credits - rules.per_visit;
    return needed > 0
      ? `Earns ${rules.per_visit} credits for this visit. ${needed} more needed to redeem.`
      : `Earns ${rules.per_visit} credits for this visit. Can redeem from the next visit.`;
  })();

  const redeemCredits = canRedeem && rules ? Math.min(rules.redeem_at, customer!.credits) : 0;
  const busy = !!paying;
  // Only pay once the total on screen is for exactly what will be sent.
  const ready = !!inv && value !== null && !preview.isFetching && !previewError && bodyKey === JSON.stringify(body);

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      full
      title={`Bill ${sessionIds.length} session${sessionIds.length === 1 ? '' : 's'}`}
      footer={
        <>
          <View style={s.totalRow}>
            <Text variant="label">Total</Text>
            <Text style={s.total}>{inv ? money(inv.total) : '…'}</Text>
          </View>
          <Text variant="dim" style={{ textAlign: 'center' }}>Mark as paid by</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['cash', 'upi', 'card'] as const).map((m) => (
              <Button key={m} title={m === 'upi' ? 'UPI' : m === 'card' ? 'Card' : 'Cash'} kind="success"
                icon={m === 'cash' ? 'cash-outline' : m === 'upi' ? 'phone-portrait-outline' : 'card-outline'}
                style={{ flex: 1 }} loading={paying === m} disabled={!ready || busy} onPress={() => pay(m)} />
            ))}
          </View>
        </>
      }
    >
      <Text variant="label">Customer</Text>
      <CustomerLookup
        phone={phone}
        name={name}
        onPhone={onPhone}
        onName={onName}
        onCustomer={onCustomer}
        phoneError={previewError?.field('customer_phone')}
        nameError={previewError?.field('customer_name')}
      />

      {customer && (
        <Card style={{ gap: 8, backgroundColor: colors.card2 }}>
          <View style={s.stats}>
            <Stat label="Visits" value={String(customer.visits)} />
            <Stat label="Spent" value={money(customer.spent)} />
            <Stat label="Credits" value={String(customer.credits)} gold />
            <Stat label="Credit limit" value={customer.credit_limit ? money(customer.credit_limit) : 'No limit'} />
          </View>
          {creditsNote && <Text variant="muted">{creditsNote}</Text>}
          {canRedeem && rules && (
            <SwitchRow
              label={`Redeem ${redeemCredits} credits (${money(redeemCredits * rules.rupees)} off)`}
              value={redeem}
              onChange={setRedeem}
              hint="Never more than the bill needs."
            />
          )}
          {previewError?.field('redeem_credits') ? <Text style={{ color: colors.red }}>{previewError.field('redeem_credits')}</Text> : null}
          {customer.winback_offer && (
            <Text style={{ color: colors.green }}>
              Win Back offer: +{customer.winback_offer.bonus_credits} bonus credits when this bill is paid.
            </Text>
          )}
        </Card>
      )}

      <Text variant="label">Discount / price increase</Text>
      <Segmented
        options={[{ value: 'flat', label: '₹' }, { value: 'percent', label: '%' }]}
        value={mode}
        onChange={(m) => { setMode(m); if (m === 'percent') setDirection('discount'); }}
      />
      {mode === 'flat' && (
        <Segmented
          options={[{ value: 'discount', label: 'Discount' }, { value: 'increase', label: 'Increase' }]}
          value={direction}
          onChange={setDirection}
        />
      )}
      <Field
        value={valueText}
        onChangeText={(t) => setValueText(t.replace(/[^\d.]/g, ''))}
        keyboardType="decimal-pad"
        placeholder={mode === 'percent' ? '% off, e.g. 10' : direction === 'discount' ? '₹ off, e.g. 50' : '₹ more, e.g. 20'}
        error={valueError ?? previewError?.field('adjustment.value')}
      />
      <SwitchRow label="Also on accessories" value={onAccessories} onChange={setOnAccessories} />

      <Card style={{ gap: 8 }}>
        {inv ? (
          <>
            <Row label="Gaming" value={money(inv.gaming_total)} />
            <Row label="Accessories" value={money(inv.accessories_total)} />
            <Row label="Subtotal" value={money(inv.subtotal)} />
            {inv.adjustment !== 0 && (
              <Row label={inv.adjustment < 0 ? 'Discount' : 'Increase'} value={`${inv.adjustment > 0 ? '+' : ''}${money(inv.adjustment)}`}
                color={inv.adjustment < 0 ? colors.green : colors.amber} />
            )}
            {inv.credit_discount > 0 && <Row label={`Credits redeemed (${inv.credits_redeemed})`} value={money(-inv.credit_discount)} color={colors.green} />}
            <View style={{ height: 1, backgroundColor: colors.line }} />
            <Row label="Total" value={money(inv.total)} strong color={colors.gold} />
          </>
        ) : previewError && previewError.status !== 422 ? (
          <Text style={{ color: colors.red }}>{errorMessage(previewError)}</Text>
        ) : (
          <Text variant="dim">Working out the bill…</Text>
        )}
      </Card>
    </Sheet>
  );
}

function Stat({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <View style={{ minWidth: '45%', flexGrow: 1 }}>
      <Text variant="label">{label}</Text>
      <Text style={[{ fontFamily: fonts.bodyBold }, gold && { color: colors.gold }]}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  total: { fontFamily: fonts.headingBold, fontSize: 26, color: colors.gold, fontVariant: ['tabular-nums'] },
});
