import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadState } from '@/server/ledger';
import { openTasks } from '@/engine/schedule';
import { roadmapProgress } from '@/engine/stats';
import { duration, shortDay } from '@/engine/dates';
import { DoneRow, TaskRow } from '@/components/TaskRow';
import { RecordButton } from '@/components/Record';
import { RoadmapMap } from '@/components/RoadmapMap';
import { Meter, Page } from '@/components/ui';

export default async function RoadmapPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ view?: string }> }) {
  const id = decodeURIComponent((await params).id), map = (await searchParams).view === 'map';
  const { state: s } = await loadState();
  const r = s.roadmaps.find((x) => x.id === id);
  if (!r) notFound();
  const p = roadmapProgress(s, id), open = new Map(openTasks(s, r).map((t) => [t.id, t]));
  const href = `/roadmaps/${encodeURIComponent(id)}`;
  let phase = '';
  return (
    <Page title={r.doc.title} aside={
      <div className="flex flex-wrap gap-2">
        <div className="flex"><Link className={`btn rounded-r-none ${map ? '' : 'btn-main'}`} href={href}>List</Link><Link className={`btn rounded-l-none border-l-0 ${map ? 'btn-main' : ''}`} href={`${href}?view=map`}>Map</Link></div>
        <Link className="btn" href={`${href}/edit`}>Edit</Link>
        <RecordButton command={{ type: 'roadmap.paused', roadmap: id, paused: !r.paused }} said={r.paused ? 'Resumed' : 'Paused'}>{r.paused ? 'Resume' : 'Pause'}</RecordButton>
        <RecordButton className="btn btn-quiet" command={{ type: 'roadmap.removed', roadmap: id }} said="Roadmap removed" goto="/roadmaps" confirm={`Remove “${r.doc.title}”? Finished work stays in your record, and you can undo this from the ledger.`}>Remove</RecordButton>
      </div>}>
      <div className="max-w-md mb-7"><Meter value={p.fraction} label="Progress" /><p className="text-sm text-muted mt-1.5">{p.done} of {p.total} tasks, {duration(p.minutes - p.doneMinutes)} left{r.paused && '. Paused: nothing from here is scheduled'}</p></div>
      {map ? <RoadmapMap roadmap={r.doc} state={s} /> : r.doc.units.map((u, i) => {
        const head = u.phase && u.phase !== phase && u.phase !== u.title ? (phase = u.phase) : null;
        const finished = u.tasks.filter((t) => s.done.has(t.id)).length;
        return (
          <section key={i} className="mb-6">
            {head && <h2 className="text-2xl mt-9 mb-4 pb-2 border-b-2 border-ink">{head}</h2>}
            <div className="flex justify-between items-baseline mb-1.5"><h3 className="font-semibold">{u.title}</h3><span className="text-sm text-muted">{finished} of {u.tasks.length}</span></div>
            <ul className="sheet">{u.tasks.map((t) => {
              const d = s.done.get(t.id);
              return d ? <DoneRow key={t.id} title={t.title} event={d.event} detail={`${shortDay(d.day)}, ${duration(d.minutes)}`} /> : <TaskRow key={t.id} task={open.get(t.id)!} tracks={s.tracks} metres={s.settings.metres[t.effort]} />;
            })}</ul>
          </section>
        );
      })}
    </Page>
  );
}
