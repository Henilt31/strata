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
