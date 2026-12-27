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

export interface CoreBand { day: Day; track: string; minutes: number; strength: number; items: string[]; gapBefore: number }

/** One band per track per day, oldest first, fading as the memories in it fade. */
export function coreBands(s: State, today: Day, since?: Day): CoreBand[] {
  const groups = new Map<string, Layer[]>();
  for (const l of [...s.layers].sort((a, b) => a.day.localeCompare(b.day) || a.at.localeCompare(b.at))) {
    if (since && l.day < since) continue;
    const k = `${l.day}|${l.track}`;
    groups.set(k, [...(groups.get(k) ?? []), l]);
  }
  let prev: Day | null = null;
  return [...groups.values()].map((ls) => {
    const day = ls[0]!.day;
    const mem = ls.flatMap((l) => { const m = l.memory && s.memories.get(l.memory); return m ? [strength(m, today)] : []; });
    const gapBefore = prev && prev !== day ? daysBetween(prev, day) - 1 : 0;
    prev = day;
    return { day, track: ls[0]!.track, minutes: ls.reduce((n, l) => n + l.minutes, 0), strength: mem.length ? mem.reduce((a, b) => a + b) / mem.length : 1, items: [...new Set(ls.map((l) => l.title))], gapBefore };
  });
}

export function minutesByDay(s: State): Map<Day, number> {
  const m = new Map<Day, number>();
  for (const l of s.layers) m.set(l.day, (m.get(l.day) ?? 0) + l.minutes);
  return m;
}
export function weeklyMinutes(s: State, today: Day, weeks = 12) {
  const byDay = minutesByDay(s), start = weekStart(today);
  return Array.from({ length: weeks }, (_, i) => {
    const week = addDays(start, (i - weeks + 1) * 7);
    return { week, minutes: Array.from({ length: 7 }, (_, d) => byDay.get(addDays(week, d)) ?? 0).reduce((a, b) => a + b, 0) };
  });
}
export function trackProgress(s: State) {
  return s.tracks.map((track) => {
    const tasks = s.roadmaps.flatMap((r) => allTasks(r.doc)).filter((t) => t.track === track);
    return { track, total: tasks.length, done: tasks.filter((t) => s.done.has(t.id)).length, minutes: s.layers.filter((l) => l.track === track).reduce((n, l) => n + l.minutes, 0) };
  });
}
export function roadmapProgress(s: State, id: string) {
  const tasks = allTasks(s.roadmaps.find((r) => r.id === id)!.doc);
  const done = tasks.filter((t) => s.done.has(t.id));
  const sum = (ts: typeof tasks) => ts.reduce((n, t) => n + t.minutes, 0);
  return { total: tasks.length, done: done.length, minutes: sum(tasks), doneMinutes: sum(done), fraction: tasks.length ? sum(done) / sum(tasks) : 0 };
}
export function averageStrength(s: State, today: Day): number | null {
  const m = [...s.memories.values()];
  return m.length ? m.reduce((n, x) => n + strength(x, today), 0) / m.length : null;
}

export interface Find { id: string; name: string; how: string; have: number; need: number; found: Day | null }

/** Milestones are measured from the record on every read, including the day each one was reached. */
export function finds(s: State): Find[] {
  const days = [...new Set(s.layers.map((l) => l.day))].sort();
  const reach = (list: Day[], need: number): Pick<Find, 'have' | 'need' | 'found'> => ({ have: Math.min(list.length, need), need, found: [...list].sort()[need - 1] ?? null });
  const kind = (k: Layer['kind']) => s.layers.filter((l) => l.kind === k).map((l) => l.day);
  const total = (need: number, pick: (l: Layer) => number) => {
    let sum = 0, found: Day | null = null;
    for (const l of [...s.layers].sort((a, b) => a.day.localeCompare(b.day))) { sum += pick(l); if (!found && sum >= need) found = l.day; }
    return { have: Math.min(Math.round(sum), need), need, found };
  };
  const run = (need: number) => {
    let best = 0, cur = 0, found: Day | null = null;
    const set = new Set(days);
    if (days.length) for (let d = days[0]!; d <= days.at(-1)!; d = addDays(d, 1)) {
      if (set.has(d)) { best = Math.max(best, ++cur); if (!found && cur >= need) found = d; }
      else if (s.settings.budget[weekday(d)]) cur = 0;
    }
    return { have: Math.min(best, need), need, found };
  };
  const tasks = [...s.done.values()];
  const units = s.roadmaps.flatMap((r) => r.doc.units).filter((u) => u.tasks.every((t) => s.done.has(t.id))).map((u) => u.tasks.map((t) => s.done.get(t.id)!.day).sort().at(-1)!);
  const maps = s.roadmaps.filter((r) => allTasks(r.doc).length && allTasks(r.doc).every((t) => s.done.has(t.id))).map((r) => allTasks(r.doc).map((t) => s.done.get(t.id)!.day).sort().at(-1)!);
  const solid = [...s.memories.values()].filter((m) => m.stability >= 60).map((m) => m.last);
  const solo = s.practice.filter((p) => p.outcome === 'solo');
  return [
    { id: 'surface', name: 'Break ground', how: 'Finish your first task', ...reach(tasks.map((t) => t.day), 1) },
    { id: 'recall1', name: 'Second look', how: 'Recall something you finished earlier', ...reach(kind('recall'), 1) },
    { id: 'run5', name: 'Bedding plane', how: 'Study 5 scheduled days in a row', ...run(5) },
    { id: 'unit', name: 'Whole bed', how: 'Finish every task in a unit', ...reach(units, 1) },
    { id: 'hours10', name: 'Ten hours down', how: 'Record 10 hours of study', ...total(600, (l) => l.minutes) },
    { id: 'journal7', name: 'Field notes', how: 'Review 7 days', ...reach([...s.reviews.keys()], 7) },
    { id: 'deep10', name: 'Hard rock', how: 'Finish 10 deep tasks', ...reach(tasks.filter((t) => t.effort === 'deep').map((t) => t.day), 10) },
    { id: 'solo20', name: 'No hammer', how: 'Solve 20 practice problems without help', ...reach(solo.map((p) => p.day), 20) },
    { id: 'recall50', name: 'Compaction', how: 'Complete 50 recalls', ...reach(kind('recall'), 50) },
    { id: 'run20', name: 'Continuous section', how: 'Study 20 scheduled days in a row', ...run(20) },
    { id: 'solid10', name: 'Lithified', how: 'Hold 10 memories stable for 60 days', ...reach(solid, 10) },
    { id: 'patterns8', name: 'Mixed assemblage', how: 'Practise 8 different patterns', ...reach([...new Map([...s.practice].reverse().map((p) => [p.pattern.toLowerCase(), p.day])).values()], 8) },
    { id: 'tasks50', name: 'Fifty beds', how: 'Finish 50 tasks', ...reach(tasks.map((t) => t.day), 50) },
    { id: 'hours100', name: 'Hundred hours down', how: 'Record 100 hours of study', ...total(6000, (l) => l.minutes) },
    { id: 'map1', name: 'Full section', how: 'Finish an entire roadmap', ...reach(maps, 1) },
    { id: 'run60', name: 'Unbroken record', how: 'Study 60 scheduled days in a row', ...run(60) },
  ];
}
