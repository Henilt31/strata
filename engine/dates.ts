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

/**
 * The learner's own calendar day for an instant. Work finished before `rolloverHour`
 * still belongs to the previous day, so a 1am session does not break a rhythm.
 */
export function localDay(at: Date, timeZone: string, rolloverHour: number): Day {
  const shifted = new Date(at.getTime() - rolloverHour * 3_600_000);
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(shifted);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' });
const short = fmt({ day: 'numeric', month: 'short' });
const long = fmt({ weekday: 'long', day: 'numeric', month: 'long' });
const full = fmt({ day: 'numeric', month: 'short', year: 'numeric' });
export const shortDay = (d: Day) => short.format(toUtc(d));
export const longDay = (d: Day) => long.format(toUtc(d));
export const fullDay = (d: Day) => full.format(toUtc(d));

export function duration(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m}m`;
  return m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`;
}
