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
