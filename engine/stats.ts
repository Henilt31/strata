import type { State, Layer } from './reduce';
import { allTasks } from './roadmap';
import { strength } from './memory';
import { addDays, daysBetween, weekday, weekStart, type Day } from './dates';

/** Digging down through real geological time. */
export const EPOCHS = [
  'Holocene', 'Pleistocene', 'Pliocene', 'Miocene', 'Oligocene', 'Eocene', 'Paleocene', 'Cretaceous', 'Jurassic', 'Triassic',
  'Permian', 'Carboniferous', 'Devonian', 'Silurian', 'Ordovician', 'Cambrian', 'Ediacaran', 'Cryogenian', 'Tonian',
] as const;
export const epochFloor = (n: number) => Math.round(25 * n ** 1.4);

export function depth(metres: number) {
  let n = 0;
  while (n < EPOCHS.length - 1 && metres >= epochFloor(n + 1)) n++;
  const last = n === EPOCHS.length - 1;
  const from = epochFloor(n), to = epochFloor(n + 1);
  return { metres, index: n, epoch: EPOCHS[n]!, next: last ? null : EPOCHS[n + 1]!, to: last ? null : to, fraction: last ? 1 : (metres - from) / (to - from) };
}

/** Consecutive study days. Planned rest days neither break nor extend it; today only counts once it has work. */
export function rhythm(s: State, today: Day) {
  const active = new Set(s.layers.map((l) => l.day));
  const rests = (d: Day) => !s.settings.budget[weekday(d)];
  const first = s.layers.reduce<Day | null>((m, l) => (!m || l.day < m ? l.day : m), null);
  let longest = 0, run = 0;
  if (first) for (let d = first; d <= today; d = addDays(d, 1)) {
    if (active.has(d)) longest = Math.max(longest, ++run);
    else if (!rests(d) && d !== today) run = 0;
  }
  return { current: run, longest, activeDays: active.size, activeToday: active.has(today), first };
}

/** Colour slot for a track: eight hues in order of first appearance, then neutrals for the rest. */
export function slot(tracks: string[], track: string): number {
  if (track === 'Practice') return 9;
  if (track === 'General') return 10;
  const i = tracks.filter((t) => t !== 'Practice' && t !== 'General').indexOf(track);
  return i < 0 || i > 7 ? 8 : i;
}
