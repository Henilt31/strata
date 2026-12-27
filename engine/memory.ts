import type { Grade } from './events';
import { daysBetween, addDays, type Day } from './dates';

/**
 * A compact spaced-recall model using the FSRS power forgetting curve:
 *   R(t) = (1 + t / 9S)^-1, where S (stability) is the days until recall falls to 90%.
 */
export interface Memory { key: string; title: string; track: string; prompt: string; stability: number; last: Day; reviews: number; lapses: number }

const FIRST = [1, 1, 2.5, 5, 10]; // index = confidence 1–4
const GROWTH: Record<Exclude<Grade, 'forgot'>, number> = { hard: 1.35, good: 2.2, easy: 3.1 };

export const firstStability = (confidence: number) => FIRST[confidence] ?? 2.5;

export function strength(m: Pick<Memory, 'stability' | 'last'>, today: Day): number {
  return 1 / (1 + Math.max(0, daysBetween(m.last, today)) / (9 * m.stability));
}
/** Recalling something nearly forgotten strengthens it more than an early review does. */
export function grade(m: Memory, g: Grade, today: Day): Memory {
  const r = strength(m, today);
  const same = daysBetween(m.last, today) < 1;
  const stability = g === 'forgot' ? Math.max(1, m.stability * 0.35)
    : same ? m.stability : Math.min(365, m.stability * (1 + (GROWTH[g] - 1) * (0.6 + 4 * (1 - r))));
  return { ...m, stability, last: today, reviews: m.reviews + 1, lapses: m.lapses + (g === 'forgot' ? 1 : 0) };
}
export function dueOn(m: Memory, retention: number): Day {
  return addDays(m.last, Math.max(1, Math.round(9 * m.stability * (1 / retention - 1))));
}
