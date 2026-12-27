import { spawn } from 'node:child_process';
import path from 'node:path';
import type { State } from '@/engine/reduce';
import { activeRoadmaps, openTasks } from '@/engine/schedule';
import { addDays, type Day } from '@/engine/dates';

export interface Forecast { roadmap: string; early: Day | null; likely: Day | null; late: Day | null }
export interface Link { a: string; b: string; n: number; rho: number; p: number; verdict: 'clear' | 'none' }
export interface Insights { forecast: { ready: boolean; days: number; need: number; roadmaps: Forecast[] }; links: { ready: boolean; days: number; need: number; pairs: Link[] } }
export type InsightResult = { ok: true; data: Insights } | { ok: false; error: string };

export function insightInput(s: State, today: Day) {
  const first = s.layers.map((l) => l.day).sort()[0];
  const days = [];
  if (first) for (let d = first; d <= today; d = addDays(d, 1)) {
    const ls = s.layers.filter((l) => l.day === d), r = s.reviews.get(d);
    days.push({ day: d, minutes: ls.reduce((n, l) => n + l.minutes, 0), finished: ls.filter((l) => l.kind === 'task').length, ...(r && { mood: r.mood, energy: r.energy, focus: r.focus, sleep: r.sleep }) });
  }
  return {
    today, days,
    roadmaps: activeRoadmaps(s, today).map((r) => ({ roadmap: r.id, remaining: openTasks(s, r).reduce((n, t) => n + t.minutes, 0) })).filter((r) => r.remaining > 0),
  };
}
