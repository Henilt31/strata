import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { duration, shortDay } from '@/engine/dates';
import { PracticeForm } from '@/components/PracticeForm';
import { RecordButton } from '@/components/Record';
import { Empty, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Practice' };
const SAID = { solo: 'Solved alone', hint: 'Needed a hint', 'looked-up': 'Looked it up' };
export default async function Practice() {
  const { state: s } = await loadState();
  const by = new Map<string, typeof s.practice>();
  for (const p of s.practice) { const k = [...by.keys()].find((x) => x.toLowerCase() === p.pattern.toLowerCase()) ?? p.pattern; by.set(k, [...(by.get(k) ?? []), p]); }
  const patterns = [...by].map(([name, ps]) => ({ name, n: ps.length, solo: ps.filter((p) => p.outcome === 'solo').length })).sort((a, b) => a.solo / a.n - b.solo / b.n || b.n - a.n);
  return (
    <Page title="Practice">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_17rem] gap-8">
        <div><PracticeForm patterns={[...by.keys()]} />
          <h2 className="mt-9 mb-2">Solved</h2>
          {s.practice.length ? <ul className="sheet">{[...s.practice].reverse().map((p) => (
            <li key={p.id} className="flex gap-4 items-start px-4 py-3 border-b border-line last:border-0"><div className="flex-1 min-w-0">
              <p className="font-medium">{p.url ? <a href={p.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{p.title}</a> : p.title}</p>
              <p className="text-sm text-muted">{shortDay(p.day)}, {p.pattern}, {p.level}, {duration(p.minutes)}. {SAID[p.outcome]}</p>{p.takeaway && <p className="text-sm mt-1">{p.takeaway}</p>}</div>
              <RecordButton className="btn btn-quiet" command={{ type: 'void', target: p.id }} said="Undone" label={`Undo ${p.title}`}>Undo</RecordButton></li>
          ))}</ul> : <Empty>Log a problem from anywhere: LeetCode, a textbook, a kata. Each one comes back in Recall.</Empty>}
        </div>
        <aside><h2 className="mb-2">Weakest patterns</h2>
          {patterns.length ? <ul>{patterns.map((p) => <li key={p.name} className="flex justify-between gap-3 border-b border-line py-2"><span>{p.name}</span><span className="text-muted whitespace-nowrap">{p.solo} of {p.n} alone</span></li>)}</ul> : <p className="text-muted">Shows which patterns you still need help with.</p>}
        </aside>
      </div>
    </Page>
  );
}
