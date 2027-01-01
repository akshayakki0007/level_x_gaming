import { StyleSheet, View } from 'react-native';
import { clock, money, moneyShort, shopTime } from '@/lib/format';
import { amountSoFar, isTimesUp, playedSeconds, secondsLeft } from '@/lib/pricing';
import { colors, fonts, tabular } from '@/lib/theme';
import type { Station } from '@/lib/types';
import { Button, Card, Pill, Text } from './ui';

export type CardStatus = 'free' | 'running' | 'paused' | 'timesup';

export function stationStatus(station: Station, now: number): CardStatus {
  const s = station.session;
  if (!s) return 'free';
  if (isTimesUp(s, playedSeconds(s, now))) return 'timesup';
  return s.status;
}

const STATUS: Record<CardStatus, { label: string; color: string }> = {
  free: { label: 'Free', color: colors.green },
  running: { label: 'Running', color: colors.primaryLight },
  paused: { label: 'Paused', color: colors.amber },
  timesup: { label: "Time's up", color: colors.red },
};

/** "Stops at 6:30 PM" or "20 min left" */
export function stopLabel(left: number | null, now: number, running: boolean): string | null {
  if (left === null) return null;
  const min = Math.ceil(left / 60);
  if (!running) return `${min} min left`;
  if (min <= 60) return `${min} min left`;
  return `Stops at ${shopTime(now + left * 1000)}`;
}

export function StationCard({
  station, now, onStart, onOpen, onPauseResume, onFinish, busy,
}: {
  station: Station;
  now: number;
  onStart: () => void;
  onOpen: () => void;
  onPauseResume: () => void;
  onFinish: () => void;
  busy: boolean;
}) {
  const status = stationStatus(station, now);
  const st = STATUS[status];
  const s = station.session;

  if (!s) {
    const one = station.type.rates.find((r) => r.players === 1);
    return (
      <Card style={c.card}>
        <Header name={station.name} type={station.type.name} status={st} />
        <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 8 }}>
          {one ? (
            <Text style={c.rate}>
              {moneyShort(one.price)} <Text variant="muted">/ {station.type.billing_interval_min} min</Text>
            </Text>
          ) : (
            <Text variant="dim">No price set</Text>
          )}
          {station.type.is_happy_hour && <Text style={c.happy}>Happy hour</Text>}
        </View>
        <Button title="Start" icon="play" kind="success" onPress={onStart} loading={busy} small />
      </Card>
    );
  }

  const played = playedSeconds(s, now);
  const amount = amountSoFar(s, played);
  const stop = stopLabel(secondsLeft(s, played), now, s.status === 'running');

  return (
    <Card style={[c.card, { borderColor: st.color + '55' }]} onPress={onOpen}>
      <Header name={station.name} type={station.type.name} status={st} />
      <Text style={[c.timer, { color: status === 'running' ? colors.text : st.color }]}>{clock(played)}</Text>
      <Text style={c.amount}>
        <Text variant="muted">{s.players}P · </Text>
        {amount === null ? <Text variant="dim">No price set</Text> : money(amount)}
      </Text>
      <View style={{ gap: 2, minHeight: 36 }}>
        {s.customer_name ? <Text numberOfLines={1}>{s.customer_name}</Text> : null}
        {s.game_name ? <Text variant="muted" numberOfLines={1}>{s.game_name}</Text> : null}
        {s.is_happy_hour ? <Text style={c.happy}>Happy hour</Text> : null}
        {stop ? <Text style={{ color: status === 'timesup' ? colors.red : colors.amber, fontSize: 13 }}>{status === 'timesup' ? "Time's up" : stop}</Text> : null}
      </View>
      <View style={c.actions}>
        {status === 'timesup' ? (
          <Button title="Add time" icon="time-outline" kind="secondary" onPress={onOpen} small iconOnly style={{ flex: 1 }} />
        ) : (
          <Button
            title={s.status === 'running' ? 'Pause' : 'Resume'}
            icon={s.status === 'running' ? 'pause' : 'play'}
            kind={s.status === 'running' ? 'amber' : 'primary'}
            onPress={onPauseResume}
            disabled={busy}
            small
            iconOnly
            style={{ flex: 1 }}
          />
        )}
        <Button title="Finish" icon="stop" kind="danger" onPress={onFinish} disabled={busy} small iconOnly style={{ flex: 1 }} />
      </View>
    </Card>
  );
}

function Header({ name, type, status }: { name: string; type: string; status: { label: string; color: string } }) {
  return (
    <View style={{ gap: 4 }}>
      <View style={c.head}>
        <Text variant="heading" numberOfLines={1} style={{ flex: 1 }}>{name}</Text>
      </View>
      <View style={c.head}>
        <Text variant="dim" numberOfLines={1} style={{ flex: 1 }}>{type}</Text>
        <Pill label={status.label} color={status.color} />
      </View>
    </View>
  );
}

const c = StyleSheet.create({
  card: { flex: 1, gap: 8, minHeight: 210 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  timer: { fontFamily: fonts.headingBold, fontSize: 28, letterSpacing: 1, ...tabular },
  amount: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 16, ...tabular },
  rate: { color: colors.gold, fontFamily: fonts.headingBold, fontSize: 20 },
  happy: { color: colors.gold, fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.5 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 'auto' },
});
