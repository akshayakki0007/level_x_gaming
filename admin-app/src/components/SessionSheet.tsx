import { useCallback, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { ApiError, errorMessage } from '@/lib/api';
import { clock, duration, money, shopTime } from '@/lib/format';
import { amountSoFar, isTimesUp, playedSeconds, secondsLeft } from '@/lib/pricing';
import { colors, fonts, tabular } from '@/lib/theme';
import type { Station } from '@/lib/types';
import { CustomerLookup } from './CustomerLookup';
import { stopLabel } from './StationCard';
import { Button, Chip, Field, Row, Sheet, Stepper, Text } from './ui';

type Form = {
  players: number;
  acc: Record<number, number>;
  phone: string;
  name: string;
  game: string;
  note: string;
  stop: number | null;
  stopText: string;
  timerH: string;
  timerM: string;
  editTimer: boolean;
};

const clean = (v: string | null | undefined) => (v ?? '').trim() || null;

function initialForm(station: Station): Form {
  const s = station.session!;
  const acc: Record<number, number> = {};
  station.type.accessories.forEach((a) => (acc[a.id] = s.accessories.find((x) => x.id === a.id)?.qty ?? 0));
  return {
    players: s.players, acc,
    phone: s.customer_phone ?? '', name: s.customer_name ?? '', game: s.game_name ?? '', note: s.note ?? '',
    stop: s.stop_after_min, stopText: s.stop_after_min ? String(s.stop_after_min) : '',
    timerH: '', timerM: '', editTimer: false,
  };
}

type Props = {
  station: Station | null;
  now: number;
  onClose: () => void;
  /** Saves the changes and returns the station as the server now has it. */
  onSave: (changes: Record<string, unknown>) => Promise<Station>;
  onPauseResume: () => void;
  onFinish: () => void;
  onReset: () => void;
  busy: boolean;
};

export function SessionSheet(props: Props) {
  const { station } = props;
  if (!station?.session) return null;
  // A new form for each session.
  return <SessionSheetInner key={station.session.id} {...props} station={station} />;
}

function SessionSheetInner({ station, now, onClose, onSave, onPauseResume, onFinish, onReset, busy }: Props & { station: Station }) {
  const s = station.session!;
  const [form, setForm] = useState<Form>(() => initialForm(station));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const set = useCallback(<K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v })), []);
  const onPhone = useCallback((v: string) => set('phone', v), [set]);
  const onName = useCallback((v: string) => set('name', v), [set]);

  const changes = useMemo(() => {
    const out: Record<string, unknown> = {};
    if (form.players !== s.players) out.players = form.players;
    const accChanged = station.type.accessories.some((a) => (s.accessories.find((x) => x.id === a.id)?.qty ?? 0) !== form.acc[a.id]);
    if (accChanged) out.accessories = station.type.accessories.map((a) => ({ id: a.id, qty: form.acc[a.id] ?? 0 }));
    if (clean(form.phone) !== clean(s.customer_phone)) out.customer_phone = clean(form.phone);
    if (clean(form.name) !== clean(s.customer_name)) out.customer_name = clean(form.name);
    if (clean(form.game) !== clean(s.game_name)) out.game_name = clean(form.game);
    if (clean(form.note) !== clean(s.note)) out.note = clean(form.note);
    if (form.stop !== s.stop_after_min) out.stop_after_min = form.stop;
    if (form.editTimer && (form.timerH !== '' || form.timerM !== '')) {
      out.elapsed_seconds = (Number(form.timerH) || 0) * 3600 + (Number(form.timerM) || 0) * 60;
    }
    return out;
  }, [s, form, station]);

  const played = playedSeconds(s, now);
  const playedMin = Math.floor(played / 60);
  const amount = amountSoFar(s, played);
  const timesUp = isTimesUp(s, played);
  const dirty = Object.keys(changes).length > 0;
  const rateFor = station.type.rates.find((r) => r.players === form.players)?.price;

  const setStop = (min: number | null) => setForm((f) => ({ ...f, stop: min, stopText: min ? String(min) : '' }));
  const addStop = (min: number) => setStop(Math.max(form.stop ?? playedMin, playedMin) + min);

  const save = async () => {
    const e: Record<string, string> = {};
    if (form.phone && form.phone.length !== 10) e.customer_phone = 'Enter a 10-digit mobile number.';
    if (form.stop !== null && form.stop <= playedMin) e.stop_after_min = `Choose more than ${playedMin} minutes.`;
    if (form.stop !== null && (form.stop < 1 || form.stop > 1440)) e.stop_after_min = 'Between 1 and 1440 minutes.';
    if ('elapsed_seconds' in changes && ((changes.elapsed_seconds as number) > 86400 || Number(form.timerM) > 59)) e.elapsed_seconds = 'Enter up to 24:00, minutes 0–59.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const fresh = await onSave(changes);
      if (fresh.session) setForm(initialForm(fresh));
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        const fe: Record<string, string> = {};
        Object.entries(err.errors).forEach(([k, v]) => (fe[k.startsWith('accessories') ? 'accessories' : k] = v[0]));
        setErrors(fe);
        const shown = ['players', 'accessories', 'customer_phone', 'customer_name', 'game_name', 'note', 'stop_after_min', 'elapsed_seconds'];
        if (!Object.keys(fe).some((k) => shown.includes(k))) Alert.alert('Not saved', errorMessage(err));
      } else {
        Alert.alert('Not saved', errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const undo = () => {
    setForm(initialForm(station));
    setErrors({});
  };

  const stop = stopLabel(secondsLeft(s, played), now, s.status === 'running');

  return (
    <Sheet
      visible
      full
      onClose={onClose}
      title={station.name}
      footer={
        <>
          {dirty && <Button title="Save changes" icon="checkmark" loading={saving} onPress={save} />}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {!timesUp && (
              <Button
                title={s.status === 'running' ? 'Pause' : 'Resume'}
                icon={s.status === 'running' ? 'pause' : 'play'}
                kind={s.status === 'running' ? 'amber' : 'primary'}
                onPress={onPauseResume}
                disabled={busy || saving}
                style={{ flex: 1 }}
              />
            )}
            <Button title="Finish" icon="stop" kind="success" onPress={onFinish} disabled={busy || saving || dirty} style={{ flex: 1 }} />
            <Button title="Reset" icon="trash-outline" kind="secondary" onPress={onReset} disabled={busy || saving} style={{ flex: 1 }} />
          </View>
          {dirty && <Text variant="dim" style={{ textAlign: 'center' }}>Save or undo your changes before finishing.</Text>}
        </>
      }
    >
      <View style={st.live}>
        <Text style={[st.timer, timesUp && { color: colors.red }]}>{clock(played)}</Text>
        <Text style={st.amount}>{amount === null ? 'No price set' : money(amount)}</Text>
        <Text variant="muted">
          {station.type.name} · {s.status === 'running' ? 'Running' : timesUp ? "Time's up" : 'Paused'}
          {s.is_happy_hour ? ' · Happy hour' : ''}
          {stop && !timesUp ? ` · ${stop}` : ''}
        </Text>
      </View>

      <View style={st.line}>
        <View>
          <Text variant="label">Players</Text>
          <Text variant="dim">{rateFor === undefined ? 'No price set' : `${money(rateFor)} / ${s.interval_min} min`}</Text>
        </View>
        <Stepper value={form.players} min={1} max={station.type.max_players} onChange={(v) => set('players', v)} label="players" />
      </View>
      {errors.players ? <Text style={st.err}>{errors.players}</Text> : null}

      {station.type.accessories.length > 0 && (
        <View style={{ gap: 8 }}>
          <Text variant="label">Accessories</Text>
          {station.type.accessories.map((a) => (
            <View key={a.id} style={st.line}>
              <View style={{ flex: 1 }}>
                <Text>{a.name}</Text>
                <Text variant="dim">{money(a.price)} {a.billing === 'per_interval' ? `per ${s.interval_min} min` : 'each'}</Text>
              </View>
              <Stepper value={form.acc[a.id] ?? 0} min={0} max={20} onChange={(v) => set('acc', { ...form.acc, [a.id]: v })} label={a.name} />
            </View>
          ))}
          {errors.accessories ? <Text style={st.err}>{errors.accessories}</Text> : null}
        </View>
      )}

      <CustomerLookup
        phone={form.phone}
        name={form.name}
        onPhone={onPhone}
        onName={onName}
        phoneError={errors.customer_phone}
        nameError={errors.customer_name}
      />

      <View style={{ gap: 8 }}>
        <Field label="Game being played" value={form.game} onChangeText={(v) => set('game', v)} maxLength={100} error={errors.game_name} />
        {station.type.games.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} keyboardShouldPersistTaps="handled">
            {station.type.games
              .filter((g) => !form.game || g.toLowerCase().includes(form.game.toLowerCase()))
              .slice(0, 12)
              .map((g) => <Chip key={g} label={g} active={g === form.game} onPress={() => set('game', g)} />)}
          </ScrollView>
        )}
      </View>

      <Field label="Note (staff only)" value={form.note} onChangeText={(v) => set('note', v)} maxLength={500} multiline inputStyle={{ minHeight: 64, paddingTop: 10, textAlignVertical: 'top' }} error={errors.note} />

      <View style={{ gap: 8 }}>
        <Text variant="label">Stop after (minutes of play)</Text>
        <Field
          value={form.stopText}
          onChangeText={(t) => {
            const d = t.replace(/\D/g, '').slice(0, 4);
            setForm((f) => ({ ...f, stopText: d, stop: d ? Number(d) : null }));
          }}
          keyboardType="number-pad"
          placeholder="Off"
          error={errors.stop_after_min}
          hint={form.stop ? `Stops after ${duration(form.stop * 60)} of play (${duration(played)} played)` : 'No stop timer'}
        />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="+30 min" onPress={() => addStop(30)} />
          <Chip label="+1 h" onPress={() => addStop(60)} />
          <Chip label="Off" active={form.stop === null} onPress={() => setStop(null)} />
        </View>
        {timesUp && <Text style={{ color: colors.amber }}>Raise the stop time or switch it off, then save: play carries on.</Text>}
      </View>

      <View style={{ gap: 8 }}>
        <Text variant="label">Edit timer</Text>
        {form.editTimer ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
              <Field label="Hours" value={form.timerH} onChangeText={(t) => set('timerH', t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" placeholder="0" style={{ flex: 1 }} />
              <Text variant="heading" style={{ paddingBottom: 10 }}>:</Text>
              <Field label="Minutes" value={form.timerM} onChangeText={(t) => set('timerM', t.replace(/\D/g, '').slice(0, 2))} keyboardType="number-pad" placeholder="00" style={{ flex: 1 }} />
            </View>
            {errors.elapsed_seconds ? <Text style={st.err}>{errors.elapsed_seconds}</Text> : <Text variant="dim">Sets time played (HH:MM), for when Start was pressed late.</Text>}
          </>
        ) : (
          <Button title="Set time played" icon="create-outline" kind="secondary" small onPress={() => set('editTimer', true)} />
        )}
      </View>

      {dirty && <Button title="Undo changes" kind="ghost" small onPress={undo} />}

      <View style={{ gap: 6, paddingTop: 4 }}>
        <Row label="Started" value={shopTime(s.started_at)} />
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  live: { alignItems: 'center', gap: 4, paddingVertical: 6 },
  timer: { fontFamily: fonts.headingBold, fontSize: 40, color: colors.text, letterSpacing: 1, ...tabular },
  amount: { fontFamily: fonts.headingBold, fontSize: 22, color: colors.gold, ...tabular },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  err: { color: colors.red, fontSize: 13 },
});
