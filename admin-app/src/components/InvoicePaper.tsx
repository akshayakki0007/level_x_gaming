import { StyleSheet, View } from 'react-native';
import { duration, money, paymentLabel } from '@/lib/format';
import { billedTo, creditLines, reductionLines, signedMoney, timeRange } from '@/lib/invoice';
import { fonts } from '@/lib/theme';
import type { Invoice } from '@/lib/types';
import { Text } from './ui';

/** The invoice as a printed receipt: white paper on the dark screen. */
export function InvoicePaper({ invoice: inv }: { invoice: Invoice }) {
  const credits = creditLines(inv);
  const red = reductionLines(inv);
  return (
    <View style={p.paper}>
      <Text style={p.shop}>{inv.shop_name}</Text>
      <Text style={p.tag}>INVOICE</Text>
      <View style={p.meta}>
        <View style={{ flex: 1 }}>
          <Text style={p.bold}>{inv.number}</Text>
          {billedTo(inv) ? <Text style={p.small}>Billed to {billedTo(inv)}</Text> : null}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={p.small}>{inv.date}</Text>
          <Text style={p.small}>{inv.time}</Text>
        </View>
      </View>
      <View style={p.hr} />
      {inv.items.map((it, i) => (
        <View key={i} style={{ marginBottom: 10 }}>
          <Text style={p.bold}>{it.station}</Text>
          <Text style={p.muted}>
            {[it.type_name, it.game, timeRange(it.started_at, it.ended_at), `${duration(it.played_seconds)} played`].filter(Boolean).join(' · ')}
          </Text>
          {it.lines.map((l, j) => <Line key={j} label={l.label} value={money(l.amount)} />)}
        </View>
      ))}
      {red.length > 0 && (
        <>
          <View style={p.hr} />
          {red.map((l, i) => <Line key={i} label={l.label} value={signedMoney(l.amount)} />)}
        </>
      )}
      <View style={p.hr} />
      <Line label="TOTAL" value={money(inv.total)} total />
      {inv.paid && <Text style={[p.small, { marginTop: 6 }]}>Paid by {paymentLabel(inv.payment_mode)}</Text>}
      {credits.length > 0 && (
        <>
          <View style={p.hr} />
          {credits.map((l, i) => <Line key={i} label={l.label} value={l.value} />)}
        </>
      )}
    </View>
  );
}

function Line({ label, value, total }: { label: string; value: string; total?: boolean }) {
  return (
    <View style={p.row}>
      <Text style={[p.text, { flex: 1 }, total && p.total]}>{label}</Text>
      <Text style={[p.text, p.num, total && p.total]}>{value}</Text>
    </View>
  );
}

const p = StyleSheet.create({
  paper: { backgroundColor: '#fff', borderRadius: 12, padding: 18 },
  shop: { color: '#111', fontFamily: fonts.headingBold, fontSize: 18 },
  tag: { color: '#555', fontFamily: fonts.bodyBold, fontSize: 10, letterSpacing: 1.5 },
  meta: { flexDirection: 'row', marginTop: 10, gap: 10 },
  text: { color: '#111', fontSize: 13 },
  bold: { color: '#111', fontFamily: fonts.bodyBold, fontSize: 13 },
  small: { color: '#333', fontSize: 12 },
  muted: { color: '#666', fontSize: 11 },
  num: { fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginTop: 2 },
  total: { fontFamily: fonts.headingBold, fontSize: 18 },
  hr: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#999', marginVertical: 10 },
});
