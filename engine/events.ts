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
