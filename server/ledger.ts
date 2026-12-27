import { randomUUID } from 'node:crypto';
import { open, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { cache } from 'react';
import { describe, type Command, type EventBody, type LedgerEvent } from '@/engine/events';
import { findTask, reduce, voidedIds, type State } from '@/engine/reduce';
import { allTasks, diffRoadmaps, parseRoadmap, slugify } from '@/engine/roadmap';
import { localDay } from '@/engine/dates';
import { autopush, commit, dataDir, ensureRepo } from './git';

export class Refused extends Error {}
export interface Ledger { events: LedgerEvent[]; damaged: { file: string; line: number }[] }

const systemZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export async function readLedger(): Promise<Ledger> {
  const dir = path.join(dataDir(), 'events');
  const files = (await readdir(dir).catch(() => [])).filter((f) => /^\d{4}-\d{2}\.jsonl$/.test(f)).sort();
  const out: Ledger = { events: [], damaged: [] };
  const ids = new Set<string>();
  for (const file of files) {
    const lines = (await readFile(path.join(dir, file), 'utf8')).split('\n');
    lines.forEach((line, i) => {
      if (!line.trim()) return;
      try {
        const e = JSON.parse(line) as LedgerEvent;
        if (!e.id || !e.type || !e.day) throw new Error();
        if (!ids.has(e.id)) { ids.add(e.id); out.events.push(e); }
      } catch { out.damaged.push({ file, line: i + 1 }); }
    });
  }
  return out;
}

export const loadLedger = cache(readLedger);
export const loadState = cache(async (): Promise<{ state: State; today: string; events: LedgerEvent[] }> => {
  const { events } = await loadLedger();
  const state = reduce(events, systemZone());
  return { state, events, today: localDay(new Date(), state.settings.timezone, state.settings.rolloverHour) };
});

/** Checks a request against the current record and fills in what the client must not decide. */
export function resolve(c: Command, s: State, events: LedgerEvent[], today: string): EventBody {
  switch (c.type) {
    case 'task.done': {
      const hit = findTask(s, c.task);
      if (!hit) throw new Refused('That task is no longer in a roadmap.');
      if (s.done.has(c.task)) throw new Refused('That task is already finished.');
      if (hit.task.after.some((d) => !s.done.has(d))) throw new Refused('Finish the tasks it depends on first.');
      const timed = events.reduce((n, e) => (e.type === 'session.logged' && e.task === c.task ? n + e.minutes : n), 0);
      return { ...c, minutes: c.minutes ?? (timed || hit.task.minutes), title: hit.task.title, track: hit.task.track, effort: hit.task.effort, roadmap: hit.roadmap.id };
    }
    case 'recall.graded': {
      const m = s.memories.get(c.memory);
      if (!m) throw new Refused('There is nothing to recall there.');
      return { ...c, title: m.title, track: m.track };
    }
    case 'session.logged': {
      const hit = c.task ? findTask(s, c.task) : null;
      return { ...c, task: hit ? c.task : undefined, title: hit?.task.title ?? (c.note || 'Open study'), track: hit?.task.track ?? 'General' };
    }
    case 'roadmap.saved': {
      const existing = c.roadmap ? s.roadmaps.find((r) => r.id === c.roadmap) : undefined;
      if (c.roadmap && !existing) throw new Refused('That roadmap no longer exists.');
      let key = c.roadmap ?? '';
      if (!key) {
        const base = slugify(parseRoadmap(c.source, 'x').title) || 'roadmap';
        const taken = new Set(events.flatMap((e) => (e.type === 'roadmap.saved' ? [e.roadmap] : [])));
        for (let n = 1; !key || taken.has(key); n++) key = n === 1 ? base : `${base}-${n}`;
      }
      const doc = parseRoadmap(c.source, key);
      if (!allTasks(doc).length) throw new Refused('No tasks found. Add list items like "- Read chapter one".');
      const remap = Object.fromEntries(diffRoadmaps(existing?.doc ?? null, doc).renamed.map(({ from, to }) => [from.id, to.id]));
      return { ...c, roadmap: key, title: doc.title, remap };
    }
    case 'roadmap.paused': case 'roadmap.removed': {
      const r = s.roadmaps.find((x) => x.id === c.roadmap);
      if (!r) throw new Refused('That roadmap no longer exists.');
      return { ...c, title: r.doc.title };
    }
    case 'day.reviewed':
      if (c.date > today) throw new Refused('That day has not happened yet.');
      return c;
    case 'resource.marked':
      if (!s.resources.some((r) => r.id === c.resource)) throw new Refused('That resource is no longer on the shelf.');
      return c;
    case 'void': {
      const target = events.find((e) => e.id === c.target);
      if (!target) throw new Refused('That entry does not exist.');
      if (voidedIds(events).has(c.target)) throw new Refused('That entry is already undone.');
      return { ...c, title: describe(target) };
    }
    default: return c;
  }
}

// Next bundles pages and routes separately; the lock has to be shared across the whole process.
const shared = globalThis as unknown as { __strataLock?: Promise<unknown> };

/** Serialised read → check → append → commit, so simultaneous requests cannot overwrite each other. */
export function record(c: Command): Promise<{ event: LedgerEvent; hash: string | null; gitError: string | null }> {
  const run = async () => {
    const { events } = await readLedger();
    const s = reduce(events, systemZone());
    const now = new Date();
    const today = localDay(now, s.settings.timezone, s.settings.rolloverHour);
    const event = { id: randomUUID(), at: now.toISOString(), day: today, ...resolve(c, s, events, today) } as LedgerEvent;
    await ensureRepo();
    const file = path.join(dataDir(), 'events', `${event.at.slice(0, 7)}.jsonl`);
    const f = await open(file, 'a+');
    try {
      const { size } = await f.stat();
      // If a crash left half a line behind, start a fresh one rather than corrupting this entry too.
      const torn = size > 0 && (await f.read(Buffer.alloc(1), 0, 1, size - 1)).buffer[0] !== 10;
      await f.appendFile(`${torn ? '\n' : ''}${JSON.stringify(event)}\n`);
      await f.sync();
    } finally { await f.close(); }
    const { hash, error } = await commit(describe(event));
    void autopush();
    return { event, hash, gitError: error };
  };
  const next = (shared.__strataLock ?? Promise.resolve()).then(run, run);
  shared.__strataLock = next.catch(() => {});
  return next;
}
