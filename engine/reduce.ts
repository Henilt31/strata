import type { LedgerEvent, Settings, Effort } from './events';
import { parseRoadmap, allTasks, type Roadmap, type Task } from './roadmap';
import { firstStability, grade, type Memory } from './memory';
import type { Day } from './dates';

export interface Done { task: string; roadmap: string; title: string; track: string; effort: Effort; minutes: number; day: Day; at: string; event: string; note: string }
export interface Layer { day: Day; at: string; track: string; title: string; minutes: number; metres: number; kind: 'task' | 'recall' | 'study' | 'practice'; memory?: string; event: string }
export interface StoredRoadmap { id: string; source: string; doc: Roadmap; paused: boolean; savedOn: Day }
type Of<T extends LedgerEvent['type']> = Extract<LedgerEvent, { type: T }>;

export interface State {
  settings: Settings;
  roadmaps: StoredRoadmap[];
  done: Map<string, Done>;
  memories: Map<string, Memory>;
  layers: Layer[];
  practice: Of<'practice.logged'>[];
  reviews: Map<Day, Of<'day.reviewed'>>;
  weeks: Map<Day, Of<'week.reviewed'>>;
  resources: (Of<'resource.added'> & { state: 'queued' | 'reading' | 'finished' })[];
  /** Tracks in the order they first appeared, so a track keeps its colour for good. */
  tracks: string[];
  metres: number;
}

export const defaults = (timezone = 'UTC'): Settings => ({
  name: '', timezone, rolloverHour: 4, budget: [60, 60, 60, 60, 60, 60, 60],
  metres: { light: 4, steady: 8, deep: 14 }, retention: 0.9,
  badges: { core: false, rhythm: false, depth: false, progress: false },
});

const PRACTICE = { solo: 6, hint: 4, 'looked-up': 2 } as const;

/** Undo is itself an event, and can be undone. Walking backwards settles chains of any length. */
export function voidedIds(events: LedgerEvent[]): Set<string> {
  const voided = new Set<string>();
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]!;
    if (e.type === 'void' && !voided.has(e.id)) voided.add(e.target);
  }
  return voided;
}

export function reduce(events: LedgerEvent[], timezone?: string): State {
  const voided = voidedIds(events);
  const live = events.filter((e) => e.type !== 'void' && !voided.has(e.id));
  const s: State = {
    settings: defaults(timezone), roadmaps: [], done: new Map(), memories: new Map(), layers: [], practice: [],
    reviews: new Map(), weeks: new Map(), resources: [], tracks: [], metres: 0,
  };
  // Settings first: changing what a task is worth re-values the whole record consistently.
  for (const e of live) if (e.type === 'settings.changed') s.settings = { ...s.settings, ...e.patch };

  const track = (t: string) => { if (!s.tracks.includes(t)) s.tracks.push(t); };
  const lay = (l: Layer) => { track(l.track); s.layers.push(l); s.metres += l.metres; };
  const timed = new Map<string, number>();

  for (const e of live) switch (e.type) {
    case 'roadmap.saved': {
      const doc = parseRoadmap(e.source, e.roadmap);
      const at = s.roadmaps.findIndex((r) => r.id === e.roadmap);
      if (at >= 0) s.roadmaps[at] = { ...s.roadmaps[at]!, source: e.source, doc };
      else s.roadmaps.push({ id: e.roadmap, source: e.source, doc, paused: false, savedOn: e.day });
      allTasks(doc).forEach((t) => track(t.track));
      // Read every old value before writing, so tasks that swap names do not overwrite each other.
      const moves = Object.entries(e.remap).map(([from, to]) => ({ from, to, d: s.done.get(from), m: s.memories.get(`task:${from}`) }));
      for (const { from } of moves) { s.done.delete(from); s.memories.delete(`task:${from}`); }
      for (const { to, d, m } of moves) {
        if (d) s.done.set(to, { ...d, task: to });
        if (m) s.memories.set(`task:${to}`, { ...m, key: `task:${to}` });
      }
      break;
    }
    case 'roadmap.paused': { const r = s.roadmaps.find((x) => x.id === e.roadmap); if (r) r.paused = e.paused; break; }
    case 'roadmap.removed': s.roadmaps = s.roadmaps.filter((r) => r.id !== e.roadmap); break;
    case 'task.done': {
      if (s.done.has(e.task)) break;
      s.done.set(e.task, { task: e.task, roadmap: e.roadmap, title: e.title, track: e.track, effort: e.effort, minutes: e.minutes, day: e.day, at: e.at, event: e.id, note: e.note });
      const key = `task:${e.task}`;
      s.memories.set(key, { key, title: e.title, track: e.track, prompt: e.note, stability: firstStability(e.confidence), last: e.day, reviews: 0, lapses: 0 });
      // Minutes already recorded by the timer are not counted a second time.
      lay({ day: e.day, at: e.at, track: e.track, title: e.title, minutes: Math.max(0, e.minutes - (timed.get(e.task) ?? 0)), metres: s.settings.metres[e.effort], kind: 'task', memory: key, event: e.id });
      break;
    }
    case 'session.logged':
      if (e.task) timed.set(e.task, (timed.get(e.task) ?? 0) + e.minutes);
      lay({ day: e.day, at: e.at, track: e.track, title: e.title, minutes: e.minutes, metres: e.task ? 0 : Math.round(e.minutes / 15), kind: 'study', event: e.id });
      break;
    case 'practice.logged': {
      s.practice.push(e);
      const key = `practice:${e.id}`;
      s.memories.set(key, { key, title: e.title, track: 'Practice', prompt: e.takeaway, stability: firstStability({ solo: 4, hint: 2, 'looked-up': 1 }[e.outcome]), last: e.day, reviews: 0, lapses: 0 });
      lay({ day: e.day, at: e.at, track: 'Practice', title: e.title, minutes: e.minutes, metres: PRACTICE[e.outcome], kind: 'practice', memory: key, event: e.id });
      break;
    }
    case 'recall.graded': {
      const m = s.memories.get(e.memory);
      if (!m) break;
      s.memories.set(e.memory, grade(m, e.grade, e.day));
      lay({ day: e.day, at: e.at, track: e.track, title: e.title, minutes: 5, metres: e.grade === 'forgot' ? 1 : 2, kind: 'recall', memory: e.memory, event: e.id });
      break;
    }
    case 'day.reviewed': s.reviews.set(e.date, e); break;
    case 'week.reviewed': s.weeks.set(e.week, e); break;
    case 'resource.added': s.resources.push({ ...e, state: 'queued' }); track(e.track); break;
    case 'resource.marked': { const r = s.resources.find((x) => x.id === e.resource); if (r) r.state = e.state; break; }
  }
  return s;
}

export function findTask(s: State, id: string): { task: Task; roadmap: StoredRoadmap } | null {
  for (const roadmap of s.roadmaps) for (const task of allTasks(roadmap.doc)) if (task.id === id) return { task, roadmap };
  return null;
}
