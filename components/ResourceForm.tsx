'use client';
import { useRef } from 'react';
import { useStrata } from './Provider';

export function ResourceForm({ tracks }: { tracks: string[] }) {
  const { record } = useStrata();
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} className="sheet p-5 grid sm:grid-cols-2 gap-4" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '').trim();
      if (await record({ type: 'resource.added', title: v('title'), url: v('url'), track: v('track') || 'General', note: v('note') }, 'Added to your shelf')) form.current?.reset();
    }}>
      <label><span className="lbl">Title</span><input name="title" className="field" required maxLength={200} /></label>
      <label><span className="lbl">Link</span><input name="url" type="url" className="field" required placeholder="https://" /></label>
      <label><span className="lbl">Track</span><input name="track" className="field" list="tracks" maxLength={60} placeholder="General" /><datalist id="tracks">{tracks.map((t) => <option key={t} value={t} />)}</datalist></label>
      <label><span className="lbl">Why it is worth keeping</span><input name="note" className="field" maxLength={500} /></label>
      <div><button className="btn btn-main">Add to shelf</button></div>
    </form>
  );
}
export function ResourceState({ id, state, title }: { id: string; state: 'queued' | 'reading' | 'finished'; title: string }) {
  const { record } = useStrata();
  return <select className="field w-32!" aria-label={`Status of ${title}`} value={state} onChange={(e) => record({ type: 'resource.marked', resource: id, state: e.target.value as 'queued' }, 'Status saved')}><option value="queued">To do</option><option value="reading">In progress</option><option value="finished">Finished</option></select>;
}
