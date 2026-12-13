const pad = (n: number) => String(n).padStart(2, '0');

export type DayKey = string; // YYYY-MM-DD

export function keyOf(d: Date): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseKey(k: DayKey): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(k: DayKey, n: number): DayKey {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return keyOf(d);
}
/** The "logical" day: before dayStartHour it still counts as yesterday. */
export function logicalToday(dayStartHour: number, now = new Date()): DayKey {
  const d = new Date(now);
  if (d.getHours() < dayStartHour) d.setDate(d.getDate() - 1);
  return keyOf(d);
}
export const weekdayOf = (k: DayKey) => parseKey(k).getDay();
export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);
}
export function fmt(k: DayKey, opts: Intl.DateTimeFormatOptions): string {
  return parseKey(k).toLocaleDateString(undefined, opts);
}
export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_LETTER = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
