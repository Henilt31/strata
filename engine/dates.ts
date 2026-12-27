/** Calendar days are 'YYYY-MM-DD' strings. Arithmetic runs in UTC so DST can never add or drop a day. */
export type Day = string;

const MS = 86_400_000;

export function toUtc(day: Day): number {
  return Date.parse(`${day}T00:00:00Z`);
}
export function isDay(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const t = toUtc(s);
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}
export function addDays(day: Day, n: number): Day {
  return new Date(toUtc(day) + n * MS).toISOString().slice(0, 10);
}
export function daysBetween(from: Day, to: Day): number {
  return Math.round((toUtc(to) - toUtc(from)) / MS);
}
/** 0 = Sunday … 6 = Saturday */
export function weekday(day: Day): number {
  return new Date(toUtc(day)).getUTCDay();
}
export function weekStart(day: Day): Day {
  return addDays(day, -((weekday(day) + 6) % 7));
}
