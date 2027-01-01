/**
 * Formatting for the shop: rupees in en-IN style and times in Asia/Kolkata.
 * India has no daylight saving, so shop time is always UTC+05:30; we add that ourselves
 * rather than rely on the JS engine's time-zone data.
 */
const IST_OFFSET_MS = 330 * 60 * 1000;

/** Indian digit grouping: 1,23,45,678 */
function groupIndian(int: string): string {
  if (int.length <= 3) return int;
  const last3 = int.slice(-3);
  const rest = int.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${last3}`;
}

/** ₹1,250.00 (negative: −₹50.00) */
export function money(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  const [int, dec] = Math.abs(n).toFixed(2).split('.');
  return `${n < 0 ? '−' : ''}₹${groupIndian(int)}.${dec}`;
}

/** ₹150 when whole, else ₹150.50 (for compact rate labels). */
export function moneyShort(value: number): string {
  return Number.isInteger(value) ? `₹${groupIndian(String(Math.abs(value)))}` : money(value);
}

/** Parts of a UTC time as shop time. */
function shopParts(iso: string | number | Date) {
  const d = new Date(new Date(iso).getTime() + IST_OFFSET_MS);
  return {
    y: d.getUTCFullYear(), mo: d.getUTCMonth(), day: d.getUTCDate(),
    h: d.getUTCHours(), m: d.getUTCMinutes(),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 6:30 PM in shop time. */
export function shopTime(iso: string | number | Date): string {
  const { h, m } = shopParts(iso);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** 2 Jan in shop time. */
export function shopDate(iso: string | number | Date): string {
  const { day, mo } = shopParts(iso);
  return `${day} ${MONTHS[mo]}`;
}

/** HH:MM:SS for live timers. */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, '0')).join(':');
}

/** 1h 12m / 45m / 30s */
export function duration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m`;
  return `${s}s`;
}

/** 1:12:05 style for confirmation messages. */
export function hms(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

export function digitsOnly(text: string, max = 10): string {
  return text.replace(/\D/g, '').slice(0, max);
}

export function paymentLabel(mode: string | null | undefined): string {
  return mode === 'upi' ? 'UPI' : mode === 'card' ? 'Card' : mode === 'cash' ? 'Cash' : '';
}
