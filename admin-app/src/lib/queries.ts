import { focusManager, QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';
import { api, ApiError } from './api';
import { syncServerClock } from './clock';
import type { BillingResponse, CustomersResponse, Station, StationResponse, StationsResponse } from './types';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry only when the server couldn't be reached or failed; never on 4xx.
      retry: (count, e) => count < 3 && (!(e instanceof ApiError) || e.status === 0 || e.status >= 500),
      staleTime: 2000,
    },
    mutations: { retry: false },
  },
});

// Refetch when the app comes back to the foreground.
AppState.addEventListener('change', (status) => {
  if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
});

export const keys = {
  stations: ['stations'] as const,
  billing: ['billing'] as const,
  customerLookup: (digits: string) => ['customers', 'lookup', digits] as const,
};

export function useStations(poll: boolean) {
  return useQuery({
    queryKey: keys.stations,
    queryFn: async ({ signal }) => {
      const data = await api<StationsResponse>('/admin/stations', { signal });
      syncServerClock(data.now);
      return data;
    },
    refetchInterval: poll ? 5000 : false,
  });
}

export function useBilling(intervalMs: number | false) {
  return useQuery({
    queryKey: keys.billing,
    queryFn: ({ signal }) => api<BillingResponse>('/admin/billing', { signal }),
    refetchInterval: intervalMs,
  });
}

/** Put a station returned by an action straight onto its card, without waiting for the next poll. */
export function replaceStation(qc: QueryClient, now: string, station: Station) {
  syncServerClock(now);
  qc.setQueryData<StationsResponse>(keys.stations, (old) =>
    old ? { now, stations: old.stations.map((s) => (s.id === station.id ? station : s)) } : old,
  );
}

type StationAction =
  | { kind: 'start'; stationId: number; players: number }
  | { kind: 'pause' | 'resume' | 'finish'; sessionId: number }
  | { kind: 'reset'; sessionId: number; stationId: number }
  | { kind: 'edit'; sessionId: number; changes: Record<string, unknown> };

export function useStationAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: StationAction): Promise<StationResponse | null> => {
      switch (a.kind) {
        case 'start':
          return api<StationResponse>(`/admin/stations/${a.stationId}/sessions`, { method: 'POST', body: { players: a.players } });
        case 'pause':
        case 'resume':
        case 'finish':
          return api<StationResponse>(`/admin/sessions/${a.sessionId}/${a.kind}`, { method: 'POST' });
        case 'reset':
          await api(`/admin/sessions/${a.sessionId}`, { method: 'DELETE' });
          return null;
        case 'edit':
          return api<StationResponse>(`/admin/sessions/${a.sessionId}`, { method: 'PATCH', body: a.changes });
      }
    },
    onSuccess: (res, a) => {
      if (res) replaceStation(qc, res.now, res.station);
      if (a.kind === 'reset') {
        qc.setQueryData<StationsResponse>(keys.stations, (old) =>
          old ? { ...old, stations: old.stations.map((s) => (s.id === a.stationId ? { ...s, session: null } : s)) } : old,
        );
      }
      if (a.kind === 'finish') qc.invalidateQueries({ queryKey: keys.billing });
    },
    onError: (e) => {
      // Deleted or ended on another device: refresh so the card shows the truth.
      if (e instanceof ApiError && (e.status === 404 || e.status === 422)) qc.invalidateQueries({ queryKey: keys.stations });
    },
  });
}

/** Customer lookup by phone digits (Section 7). */
export function useCustomerLookup(digits: string) {
  return useQuery({
    queryKey: keys.customerLookup(digits),
    queryFn: ({ signal }) =>
      api<CustomersResponse>(`/admin/customers?search=${encodeURIComponent(digits)}&limit=6`, { signal }),
    enabled: digits.length >= 3,
    staleTime: 10000,
  });
}
