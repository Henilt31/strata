import Link from 'next/link';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { loadState } from '@/server/ledger';
import { planDay } from '@/engine/schedule';
import { averageStrength, coreBands, depth, rhythm } from '@/engine/stats';
import { allTasks, parseRoadmap } from '@/engine/roadmap';
import { addDays, daysBetween, duration, longDay } from '@/engine/dates';
import { Core } from '@/components/Core';
import { DoneRow, TaskRow } from '@/components/TaskRow';
import { RecordButton } from '@/components/Record';
import { Meter } from '@/components/ui';

export default async function Today() {
  const { state: s, today } = await loadState();
  if (!s.roadmaps.length) return <Begin />;
  const plan = planDay(s, today), r = rhythm(s, today), d = depth(s.metres), kept = averageStrength(s, today);
  const old = [...s.reviews.values()].filter((e) => e.learned && daysBetween(e.date, today) >= 7);
  const memory = old.length ? old[daysBetween('2020-01-01', today) % old.length] : null;
  const row = (t: (typeof plan.tasks)[number]) => <TaskRow key={t.id} task={t} tracks={s.tracks} metres={s.settings.metres[t.effort]} showRoadmap />;
  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_21rem] min-h-dvh">
      <div className="px-4 sm:px-8 py-7 max-w-3xl space-y-8">
        <div>
          <h1>{longDay(today)}</h1>
          <p className="text-muted mt-2 max-w-prose">
            {r.current > 1 ? `${r.current} study days in a row. ` : ''}
            {s.metres} m down, in the {d.epoch}{d.next && `, ${d.to! - s.metres} m above the ${d.next}`}.
            {kept !== null && ` You still hold about ${Math.round(kept * 100)}% of what you have learned.`}
          </p>
          <div className="mt-5 max-w-md">
            <Meter value={plan.budget ? plan.used / plan.budget : 0} label="Time used today" color="var(--flag)" />
            <p className="text-sm text-muted mt-1.5">{plan.rest ? `Rest day.${plan.used ? ` ${duration(plan.used)} recorded anyway.` : r.current ? ' Nothing is planned, and your run is safe.' : ' Nothing is planned.'}` : `${duration(plan.used)} of ${duration(plan.budget)}`}</p>
          </div>
        </div>
        {plan.recall.length > 0 && (
          <section className="sheet px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-48"><h2>Recall first</h2><p className="text-muted text-sm mt-0.5">{plan.recall.length} fading {plan.recall.length === 1 ? 'memory' : 'memories'}, about {duration(plan.recall.length * 5)}</p></div>
            <Link href="/recall" className="btn btn-main">Start recall</Link>
          </section>
        )}
        <section>
          <h2 className="mb-2">{plan.rest ? 'If you want to anyway' : "Today's work"}</h2>
          {(plan.tasks.length > 0 || plan.doneToday.length > 0) && <ul className="sheet">{plan.tasks.map(row)}{plan.doneToday.map((x) => <DoneRow key={x.event} title={x.title} event={x.event} detail={duration(x.minutes)} />)}</ul>}
          {!plan.tasks.length && !plan.rest && (
            <p className={plan.doneToday.length ? 'mt-3 text-muted' : 'text-muted'}>{plan.next.length ? "That fills today's time. Stop here, or take one from the list below." : <>Every open task is finished. <Link className="underline text-ink" href="/roadmaps">Add a roadmap</Link></>}</p>
          )}
          {plan.rest && plan.next.length > 0 && <ul className="sheet mt-2">{plan.next.slice(0, 3).map(row)}</ul>}
        </section>
        {!plan.rest && plan.next.length > 0 && (
          <details><summary className="font-semibold">Up next ({plan.next.length})</summary><ul className="sheet mt-2">{plan.next.map(row)}</ul></details>
        )}
        {memory && <blockquote className="border-l-2 border-line pl-4"><p className="line-clamp-4">{memory.learned}</p><footer className="text-sm text-muted mt-1">You, {daysBetween(memory.date, today)} days ago</footer></blockquote>}
      </div>
      <aside className="px-8 py-7 border-t xl:border-t-0 xl:border-l border-line xl:sticky xl:top-0 xl:h-dvh overflow-y-auto">
        <Core bands={coreBands(s, today, addDays(today, -89))} tracks={s.tracks} ghosts={(plan.rest ? plan.next.slice(0, 3) : [...plan.tasks, ...plan.next].slice(0, 5)).map((t) => ({ title: t.title, track: t.track, minutes: t.minutes }))} />
      </aside>
    </div>
  );
}

const STARTERS = ['backend', 'algorithms', 'data'];
async function Begin() {
  const docs = await Promise.all(STARTERS.map(async (f) => { const source = await readFile(path.join(process.cwd(), 'starters', `${f}.md`), 'utf8'); return { source, doc: parseRoadmap(source, f) }; }));
  return (
    <div className="px-4 sm:px-8 py-10 max-w-3xl">
      <h1>What are you learning?</h1>
      <p className="text-muted mt-3 max-w-prose">Pick a roadmap to begin. You can rewrite any part of it later without losing progress.</p>
      <ul className="sheet mt-7">
        {docs.map(({ source, doc }) => {
          const tasks = allTasks(doc);
          return (
            <li key={doc.title} className="flex flex-wrap items-center gap-4 px-5 py-4 border-b border-line">
              <div className="flex-1 min-w-56"><h2>{doc.title}</h2><p className="text-muted mt-1">{doc.summary}</p><p className="text-sm text-muted mt-1">{tasks.length} tasks, {duration(tasks.reduce((n, t) => n + t.minutes, 0))}</p></div>
              <RecordButton className="btn btn-main" command={{ type: 'roadmap.saved', source }} said={`Added ${doc.title}`}>Start this</RecordButton>
            </li>
          );
        })}
        <li className="flex flex-wrap items-center gap-4 px-5 py-4"><div className="flex-1 min-w-56"><h2>Your own outline</h2><p className="text-muted mt-1">Paste any Markdown list: a syllabus, a course page, your notes.</p></div><Link className="btn" href="/roadmaps/new">Write or paste</Link></li>
      </ul>
    </div>
  );
}
