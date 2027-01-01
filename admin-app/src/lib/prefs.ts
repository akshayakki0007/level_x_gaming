import { storage } from './storage';
import { useCallback, useEffect, useState } from 'react';

/** Small device settings (keep screen on, hide revenue), kept on the phone. */
const KEYS = { keepAwake: 'pref_keep_awake', hideRevenue: 'pref_hide_revenue' } as const;
type Key = keyof typeof KEYS;

const cache: Partial<Record<Key, boolean>> = {};
const listeners = new Set<() => void>();

export function usePref(key: Key, fallback = false): [boolean, (v: boolean) => void] {
  const [value, setValue] = useState<boolean>(cache[key] ?? fallback);

  useEffect(() => {
    let alive = true;
    const sync = () => alive && setValue(cache[key] ?? fallback);
    listeners.add(sync);
    if (cache[key] === undefined) {
      storage.get(KEYS[key]).then((v) => {
        cache[key] = v === null ? fallback : v === '1';
        listeners.forEach((l) => l());
      });
    }
    return () => {
      alive = false;
      listeners.delete(sync);
    };
  }, [key, fallback]);

  const set = useCallback(
    (v: boolean) => {
      cache[key] = v;
      listeners.forEach((l) => l());
      storage.set(KEYS[key], v ? '1' : '0');
    },
    [key],
  );

  return [value, set];
}
