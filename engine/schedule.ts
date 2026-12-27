import type { State, StoredRoadmap, Done } from './reduce';
import { allTasks, type Task } from './roadmap';
import { dueOn, strength, type Memory } from './memory';
import { addDays, weekday, type Day } from './dates';

export interface PlannedTask extends Task { roadmap: string; roadmapTitle: string; unit: string; waitingOn: string[] }
export interface Plan { budget: number; used: number; recall: Memory[]; tasks: PlannedTask[]; next: PlannedTask[]; doneToday: Done[]; rest: boolean }

export const RECALL_MINUTES = 5;

export function dueMemories(s: State, today: Day): Memory[] {
  return [...s.memories.values()].filter((m) => dueOn(m, s.settings.retention) <= today)
    .sort((a, b) => strength(a, today) - strength(b, today));
}
export const activeRoadmaps = (s: State, today: Day): StoredRoadmap[] =>
  s.roadmaps.filter((r) => !r.paused && (r.doc.start ?? r.savedOn) <= today);

function describeTask(s: State, r: StoredRoadmap, t: Task, unit: string): PlannedTask {
  const titles = new Map(allTasks(r.doc).map((x) => [x.id, x.title]));
  return { ...t, roadmap: r.id, roadmapTitle: r.doc.title, unit, waitingOn: t.after.filter((d) => !s.done.has(d)).map((d) => titles.get(d) ?? d) };
}
export function openTasks(s: State, r: StoredRoadmap): PlannedTask[] {
  return r.doc.units.flatMap((u) => u.tasks.filter((t) => !s.done.has(t.id)).map((t) => describeTask(s, r, t, u.title)));
}

/**
 * Fits the day to the time actually available. Missed work never piles up as a debt:
 * the queue simply continues from where it stopped, and finish dates move honestly.
 */
export function planDay(s: State, today: Day): Plan {
  const budget = s.settings.budget[weekday(today)] ?? 0;
  const used = s.layers.filter((l) => l.day === today).reduce((n, l) => n + l.minutes, 0);
  const doneToday = [...s.done.values()].filter((d) => d.day === today);
  const due = dueMemories(s, today);
  // Recall takes at most 40% of a day, weakest first, so a backlog cannot crowd out new work.
  const recalledToday = s.layers.filter((l) => l.day === today && l.kind === 'recall').length;
  const slots = Math.max(0, Math.max(1, Math.floor((budget * 0.4) / RECALL_MINUTES)) - recalledToday);
  const recall = budget ? due.slice(0, slots) : [];
  let left = budget - used - recall.length * RECALL_MINUTES;

  const queues = activeRoadmaps(s, today).map((r) => openTasks(s, r).filter((t) => !t.waitingOn.length));
  const order: PlannedTask[] = [];
  for (let i = 0; queues.some((q) => i < q.length); i++) for (const q of queues) if (q[i]) order.push(q[i]!);

  const tasks: PlannedTask[] = [];
  for (const t of order) {
    const nothingYet = !tasks.length && !doneToday.length;
    if (budget > 0 && (left >= t.minutes * 0.75 || nothingYet)) { tasks.push(t); left -= t.minutes; } else break;
  }
  return { budget, used, recall, tasks, next: order.slice(tasks.length, tasks.length + 6), doneToday, rest: budget === 0 };
}

/** When each roadmap would finish if every day's budget were met, shared evenly between roadmaps. */
export function plannedFinish(s: State, today: Day): Map<string, Day | null> {
  const left = new Map<string, number>();
  for (const r of s.roadmaps) if (!r.paused) left.set(r.id, openTasks(s, r).reduce((n, t) => n + t.minutes, 0));
  const out = new Map<string, Day | null>(s.roadmaps.map((r) => [r.id, null]));
  const start = new Map(s.roadmaps.map((r) => [r.id, r.doc.start ?? r.savedOn]));
  for (let i = 0; i < 3650 && left.size; i++) {
    const d = addDays(today, i);
    const running = [...left.keys()].filter((id) => start.get(id)! <= d);
    let pool = s.settings.budget[weekday(d)] ?? 0;
    for (const [n, id] of running.sort((a, b) => left.get(a)! - left.get(b)!).entries()) {
      const take = Math.min(left.get(id)!, pool / (running.length - n));
      pool -= take;
      left.set(id, left.get(id)! - take);
      if (left.get(id)! <= 0.01) { out.set(id, d); left.delete(id); }
    }
  }
  return out;
}
