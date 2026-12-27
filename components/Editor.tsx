'use client';
import { useDeferredValue, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { allTasks, diffRoadmaps, parseRoadmap } from '@/engine/roadmap';
import { duration } from '@/engine/dates';
import { useStrata } from './Provider';

const EXAMPLE = `# My roadmap
> One line on what you want to be able to do.

## First phase #topic
### Week 1
- Something small to start with ~30m !light ^basics
- Something harder that builds on it ~1.5h !deep after:basics
`;

export function Editor({ id, before }: { id?: string; before: string }) {
  const { record } = useStrata();
  const router = useRouter();
  const [text, setText] = useState(before || EXAMPLE);
  const [busy, setBusy] = useState(false);
  const live = useDeferredValue(text);
  const old = useMemo(() => (id ? parseRoadmap(before, id) : null), [id, before]);
  const doc = useMemo(() => parseRoadmap(live, id ?? 'new'), [live, id]);
  const diff = useMemo(() => diffRoadmaps(old, doc), [old, doc]);
  const tasks = allTasks(doc);
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div>
        <label htmlFor="src" className="lbl">Outline in Markdown</label>
        <textarea id="src" className="field font-mono text-[13px] leading-relaxed h-[60vh] resize-y" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2 mt-3">
          <button className="btn btn-main" disabled={busy || !tasks.length || text === before} onClick={async () => {
            setBusy(true);
            const saved = await record({ type: 'roadmap.saved', roadmap: id, source: text }, id ? 'Roadmap updated' : `Added ${doc.title}`);
            setBusy(false);
            if (saved) router.push(`/roadmaps/${encodeURIComponent(saved.roadmap!)}`);
          }}>{id ? 'Save changes' : 'Add roadmap'}</button>
          <button className="btn btn-quiet" onClick={() => router.back()}>Cancel</button>
        </div>
        <details className="mt-5"><summary className="font-semibold">Optional marks</summary>
          <dl className="mt-2 grid grid-cols-[8.5rem_1fr] gap-y-1.5 text-sm [&_dt]:font-mono [&_dd]:text-muted">
            <dt>~45m ~2h</dt><dd>Time estimate (40m if left out)</dd><dt>!light !deep</dt><dd>Effort (steady if left out)</dd><dt>#topic</dt><dd>Track, on a task or a whole heading</dd>
            <dt>^name</dt><dd>Anchor: names the task, and keeps its progress through any rewording</dd><dt>after:name</dt><dd>Locked until that task is finished</dd><dt>[label](link)</dt><dd>Shown beside the task</dd><dt>start: 2027-01-04</dt><dd>Start date, between --- lines at the top</dd>
          </dl>
        </details>
      </div>
      <div className="min-w-0">
        <h2>{doc.title}</h2>
        <p className="text-muted mt-1">{tasks.length} tasks, {duration(tasks.reduce((n, t) => n + t.minutes, 0))}</p>
        {old && live !== before && (
          <div className="sheet px-4 py-3 mt-3 text-sm space-y-1">
            <p>{diff.kept} unchanged, {diff.renamed.length} reworded, {diff.added.length} new, {diff.dropped.length} removed</p>
            {diff.renamed.map((r) => <p key={r.to.id} className="text-muted">Progress moves from “{r.from.title}” to “{r.to.title}”</p>)}
            {diff.dropped.map((t) => <p key={t.id} className="text-muted">“{t.title}” leaves the roadmap. Finished work stays in your record.</p>)}
          </div>
        )}
        {doc.warnings.map((w) => <p key={w} role="alert" className="text-sm mt-2 border-l-2 border-flag pl-3">{w}</p>)}
        {!tasks.length && <p className="mt-3 text-muted">No tasks yet. Lines starting with “- ” or “1.” become tasks.</p>}
        <div className="mt-4 space-y-4">
          {doc.units.map((u, i) => (
            <div key={i}><p className="font-semibold">{u.title}{u.phase && u.phase !== u.title && <span className="text-muted font-normal">, {u.phase}</span>}</p>
              <ul className="mt-1 text-sm">{u.tasks.map((t) => <li key={t.id} className="flex gap-3 justify-between border-b border-line py-1"><span>{t.title}</span><span className="text-muted whitespace-nowrap">{t.track}, {duration(t.minutes)}</span></li>)}</ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
