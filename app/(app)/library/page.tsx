import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { allTasks } from '@/engine/roadmap';
import { ResourceForm, ResourceState } from '@/components/ResourceForm';
import { RecordButton } from '@/components/Record';
import { TrackTag } from '@/components/Patterns';
import { Empty, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Library' };
const ORDER = { reading: 0, queued: 1, finished: 2 };
export default async function Library() {
  const { state: s } = await loadState();
  const mine = [...s.resources].sort((a, b) => ORDER[a.state] - ORDER[b.state]);
  const linked = new Map(s.roadmaps.flatMap((r) => allTasks(r.doc).flatMap((t) => t.links.map((l) => [l.url, { ...l, task: t.title, track: t.track }] as const))));
  return (
    <Page title="Library">
      <ResourceForm tracks={s.tracks} />
      <h2 className="mt-9 mb-2">Your shelf</h2>
      {mine.length ? <ul className="sheet">{mine.map((r) => (
        <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3 border-b border-line last:border-0"><div className="flex-1 min-w-52"><a href={r.url} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">{r.title}</a><p className="text-sm text-muted flex flex-wrap gap-x-3"><TrackTag tracks={s.tracks} track={r.track} /><span>{new URL(r.url).hostname.replace(/^www\./, '')}</span></p>{r.note && <p className="text-sm mt-0.5">{r.note}</p>}</div>
          <ResourceState id={r.id} state={r.state} title={r.title} /><RecordButton className="btn btn-quiet" command={{ type: 'void', target: r.id }} said={`Removed ${r.title}`} label={`Remove ${r.title}`}>Remove</RecordButton></li>
      ))}</ul> : <Empty>Save a book, video or article you mean to use.</Empty>}
      {linked.size > 0 && <><h2 className="mt-9 mb-2">From your roadmaps</h2><ul className="sheet">{[...linked.values()].map((l) => <li key={l.url} className="px-4 py-2.5 border-b border-line last:border-0"><a href={l.url} target="_blank" rel="noreferrer" className="font-medium underline underline-offset-2">{l.label}</a><p className="text-sm text-muted">{l.task}</p></li>)}</ul></>}
    </Page>
  );
}
