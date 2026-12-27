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
