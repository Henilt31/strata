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

const shared = globalThis as unknown as { __strataInsights?: { key: string; value: Insights } };

/** Statistics run in Python (standard library only) on this machine. */
export async function insights(s: State, today: Day): Promise<InsightResult> {
  const input = JSON.stringify(insightInput(s, today));
  if (shared.__strataInsights?.key === input) return { ok: true, data: shared.__strataInsights.value };
  const bin = process.env.STRATA_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
  try {
    const out = await new Promise<string>((resolve, reject) => {
      const p = spawn(/* turbopackIgnore: true */ bin, ['-I', path.join(/* turbopackIgnore: true */ process.cwd(), 'analysis', 'insights.py')], { windowsHide: true, timeout: 20_000 });
      let o = '', e = '';
      p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (e += d));
      p.on('error', reject);
      p.on('close', (code) => (code === 0 ? resolve(o) : reject(new Error(e.trim().split('\n').at(-1) || `Python stopped with code ${code}`))));
      p.stdin.on('error', () => {});
      p.stdin.end(input);
    });
    const value = JSON.parse(out) as Insights;
    shared.__strataInsights = { key: input, value };
    return { ok: true, data: value };
  } catch (e) {
    return { ok: false, error: (e as NodeJS.ErrnoException).code === 'ENOENT' ? `Python was not found (tried "${bin}"). Install Python 3.9+ or set STRATA_PYTHON.` : (e as Error).message };
  }
}
