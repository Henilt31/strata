import Link from 'next/link';
import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { roadmapProgress } from '@/engine/stats';
import { plannedFinish } from '@/engine/schedule';
import { duration, fullDay } from '@/engine/dates';
import { Empty, Meter, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Roadmaps' };
export default async function Roadmaps() {
  const { state: s, today } = await loadState();
  const finish = plannedFinish(s, today);
  return (
    <Page title="Roadmaps" aside={<Link href="/roadmaps/new" className="btn btn-main">Add roadmap</Link>}>
      {!s.roadmaps.length && <Empty>No roadmaps yet. Paste an outline, or <Link className="underline text-ink" href="/">choose a starter</Link>.</Empty>}
      <ul className="space-y-3">
        {s.roadmaps.map((r) => {
          const p = roadmapProgress(s, r.id), f = finish.get(r.id);
          return (
            <li key={r.id} className="sheet"><Link href={`/roadmaps/${r.id}`} className="block px-5 py-4 hover:bg-wash/50">
              <div className="flex justify-between gap-4 items-baseline"><h2>{r.doc.title}</h2><span className="text-muted whitespace-nowrap">{p.done} of {p.total}</span></div>
              {r.doc.summary && <p className="text-muted mt-1">{r.doc.summary}</p>}
              <div className="my-3"><Meter value={p.fraction} label={`${r.doc.title} progress`} /></div>
              <p className="text-sm text-muted">{r.paused ? 'Paused' : p.done === p.total ? 'Finished' : <>{duration(p.minutes - p.doneMinutes)} left{f && `, done by ${fullDay(f)} if you keep to your weekly time`}</>}</p>
            </Link></li>
          );
        })}
      </ul>
    </Page>
  );
}
