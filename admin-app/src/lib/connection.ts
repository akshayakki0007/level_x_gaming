import { useSyncExternalStore } from 'react';

/**
 * Whether the café server answered the last request. The API client sets it;
 * the red "Can't reach the café server" bar reads it.
 */
let reachable = true;
const listeners = new Set<() => void>();

export function setReachable(value: boolean) {
  if (value === reachable) return;
  reachable = value;
  listeners.forEach((l) => l());
}

export function useReachable(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => reachable,
  );
}
