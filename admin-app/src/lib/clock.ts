import { useEffect, useState } from 'react';

/**
 * The phone ticks every second but uses the server's clock (spec Section 3):
 * offset = server now − phone now, taken from each stations response.
 */
let offset = 0;

export function syncServerClock(serverNow: string) {
  const t = Date.parse(serverNow);
  if (!Number.isNaN(t)) offset = t - Date.now();
}

export function serverNow(): number {
  return Date.now() + offset;
}

/** Server time, updated every second while the component is mounted. */
export function useServerNow(active = true): number {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}
