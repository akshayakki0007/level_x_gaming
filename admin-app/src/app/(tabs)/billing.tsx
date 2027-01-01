import { Ionicons } from '@expo/vector-icons';
import { useQueryClient } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { ActionMenu } from '@/components/ActionMenu';
import { BillSheet } from '@/components/BillSheet';
import { confirm } from '@/components/Confirm';
import { EditChargeSheet } from '@/components/EditChargeSheet';
import { InvoiceSheet } from '@/components/InvoiceSheet';
import { Screen } from '@/components/Screen';
import { Button, Card, EmptyState, ErrorState, IconButton, Skeleton, Text } from '@/components/ui';
import { api, ApiError, errorMessage } from '@/lib/api';
import { duration, hms, money, shopTime } from '@/lib/format';
import { usePref } from '@/lib/prefs';
import { keys, useBilling } from '@/lib/queries';
import { colors, fonts, tabular } from '@/lib/theme';
import type { BillingResponse, Invoice, PendingSession } from '@/lib/types';

export default function Billing() {
  const focused = useIsFocused();
  const qc = useQueryClient();
  const query = useBilling(focused ? 5000 : 30000);
  const [hideRevenue, setHideRevenue] = usePref('hideRevenue');

  const [picked, setSelected] = useState<number[]>([]);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [billOpen, setBillOpen] = useState(false);
  const [paid, setPaid] = useState<Invoice | null>(null);
  const [menuFor, setMenuFor] = useState<PendingSession | null>(null);
  const [editFor, setEditFor] = useState<PendingSession | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | undefined>();
  const [pulling, setPulling] = useState(false);

  const sessions = useMemo(() => query.data?.sessions ?? [], [query.data]);

  // Only sessions still waiting count as selected (others were billed, reset or continued elsewhere).
  const selected = useMemo(() => {
    if (!query.data) return picked;
    const ids = new Set(sessions.map((s) => s.id));
    return picked.filter((id) => ids.has(id));
  }, [picked, sessions, query.data]);

  const chosen = sessions.filter((s) => selected.includes(s.id));
  const chosenTotal = chosen.reduce((sum, s) => sum + s.amount, 0);

  const toggle = (s: PendingSession) => {
    const on = !selected.includes(s.id);
    setSelected((sel) => (on ? [...sel, s.id] : sel.filter((id) => id !== s.id)));
    // A session with a customer fills the bill's customer fields when they're empty.
    if (on && !phone && !name && (s.customer_phone || s.customer_name)) {
      setPhone(s.customer_phone ?? '');
      setName(s.customer_name ?? '');
    }
  };

  const refresh = useCallback(() => qc.invalidateQueries({ queryKey: keys.billing }), [qc]);

  const onStale = useCallback(() => {
    setBillOpen(false);
    setSelected([]);
    refresh();
  }, [refresh]);

  const done = () => {
    setPaid(null);
    setSelected([]);
    setPhone('');
    setName('');
    refresh();
  };

  const continueSession = async (s: PendingSession) => {
    try {
      await api(`/admin/billing/${s.id}/continue`, { method: 'POST' });
      refresh();
      qc.invalidateQueries({ queryKey: keys.stations });
    } catch (e) {
      Alert.alert('Not continued', errorMessage(e));
      refresh();
    }
  };

  const resetSession = async (s: PendingSession) => {
    const ok = await confirm({
      title: `Reset ${s.station}?`,
      message: `${hms(s.played_seconds)} of play (${money(s.amount)}) will be thrown away and not billed.`,
      confirmLabel: 'Reset',
      destructive: true,
    });
    if (!ok) return;
    try {
      await api(`/admin/billing/${s.id}`, { method: 'DELETE' });
    } catch (e) {
      Alert.alert('Not reset', errorMessage(e));
    }
    refresh();
  };

  const saveCharge = async (amount: number) => {
    if (!editFor) return;
    setEditSaving(true);
    setEditError(undefined);
    try {
      const res = await api<{ session: PendingSession }>(`/admin/billing/${editFor.id}`, { method: 'PATCH', body: { play_amount: amount } });
      qc.setQueryData<BillingResponse>(keys.billing, (old) =>
        old ? { ...old, sessions: old.sessions.map((x) => (x.id === res.session.id ? res.session : x)) } : old);
      setEditFor(null);
    } catch (e) {
      if (e instanceof ApiError && e.field('play_amount')) setEditError(e.field('play_amount'));
      else {
        Alert.alert('Not saved', errorMessage(e));
        setEditFor(null);
        refresh();
      }
    } finally {
      setEditSaving(false);
    }
  };

  const revenue = (
    <Pressable onPress={() => setHideRevenue(!hideRevenue)} accessibilityRole="button" accessibilityLabel={hideRevenue ? 'Show today’s revenue' : 'Hide today’s revenue'} style={s.revenue}>
      <Text variant="label">Today</Text>
      <Text style={s.revenueValue}>{hideRevenue ? '₹ ••••' : money(query.data?.revenue_today ?? 0)}</Text>
      <Ionicons name={hideRevenue ? 'eye-off-outline' : 'eye-outline'} size={16} color={colors.dim} />
    </Pressable>
  );

  let body;
  if (query.isPending) {
    body = <View style={{ padding: 16, gap: 12 }}>{[0, 1, 2].map((i) => <Skeleton key={i} height={110} />)}</View>;
  } else if (query.isError && !query.data) {
    body = <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />;
  } else {
    body = (
      <FlatList
        data={sessions}
        keyExtractor={(x) => String(x.id)}
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: selected.length ? 110 : 24, flexGrow: 1 }}
        refreshControl={<RefreshControl refreshing={pulling} tintColor={colors.primaryLight} colors={[colors.primary]}
          onRefresh={async () => { setPulling(true); await query.refetch(); setPulling(false); }} />}
        ListEmptyComponent={<EmptyState icon="checkmark-done-outline" title="Nothing to bill" message="Finished sessions show here until they're paid." />}
        renderItem={({ item }) => {
          const on = selected.includes(item.id);
          return (
            <Card onPress={() => toggle(item)} style={[s.row, on && { borderColor: colors.primary, backgroundColor: colors.card2 }]}>
              <Ionicons name={on ? 'checkbox' : 'square-outline'} size={26} color={on ? colors.primaryLight : colors.dim} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                  <Text variant="heading" numberOfLines={1} style={{ flexShrink: 1 }}>{item.station}</Text>
                  <Text variant="dim">{item.type_name}</Text>
                </View>
                {item.game_name ? <Text variant="muted" numberOfLines={1}>{item.game_name}</Text> : null}
                <Text variant="muted">
                  {shopTime(item.started_at)} – {item.ended_at ? shopTime(item.ended_at) : '…'} · {duration(item.played_seconds)} · {item.players}P
                </Text>
                {item.customer_name || item.customer_phone ? (
                  <Text numberOfLines={1}>{[item.customer_name, item.customer_phone].filter(Boolean).join(' · ')}</Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end', justifyContent: 'space-between', alignSelf: 'stretch' }}>
                <IconButton icon="ellipsis-horizontal" label={`Actions for ${item.station}`} onPress={() => setMenuFor(item)} />
                <Text style={s.amount}>{money(item.amount)}</Text>
              </View>
            </Card>
          );
        }}
      />
    );
  }

  return (
    <Screen title="Billing" right={revenue}>
      {body}

      {selected.length > 0 && (
        <View style={[s.bar, { paddingBottom: 12 }]}>
          <View style={{ flex: 1 }}>
            <Text variant="muted">{selected.length} selected</Text>
            <Text style={s.barTotal}>{money(chosenTotal)}</Text>
          </View>
          <Button title="Clear" kind="ghost" onPress={() => setSelected([])} />
          <Button title="Generate bill" icon="receipt-outline" onPress={() => setBillOpen(true)} />
        </View>
      )}

      <ActionMenu
        visible={!!menuFor}
        title={menuFor?.station ?? ''}
        onClose={() => setMenuFor(null)}
        items={menuFor ? [
          { label: 'Continue', icon: 'play-outline', hint: 'Still playing: put it back on its station', onPress: () => continueSession(menuFor) },
          { label: 'Edit charge', icon: 'create-outline', hint: 'Change the play charge', onPress: () => { setEditError(undefined); setEditFor(menuFor); } },
          { label: 'Reset', icon: 'trash-outline', danger: true, hint: 'Throw it away, not billed', onPress: () => resetSession(menuFor) },
        ] : []}
      />
      <EditChargeSheet key={editFor?.id ?? 'none'} session={editFor} onClose={() => setEditFor(null)} onSave={saveCharge} saving={editSaving} error={editError} />

      {billOpen && selected.length > 0 && (
      <BillSheet
        visible
        sessionIds={selected}
        phone={phone}
        name={name}
        onPhone={setPhone}
        onName={setName}
        onClose={() => setBillOpen(false)}
        onStale={onStale}
        onPaid={(inv) => {
          setBillOpen(false);
          setPaid(inv);
          refresh();
        }}
      />
      )}
      <InvoiceSheet invoice={paid} onDone={done} />
    </Screen>
  );
}

const s = StyleSheet.create({
  revenue: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingLeft: 8 },
  revenueValue: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 15, ...tabular },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  amount: { color: colors.gold, fontFamily: fonts.headingBold, fontSize: 17, ...tabular },
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 16, paddingTop: 12, backgroundColor: colors.bg2, borderTopWidth: 1, borderColor: colors.line,
  },
  barTotal: { color: colors.gold, fontFamily: fonts.headingBold, fontSize: 20, ...tabular },
});
