import { useState } from 'react';
import { View } from 'react-native';
import { money } from '@/lib/format';
import type { Station } from '@/lib/types';
import { Button, Sheet, Stepper, Text } from './ui';
import { colors } from '@/lib/theme';

/** Ask how many players (1…max_players, default 1) before starting. */
type Props = { station: Station | null; onClose: () => void; onStart: (players: number) => void; busy: boolean };

export function StartSheet(props: Props) {
  // A new sheet (players back to 1) for each station.
  return <StartSheetInner key={props.station?.id ?? 'none'} {...props} />;
}

function StartSheetInner({ station, onClose, onStart, busy }: Props) {
  const [players, setPlayers] = useState(1);
  const rate = station?.type.rates.find((r) => r.players === players)?.price;

  return (
    <Sheet
      visible={!!station}
      onClose={onClose}
      title={`Start ${station?.name ?? ''}`}
      footer={<Button title={`Start with ${players} player${players > 1 ? 's' : ''}`} icon="play" kind="success" loading={busy} onPress={() => onStart(players)} />}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="label">Players</Text>
        <Stepper value={players} min={1} max={station?.type.max_players ?? 1} onChange={setPlayers} label="players" />
      </View>
      <Text style={{ color: rate === undefined ? colors.dim : colors.gold }}>
        {rate === undefined ? 'No price set for this many players' : `${money(rate)} / ${station?.type.billing_interval_min} min`}
      </Text>
    </Sheet>
  );
}
