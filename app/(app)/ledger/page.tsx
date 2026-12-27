import Link from 'next/link';
import type { Metadata } from 'next';
import { loadLedger, loadState } from '@/server/ledger';
import { commitsByEvent } from '@/server/git';
import { voidedIds } from '@/engine/reduce';
import { describe } from '@/engine/events';
import { longDay } from '@/engine/dates';
import { RecordButton } from '@/components/Record';
import { Empty, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Ledger' };
const SIZE = 100;
export default async function LedgerPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const [{ events, damaged }, { state }, hashes] = await Promise.all([loadLedger(), loadState(), commitsByEvent()]);
  const voided = voidedIds(events), pages = Math.max(1, Math.ceil(events.length / SIZE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number((await searchParams).page)) || 1));
  const shown = [...events].reverse().slice((page - 1) * SIZE, page * SIZE);
  const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: state.settings.timezone });
  const days = new Map<string, typeof shown>();
  for (const e of shown) days.set(e.day, [...(days.get(e.day) ?? []), e]);
  return (
    <Page title="Ledger" aside={events.length > 0 && <a className="btn" href="/api/export">Export everything</a>}>
      <p className="text-muted mb-6 max-w-prose">Every entry is one git commit. Nothing is ever edited or deleted: undoing adds an entry that cancels the old one.</p>
      {damaged.length > 0 && <p role="alert" className="border-l-2 border-flag pl-3 mb-6">{damaged.length} unreadable {damaged.length === 1 ? 'line was' : 'lines were'} skipped: {damaged.map((d) => `${d.file} line ${d.line}`).join(', ')}. The rest of your record is intact.</p>}
      {!events.length && <Empty>Nothing recorded yet.</Empty>}
      {[...days].map(([d, es]) => (
        <section key={d} className="mb-7"><h2 className="mb-1.5">{longDay(d)}</h2>
          <ul className="sheet">{es.map((e) => { const off = voided.has(e.id); return (
            <li key={e.id} className="flex items-center gap-3 sm:gap-4 px-4 py-2 border-b border-line last:border-0"><span className="text-sm text-muted">{time.format(new Date(e.at))}</span><span className={`flex-1 min-w-0 break-words ${off ? 'line-through text-muted' : ''}`}>{describe(e)}</span>
              <code className="font-mono text-xs text-muted hidden sm:block">{hashes.get(e.id) ?? 'uncommitted'}</code>
              <span className="w-16 text-right">{!off && <RecordButton className="btn btn-quiet px-2" command={{ type: 'void', target: e.id }} said={e.type === 'void' ? 'Restored' : 'Undone'} label={`${e.type === 'void' ? 'Redo' : 'Undo'}: ${describe(e)}`}>{e.type === 'void' ? 'Redo' : 'Undo'}</RecordButton>}</span></li>
          ); })}</ul></section>
      ))}
      {pages > 1 && <nav className="flex gap-2 items-center" aria-label="Pages">{page > 1 && <Link className="btn" href={`/ledger?page=${page - 1}`}>Newer</Link>}<span className="text-muted">Page {page} of {pages}</span>{page < pages && <Link className="btn" href={`/ledger?page=${page + 1}`}>Older</Link>}</nav>}
    </Page>
  );
}
