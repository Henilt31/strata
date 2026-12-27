import type { Metadata } from 'next';
import { Suspense } from 'react';
import { loadState } from '@/server/ledger';
import { insights } from '@/server/insights';
import type { State } from '@/engine/reduce';
import { averageStrength, minutesByDay, slot, trackProgress, weeklyMinutes } from '@/engine/stats';
import { plannedFinish } from '@/engine/schedule';
import { addDays, daysBetween, duration, fullDay, shortDay, weekStart, type Day } from '@/engine/dates';
import { Rock } from '@/components/Patterns';
import { Empty, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Insights' };
export default async function Insights() {
  const { state: s, today } = await loadState();
  if (!s.layers.length) return <Page title="Insights"><Empty>Charts appear once you have finished a task or recorded some study time.</Empty></Page>;
  const weeks = weeklyMinutes(s, today), max = Math.max(...weeks.map((w) => w.minutes)), step = [30, 60, 120, 300, 600, 1200, 3000].find((x) => max / x <= 4) ?? 6000, top = Math.ceil(max / step) * step;
  const total = s.layers.reduce((n, l) => n + l.minutes, 0), kept = averageStrength(s, today);
  return (
    <Page title="Insights">
      <dl className="grid grid-cols-2 sm:grid-cols-4 gap-y-5 mb-10 [&_dt]:text-sm [&_dt]:text-muted [&_dd]:text-3xl [&_dd]:font-semibold [&_dd]:[font-stretch:80%]">
        <div><dt>Time recorded</dt><dd>{duration(total)}</dd></div><div><dt>Tasks finished</dt><dd>{s.done.size}</dd></div><div><dt>Days studied</dt><dd>{new Set(s.layers.map((l) => l.day)).size}</dd></div><div><dt>Still remembered</dt><dd>{kept === null ? 'None yet' : `${Math.round(kept * 100)}%`}</dd></div>
      </dl>
      <section className="mb-11"><h2 className="mb-5">Study time per week</h2>
        <div className="relative h-48 ml-12">
          {Array.from({ length: top / step + 1 }, (_, i) => <div key={i} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(i * step * 100) / top}%` }}><span className="absolute -left-12 -top-2.5 w-10 text-right text-xs text-muted">{duration(i * step)}</span></div>)}
          <div className="absolute inset-0 flex">{weeks.map((w, i) => <div key={w.week} tabIndex={0} className="flex-1 h-full flex items-end justify-center" data-tip={`Week of ${shortDay(w.week)}\n${duration(w.minutes)}`} data-tip-side={i > 9 ? 'right' : i < 1 ? 'left' : undefined}><div className="w-6 max-w-[70%] rounded-t-[4px] bg-[var(--t1)]" style={{ height: `${(w.minutes / top) * 100}%` }} /></div>)}</div>
        </div>
        <div className="flex ml-12 mt-1.5 text-xs text-muted">{weeks.map((w, i) => <span key={w.week} className="flex-1 text-center whitespace-nowrap">{i % 2 ? '' : shortDay(w.week)}</span>)}</div>
        <Table head={['Week of', 'Time']} rows={weeks.map((w) => [fullDay(w.week), duration(w.minutes)])} />
      </section>
      <Calendar s={s} today={today} />
      <section className="mb-11"><h2 className="mb-4">Tracks</h2>
        <ul className="space-y-3">{trackProgress(s).filter((t) => t.total || t.minutes).map((t) => (
          <li key={t.track} className="grid grid-cols-[8.5rem_1fr_auto] sm:grid-cols-[10rem_1fr_10rem] items-center gap-3"><span className="truncate" title={t.track}>{t.track}</span>
            <span className={`h-4 rounded-r-[4px] overflow-hidden ${t.total ? 'bg-wash' : ''}`}>{t.total > 0 && t.done > 0 && <span className="block h-full rounded-r-[4px] overflow-hidden" style={{ width: `${(t.done / t.total) * 100}%` }}><Rock i={slot(s.tracks, t.track)} /></span>}</span>
            <span className="text-sm text-muted whitespace-nowrap">{t.total ? `${t.done} of ${t.total}, ` : ''}{duration(t.minutes)}</span></li>
        ))}</ul>
      </section>
      <Suspense fallback={<p className="text-muted">Running the forecast…</p>}><Statistics s={s} today={today} /></Suspense>
    </Page>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return <details className="mt-3 text-sm"><summary className="text-muted">Show as table</summary><table className="mt-2 text-left"><thead><tr>{head.map((h) => <th key={h} className="pr-8 font-semibold">{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className="pr-8 py-0.5">{c}</td>)}</tr>)}</tbody></table></details>;
}

function Calendar({ s, today }: { s: State; today: Day }) {
  const by = minutesByDay(s), start = addDays(weekStart(today), -25 * 7), peak = Math.max(60, ...by.values());
  const days = Array.from({ length: daysBetween(start, today) + 1 }, (_, i) => addDays(start, i));
  const level = (m: number) => (m ? Math.ceil((m / peak) * 4) : 0);
  const shade = (l: number) => (l ? `color-mix(in oklab, var(--t3) ${20 + l * 20}%, var(--ground))` : 'var(--wash)');
  return (
    <section className="mb-11"><h2 className="mb-4">Last 26 weeks</h2>
      <div className="overflow-x-auto pt-12 -mt-12 pb-1"><div className="grid grid-rows-7 grid-flow-col gap-[3px] w-max">{days.map((d, i) => <div key={d} className="w-[15px] h-[15px] rounded-[2px]" data-tip={`${fullDay(d)}\n${by.has(d) ? duration(by.get(d)!) : 'Nothing recorded'}`} data-tip-side={i < 35 ? 'left' : i > 140 ? 'right' : undefined} style={{ background: shade(level(by.get(d) ?? 0)) }} />)}</div></div>
      <p className="flex items-center gap-1 text-xs text-muted mt-2">None {[0, 1, 2, 3, 4].map((l) => <span key={l} className="w-3 h-3 rounded-[2px]" style={{ background: shade(l) }} />)} {duration(peak)}</p>
      <Table head={['Day', 'Time']} rows={[...by].sort().reverse().map(([d, m]) => [fullDay(d), duration(m)])} />
    </section>
  );
}

const NAME: Record<string, string> = { sleep: 'sleep', minutes: 'study time', focus: 'focus', energy: 'energy', mood: 'mood', finished: 'tasks finished' };
async function Statistics({ s, today }: { s: State; today: Day }) {
  const r = await insights(s, today);
  if (!r.ok) return <section><h2 className="mb-2">Forecast</h2><p role="alert" className="border-l-2 border-flag pl-3">{r.error}</p></section>;
  const { forecast: f, links } = r.data, plan = plannedFinish(s, today);
  const title = (id: string) => s.roadmaps.find((x) => x.id === id)?.doc.title ?? id;
  return (
    <>
      <section className="mb-11"><h2 className="mb-1">When you will finish</h2>
        {f.ready ? <><p className="text-muted mb-4 max-w-prose">Built by replaying your own past weeks 1,000 times. The range covers 8 out of 10 outcomes.</p>
          <div className="overflow-x-auto"><table className="w-full text-left"><thead className="text-sm text-muted"><tr className="border-b border-line [&_th]:font-medium [&_th]:py-1.5 [&_th]:pr-5"><th>Roadmap</th><th>Most likely</th><th>Range</th><th>If you keep to your weekly time</th></tr></thead>
            <tbody>{f.roadmaps.map((x) => <tr key={x.roadmap} className="border-b border-line [&_td]:py-2 [&_td]:pr-5"><td className="font-medium">{title(x.roadmap)}</td><td>{x.likely ? fullDay(x.likely) : 'Over 10 years'}</td><td>{x.early ? shortDay(x.early) : '?'} to {x.late ? fullDay(x.late) : 'over 10 years'}</td><td>{plan.get(x.roadmap) ? fullDay(plan.get(x.roadmap)!) : 'No time set'}</td></tr>)}</tbody></table></div></>
          : <p className="text-muted mt-2">Needs {f.need} full days of history to be worth trusting. You have {f.days}.</p>}
      </section>
      <section><h2 className="mb-1">What goes together</h2>
        {links.ready ? <><p className="text-muted mb-3 max-w-prose">Tested on {links.days} reviewed days. A pattern is only called clear if shuffled data almost never produces it. It still does not prove cause.</p>
          <ul>{links.pairs.map((p) => <li key={p.a + p.b} className="flex flex-wrap justify-between gap-x-6 border-b border-line py-2"><span>{p.verdict === 'clear' ? <strong className="font-semibold">More {NAME[p.a]} goes with {p.rho > 0 ? 'more' : 'less'} {NAME[p.b]}</strong> : <>No clear link between {NAME[p.a]} and {NAME[p.b]}</>}</span><span className="text-sm text-muted">rho {p.rho.toFixed(2)}, p {p.p < 0.001 ? '< 0.001' : p.p.toFixed(3)}</span></li>)}</ul></>
          : <p className="text-muted mt-2">Needs {links.need} days reviewed in your journal. You have {links.days}. With fewer, chance looks like a pattern.</p>}
      </section>
    </>
  );
}
