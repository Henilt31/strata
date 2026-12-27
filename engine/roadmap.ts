import type { Effort } from './events';
import { isDay } from './dates';

/**
 * Compiles any reasonable Markdown outline into a roadmap. No per-roadmap code:
 *   #      title            ##  phase            ### unit
 *   - or 1. a task (indented items become notes on the task above)
 * Optional inline marks: ~45m  !light|!steady|!deep  #track  ^anchor  after:anchor  [text](url)
 */
export interface Task {
  id: string; title: string; track: string; minutes: number; effort: Effort;
  after: string[]; links: { label: string; url: string }[]; notes: string[]; line: number;
}
export interface Unit { title: string; phase: string; tasks: Task[] }
export interface Roadmap { title: string; summary: string; start: string | null; units: Unit[]; warnings: string[] }

/** 64-bit FNV-1a as hex; pure so the browser preview and the server agree. */
export function hash(s: string): string {
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & 0xffffffffffffffffn;
  return h.toString(16).padStart(16, '0').slice(0, 12);
}
export function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60);
}
