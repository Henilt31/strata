import { z } from 'zod';
import { isDay } from './dates';

/**
 * The ledger is a list of these events and nothing else. Points, rhythm, levels, the
 * schedule and every chart are computed from it, so none of them can drift out of sync.
 */
export const EFFORTS = ['light', 'steady', 'deep'] as const;
export type Effort = (typeof EFFORTS)[number];
export const GRADES = ['forgot', 'hard', 'good', 'easy'] as const;
export type Grade = (typeof GRADES)[number];
export const OUTCOMES = ['solo', 'hint', 'looked-up'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const BADGES = ['core', 'rhythm', 'depth', 'progress'] as const;
export type BadgeKind = (typeof BADGES)[number];

const text = (max: number) => z.string().trim().max(max);
const id = z.string().min(1).max(120);
const day = z.string().refine(isDay, 'Use a real date, YYYY-MM-DD');
const minutes = z.number().min(0).max(960);
const scale = z.number().int().min(1).max(5);
const url = z.string().trim().max(2000).refine((s) => {
  try { return ['http:', 'https:'].includes(new URL(s).protocol); } catch { return false; }
}, 'Enter a full http(s) link');

export function validTimezone(tz: string): boolean {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch { return false; }
}

export const settingsSchema = z.object({
  name: text(60),
  timezone: z.string().refine(validTimezone, 'Unknown timezone'),
  rolloverHour: z.number().int().min(0).max(8),
  /** Minutes available per weekday, Sunday first. 0 makes it a rest day. */
  budget: z.array(z.number().int().min(0).max(960)).length(7),
  metres: z.object({ light: z.number().min(1).max(100), steady: z.number().min(1).max(100), deep: z.number().min(1).max(100) }),
  /** Recall is scheduled for when predicted memory drops to this probability. */
  retention: z.number().min(0.7).max(0.97),
  badges: z.object({ core: z.boolean(), rhythm: z.boolean(), depth: z.boolean(), progress: z.boolean() }),
});
export type Settings = z.infer<typeof settingsSchema>;

/** What a client may ask for. The server adds ids, dates and snapshots. */
export const commandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('task.done'), task: id, minutes: minutes.optional(), confidence: z.number().int().min(1).max(4), note: text(1000).default('') }),
  z.object({ type: z.literal('recall.graded'), memory: id, grade: z.enum(GRADES) }),
  z.object({ type: z.literal('session.logged'), minutes: minutes.min(1), task: id.optional(), note: text(500).default('') }),
  z.object({
    type: z.literal('practice.logged'), title: text(200).min(1), url: url.optional(), pattern: text(60).min(1),
    level: z.enum(['easy', 'medium', 'hard']), outcome: z.enum(OUTCOMES), minutes: minutes.min(1), takeaway: text(1000).default(''),
  }),
  z.object({
    type: z.literal('day.reviewed'), date: day, learned: text(4000).default(''), blocked: text(2000).default(''),
    mood: scale, energy: scale, focus: scale, sleep: z.number().min(0).max(24),
  }),
  z.object({ type: z.literal('week.reviewed'), week: day, wins: text(3000).default(''), struggles: text(3000).default(''), lesson: text(3000).default(''), next: text(3000).default('') }),
  z.object({ type: z.literal('resource.added'), title: text(200).min(1), url, track: text(60).default('General'), note: text(500).default('') }),
  z.object({ type: z.literal('resource.marked'), resource: id, state: z.enum(['queued', 'reading', 'finished']) }),
  z.object({ type: z.literal('roadmap.saved'), roadmap: id.optional(), source: z.string().min(1).max(200_000) }),
  z.object({ type: z.literal('roadmap.paused'), roadmap: id, paused: z.boolean() }),
  z.object({ type: z.literal('roadmap.removed'), roadmap: id }),
  z.object({ type: z.literal('settings.changed'), patch: settingsSchema.partial() }),
  z.object({ type: z.literal('void'), target: id }),
]);
export type Command = z.infer<typeof commandSchema>;
type C<T extends Command['type']> = Extract<Command, { type: T }>;

/** Snapshots keep history readable after a roadmap is edited or removed. */
interface Snapshot { title: string; track: string }
export type EventBody =
  | (C<'task.done'> & Snapshot & { minutes: number; effort: Effort; roadmap: string })
  | (C<'recall.graded'> & Snapshot)
  | (C<'session.logged'> & Snapshot)
  | (Extract<Command, { type: 'roadmap.saved' }> & { roadmap: string; title: string; remap: Record<string, string> })
  | C<'practice.logged'> | C<'day.reviewed'> | C<'week.reviewed'> | C<'resource.added'> | C<'resource.marked'>
  | (C<'roadmap.paused'> & { title: string }) | (C<'roadmap.removed'> & { title: string })
  | C<'settings.changed'> | (C<'void'> & { title: string });

export type LedgerEvent = { id: string; at: string; day: string } & EventBody;

export function describe(e: EventBody): string {
  switch (e.type) {
    case 'task.done': return `Finish: ${e.title}`;
    case 'recall.graded': return `Recall (${e.grade}): ${e.title}`;
    case 'session.logged': return `Study ${Math.round(e.minutes)}m: ${e.title}`;
    case 'practice.logged': return `Practice (${e.outcome}): ${e.title}`;
    case 'day.reviewed': return `Review day ${e.date}`;
    case 'week.reviewed': return `Review week of ${e.week}`;
    case 'resource.added': return `Shelve: ${e.title}`;
    case 'resource.marked': return `Mark resource ${e.state}`;
    case 'roadmap.saved': return `Save roadmap: ${e.title}`;
    case 'roadmap.paused': return `${e.paused ? 'Pause' : 'Resume'} roadmap: ${e.title}`;
    case 'roadmap.removed': return `Remove roadmap: ${e.title}`;
    case 'settings.changed': return `Change settings: ${Object.keys(e.patch).join(', ')}`;
    case 'void': return `Undo: ${e.title}`;
  }
}
