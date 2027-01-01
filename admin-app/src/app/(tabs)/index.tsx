import * as Haptics from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useIsFocused, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { confirm } from '@/components/Confirm';
import { Screen } from '@/components/Screen';
import { SessionSheet } from '@/components/SessionSheet';
import { StartSheet } from '@/components/StartSheet';
import { StationCard, stationStatus } from '@/components/StationCard';
import { Button, Chip, EmptyState, ErrorState, Skeleton, Text } from '@/components/ui';
import { errorMessage } from '@/lib/api';
import { useServerNow } from '@/lib/clock';
import { hms, money } from '@/lib/format';
import { amountSoFar, playedSeconds } from '@/lib/pricing';
import { usePref } from '@/lib/prefs';
import { useStationAction, useStations } from '@/lib/queries';
import { colors } from '@/lib/theme';
import type { Station } from '@/lib/types';

type Filter = 'all' | 'free' | 'busy' | `type:${number}`;

const KEEP_AWAKE_TAG = 'stations';

export default function Stations() {
  const focused = useIsFocused();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const columns = width >= 1000 ? 4 : width >= 640 ? 3 : 2;

  const query = useStations(focused);
  const now = useServerNow(focused);
  const action = useStationAction();
  const [filter, setFilter] = useState<Filter>('all');
  const [startId, setStartId] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [pulling, setPulling] = useState(false);
  const refresh = async () => {
    setPulling(true);
    await query.refetch();
    setPulling(false);
  };

  const [keepAwake] = usePref('keepAwake');
  useEffect(() => {
    if (!(keepAwake && focused)) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    };
  }, [keepAwake, focused]);

  const stations = useMemo(() => query.data?.stations ?? [], [query.data]);
  const types = useMemo(() => {
    const seen = new Map<number, string>();
    stations.forEach((s) => seen.set(s.type.id, s.type.name));
    return [...seen.entries()];
  }, [stations]);

  const shown = stations.filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'free') return !s.session;
    if (filter === 'busy') return !!s.session;
    return s.type.id === Number(filter.slice(5));
  });

  const startStation = stations.find((s) => s.id === startId) ?? null;
  const openStation = stations.find((s) => s.id === openId && s.session) ?? null;

  const run = async (stationId: number, fn: () => Promise<unknown>) => {
    setBusyId(stationId);
    try {
      await fn();
      return true;
    } catch (e) {
      Alert.alert('Not done', errorMessage(e));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const start = (players: number) => {
    if (!startStation) return;
    const id = startStation.id;
    run(id, () => action.mutateAsync({ kind: 'start', stationId: id, players })).then((ok) => {
      if (ok) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setStartId(null);
      }
    });
  };

  const pauseResume = (station: Station) => {
    const s = station.session!;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    run(station.id, () => action.mutateAsync({ kind: s.status === 'running' ? 'pause' : 'resume', sessionId: s.id }));
  };

  const finish = async (station: Station) => {
    const s = station.session!;
    const played = playedSeconds(s, now);
    const amount = amountSoFar(s, played);
    const ok = await confirm({
      title: `Finish ${station.name}?`,
      message: `${hms(played)} played. Final amount ${amount === null ? 'not priced (no rate set)' : money(amount)}. The session moves to Billing.`,
      confirmLabel: 'Finish',
    });
    if (!ok) return;
    const done = await run(station.id, () => action.mutateAsync({ kind: 'finish', sessionId: s.id }));
    if (done) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setOpenId(null);
    }
  };

  const reset = async (station: Station) => {
    const s = station.session!;
    const ok = await confirm({
      title: `Reset ${station.name}?`,
      message: `${hms(playedSeconds(s, now))} of play will be thrown away and not billed.`,
      confirmLabel: 'Reset',
      destructive: true,
    });
    if (!ok) return;
    const done = await run(station.id, () => action.mutateAsync({ kind: 'reset', sessionId: s.id, stationId: station.id }));
    if (done) setOpenId(null);
  };

  const filters = (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={s.filters}>
      <Chip label="All" active={filter === 'all'} onPress={() => setFilter('all')} />
      {types.map(([id, name]) => (
        <Chip key={id} label={name} active={filter === `type:${id}`} onPress={() => setFilter(`type:${id}`)} />
      ))}
      <Chip label="Free" active={filter === 'free'} onPress={() => setFilter('free')} />
      <Chip label="Busy" active={filter === 'busy'} onPress={() => setFilter('busy')} />
    </ScrollView>
  );

  const busyCount = stations.filter((st) => stationStatus(st, now) !== 'free').length;

  let body;
  if (query.isPending) {
    body = (
      <View style={[s.grid, { flexDirection: 'row', flexWrap: 'wrap' }]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View key={i} style={{ width: `${100 / columns}%`, padding: 6 }}>
            <Skeleton height={210} />
          </View>
        ))}
      </View>
    );
  } else if (query.isError && !query.data) {
    body = <ErrorState message={errorMessage(query.error)} onRetry={() => query.refetch()} />;
  } else if (stations.length === 0) {
    body = (
      <EmptyState
        icon="game-controller-outline"
        title="No stations yet"
        message="Add them in Shop Setup → Manage Resources (in the web admin panel for now)."
        action={<Button title="Go to More" kind="secondary" onPress={() => router.navigate('/more')} />}
      />
    );
  } else {
    body = (
      <FlatList
        key={columns}
        data={shown}
        numColumns={columns}
        keyExtractor={(st) => String(st.id)}
        contentContainerStyle={s.grid}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.primaryLight} colors={[colors.primary]} />}
        ListEmptyComponent={<EmptyState icon="filter-outline" title="No stations match" message="Try another filter." />}
        renderItem={({ item }) => (
          <View style={{ width: `${100 / columns}%`, padding: 6 }}>
            <StationCard
              station={item}
              now={now}
              busy={busyId === item.id}
              onStart={() => setStartId(item.id)}
              onOpen={() => setOpenId(item.id)}
              onPauseResume={() => pauseResume(item)}
              onFinish={() => finish(item)}
            />
          </View>
        )}
      />
    );
  }

  return (
    <Screen title="Stations" right={stations.length ? <Text variant="muted">{busyCount}/{stations.length} busy</Text> : null}>
      {stations.length > 0 && filters}
      {body}
      <StartSheet station={startStation} onClose={() => setStartId(null)} onStart={start} busy={busyId === startId} />
      <SessionSheet
        station={openStation}
        now={now}
        busy={busyId === openId}
        onClose={() => setOpenId(null)}
        onSave={async (changes) => {
          const res = await action.mutateAsync({ kind: 'edit', sessionId: openStation!.session!.id, changes });
          return res!.station;
        }}
        onPauseResume={() => openStation && pauseResume(openStation)}
        onFinish={() => openStation && finish(openStation)}
        onReset={() => openStation && reset(openStation)}
      />
    </Screen>
  );
}

const s = StyleSheet.create({
  filters: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  grid: { padding: 10, paddingBottom: 24 },
});
