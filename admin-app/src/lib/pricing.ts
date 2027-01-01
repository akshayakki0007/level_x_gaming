import type { LiveSession, SessionAccessory } from './types';

/** Seconds played: (paused_at ?? now) − started_at − paused_seconds. A paused session doesn't tick. */
export function playedSeconds(s: Pick<LiveSession, 'started_at' | 'paused_at' | 'paused_seconds'>, now: number): number {
  const end = s.paused_at ? Date.parse(s.paused_at) : now;
  return Math.max(0, Math.floor((end - Date.parse(s.started_at)) / 1000) - (s.paused_seconds ?? 0));
}

/** Billing intervals = max(1, ceil(played / (interval_min × 60))). */
export function intervals(played: number, intervalMin: number): number {
  return Math.max(1, Math.ceil(played / (Math.max(1, intervalMin) * 60)));
}

export function accessoriesAmount(list: SessionAccessory[], units: number): number {
  return list.reduce((sum, a) => sum + a.price * a.qty * (a.billing === 'per_interval' ? units : 1), 0);
}

/** Amount so far, or null when the Rate Card has no price for this many players. */
export function amountSoFar(s: LiveSession, played: number): number | null {
  if (s.rate === null) return null;
  const units = intervals(played, s.interval_min);
  return Math.round((s.rate * units + accessoriesAmount(s.accessories, units)) * 100) / 100;
}

/** A session paused because its stop timer was reached. */
export function isTimesUp(s: LiveSession, played: number): boolean {
  return s.status === 'paused' && s.stop_after_min !== null && played >= s.stop_after_min * 60;
}

/** Seconds of play left before the stop timer, or null when it's off. */
export function secondsLeft(s: LiveSession, played: number): number | null {
  return s.stop_after_min === null ? null : Math.max(0, s.stop_after_min * 60 - played);
}
