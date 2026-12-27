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
const plain = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
const normal = (s: string) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();

const EFFORT: Record<string, Effort> = { light: 'light', easy: 'light', steady: 'steady', medium: 'steady', deep: 'deep', hard: 'deep' };
const TRACK = /(?:^|\s)#([\p{L}][\p{L}\p{N}_-]*)(?=\s|$)/u;
const readTrack = (s: string) => s.replace(/[_-]/g, ' ').replace(/^./, (c) => c.toUpperCase());

export function parseRoadmap(source: string, key: string): Roadmap {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const out: Roadmap = { title: '', summary: '', start: null, units: [], warnings: [] };
  let i = 0;
  let defaultMinutes = 40;

  if (lines[0]?.trim() === '---') {
    const end = lines.findIndex((l, n) => n > 0 && l.trim() === '---');
    if (end > 0) {
      for (const l of lines.slice(1, end)) {
        const m = /^\s*(\w+)\s*:\s*(.+?)\s*$/.exec(l);
        if (!m) continue;
        const [, k, v] = m as unknown as [string, string, string];
        if (k === 'start') isDay(v) ? (out.start = v) : out.warnings.push(`"start: ${v}" is not a date like 2027-01-04, so it was ignored.`);
        if (k === 'minutes' && +v > 0) defaultMinutes = Math.min(960, +v);
        if (k === 'title') out.title = v;
      }
      i = end + 1;
    }
  }

  let phase = '', phaseTrack = '', unitTrack = '';
  let unit: Unit | null = null;
  let last: Task | null = null;
  let baseIndent = 0;
  let fenced = false;
  const anchors = new Map<string, string>();
  const seen = new Map<string, number>();
  const pending: { task: Task; refs: string[] }[] = [];

  const openUnit = (title: string) => { unit = { title, phase, tasks: [] }; out.units.push(unit); last = null; };

  for (; i < lines.length; i++) {
    const raw = lines[i]!;
    if (/^\s*(```|~~~)/.test(raw)) { fenced = !fenced; continue; }
    if (fenced) continue;

    const h = /^(#{1,6})\s+(.+?)\s*#*$/.exec(raw);
    if (h) {
      const level = h[1]!.length;
      const track = TRACK.exec(h[2]!)?.[1];
      const title = plain(h[2]!.replace(TRACK, ''));
      last = null;
      if (level === 1 && !out.title) { out.title = title; continue; }
      if (level <= 2) { phase = title; phaseTrack = track ? readTrack(track) : ''; unitTrack = ''; unit = null; }
      else { unitTrack = track ? readTrack(track) : ''; openUnit(title); }
      continue;
    }

    const item = /^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.+)$/.exec(raw);
    if (!item) {
      if (!out.units.length && !phase && !out.summary && raw.trim() && !/^([-|>*_]\s*){2,}/.test(raw.trim())) out.summary = plain(raw.replace(/^>\s*/, ''));
      continue;
    }
    const indent = item[1]!.replace(/\t/g, '    ').length;
    if (last && indent > baseIndent) { (last as Task).notes.push(plain(item[2]!)); continue; }
    baseIndent = indent;

    let body = item[2]!;
    const links: Task['links'] = [];
    body = body.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label: string, url: string) => { links.push({ label: plain(label), url }); return `\u0001${label}\u0002`; });
    // A link after the text is a reference, not part of the title. A link inside or instead of the text is.
    const bare = body.replace(/(\s*\u0001[^\u0002]*\u0002)+\s*$/, '');
    body = (/[\p{L}\p{N}]/u.test(bare.replace(/(^|\s)([~!#^]|after:)\S+/g, '')) ? bare : body).replace(/[\u0001\u0002]/g, '');
    let mins = defaultMinutes, effort: Effort = 'steady', anchor = '', track = '';
    const refs: string[] = [];
    // Marks inside `code` are content (`#include`, `~/bin`), so only text outside backticks is scanned.
    body = body.split(/(`[^`]*`)/).map((part) => part.startsWith('`') ? part : part
      .replace(/(^|\s)~(\d+(?:\.\d+)?)\s?(m|min|h|hr)\b/gi, (_, sp: string, n: string, u: string) => { mins = Math.min(960, Math.max(1, Math.round(+n * (u.toLowerCase().startsWith('h') ? 60 : 1)))); return sp; })
      .replace(/(^|\s)!(light|easy|steady|medium|deep|hard)\b/gi, (_, sp: string, e: string) => { effort = EFFORT[e.toLowerCase()]!; return sp; })
      .replace(/(^|\s)after:\^?([\w-]+)/gi, (_, sp: string, r: string) => { refs.push(r.toLowerCase()); return sp; })
      .replace(/(^|\s)\^([\w-]+)/g, (_, sp: string, a: string) => { anchor = a.toLowerCase(); return sp; })
      .replace(TRACK, (_, t: string) => { track = readTrack(t); return ' '; })).join('');

    const title = plain(body).replace(/^day \d+\s*[:.–—-]\s*/i, '');
    if (!title) continue;
    if (!unit) openUnit(phase || 'Tasks');

    // Identity comes from the anchor or the wording, not the position, so moving a task keeps its progress.
    const basis = anchor ? `^${anchor}` : normal(title) || title;
    const n = seen.get(basis) ?? 0;
    seen.set(basis, n + 1);
    if (anchor && n) out.warnings.push(`Line ${i + 1}: the anchor ^${anchor} is used more than once.`);
    const task: Task = {
      id: hash(`${key}|${basis}${n ? `|${n}` : ''}`), title, minutes: mins, effort, links, notes: [], after: [], line: i + 1,
      track: track || unitTrack || phaseTrack || 'General',
    };
    if (anchor && !n) anchors.set(anchor, task.id);
    if (refs.length) pending.push({ task, refs });
    unit!.tasks.push(task);
    last = task;
  }

  for (const { task, refs } of pending) for (const r of refs) {
    const target = anchors.get(r);
    if (!target) out.warnings.push(`Line ${task.line}: "after:${r}" points to an anchor that does not exist.`);
    else if (target !== task.id) task.after.push(target);
  }
  breakCycles(out);
  out.units = out.units.filter((u) => u.tasks.length);
  if (!out.title) out.title = 'Untitled roadmap';
  return out;
}

export const allTasks = (r: Roadmap): Task[] => r.units.flatMap((u) => u.tasks);

/** A dependency loop would lock its tasks forever, so the edge that closes one is dropped and reported. */
function breakCycles(r: Roadmap) {
  const byId = new Map(allTasks(r).map((t) => [t.id, t]));
  const state = new Map<string, 1 | 2>();
  const visit = (t: Task) => {
    state.set(t.id, 1);
    t.after = t.after.filter((d) => {
      if (state.get(d) === 1) { r.warnings.push(`Line ${t.line}: this dependency makes a loop, so it was ignored.`); return false; }
      if (!state.has(d)) visit(byId.get(d)!);
      return true;
    });
    state.set(t.id, 2);
  };
  for (const t of byId.values()) if (!state.has(t.id)) visit(t);
}

function similarity(a: string, b: string): number {
  const A = new Set(normal(a).split(' ')), B = new Set(normal(b).split(' '));
  let hit = 0;
  for (const w of A) if (B.has(w)) hit++;
  return (2 * hit) / (A.size + B.size);
}

export interface Diff { kept: number; added: Task[]; renamed: { from: Task; to: Task }[]; dropped: Task[] }

/** Compares two versions; tasks reworded but still recognisable are paired so progress follows them. */
export function diffRoadmaps(before: Roadmap | null, after: Roadmap): Diff {
  const old = before ? allTasks(before) : [], next = allTasks(after);
  const oldIds = new Set(old.map((t) => t.id)), nextIds = new Set(next.map((t) => t.id));
  let dropped = old.filter((t) => !nextIds.has(t.id));
  let added = next.filter((t) => !oldIds.has(t.id));
  const pairs = dropped.flatMap((from) => added.map((to) => ({ from, to, s: similarity(from.title, to.title) })))
    .filter((p) => p.s >= 0.6).sort((a, b) => b.s - a.s);
  const renamed: Diff['renamed'] = [];
  const used = new Set<string>();
  for (const { from, to } of pairs) {
    if (used.has(from.id) || used.has(to.id)) continue;
    used.add(from.id); used.add(to.id);
    renamed.push({ from, to });
  }
  dropped = dropped.filter((t) => !used.has(t.id));
  added = added.filter((t) => !used.has(t.id));
  return { kept: next.length - added.length - renamed.length, added, renamed, dropped };
}
