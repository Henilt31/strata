import Link from 'next/link';
import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { addDays, duration, fullDay, isDay, longDay, shortDay, weekStart } from '@/engine/dates';
import { DayForm, WeekForm } from '@/components/JournalForms';
import { Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Journal' };
export default async function Journal({ searchParams }: { searchParams: Promise<{ view?: string; date?: string }> }) {
  const { view, date } = await searchParams;
  const { state: s, today } = await loadState();
  const weekly = view === 'week';
  const asked = date && isDay(date) && date <= today ? date : today;
  const day = weekly ? weekStart(asked) : asked, step = weekly ? 7 : 1, end = weekly ? addDays(day, 6) : day;
  const layers = s.layers.filter((l) => l.day >= day && l.day <= end);
  const link = (d: string) => `/journal?${weekly ? 'view=week&' : ''}date=${d}`;
  const learned = weekly ? [...s.reviews.values()].filter((r) => r.date >= day && r.date <= end && r.learned).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const past = weekly ? [...s.weeks.keys()] : [...s.reviews.keys()];
  return (
    <Page title="Journal" aside={<div className="flex"><Link className={`btn rounded-r-none ${weekly ? '' : 'btn-main'}`} href="/journal">Day</Link><Link className={`btn rounded-l-none border-l-0 ${weekly ? 'btn-main' : ''}`} href="/journal?view=week">Week</Link></div>}>
      <div className="flex items-center gap-2 mb-5"><Link className="btn px-2.5" aria-label="Earlier" href={link(addDays(day, -step))}>←</Link><h2 className="min-w-56 text-center">{weekly ? `${shortDay(day)} to ${shortDay(end)}` : longDay(day)}</h2>
        {addDays(day, step) <= today && <Link className="btn px-2.5" aria-label="Later" href={link(addDays(day, step))}>→</Link>}</div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_17rem] gap-8">
        {weekly ? <WeekForm key={day} week={day} saved={s.weeks.get(day) ?? null} /> : <DayForm key={day} date={day} saved={s.reviews.get(day) ?? null} />}
        <aside className="space-y-7">
          <section><h2 className="mb-2">{weekly ? 'This week' : 'What you did'}</h2>
            {layers.length ? <><p className="text-muted">{duration(layers.reduce((n, l) => n + l.minutes, 0))} over {new Set(layers.map((l) => l.day)).size === 1 ? 'one day' : `${new Set(layers.map((l) => l.day)).size} days`}</p><ul className="mt-1 text-sm">{layers.filter((l) => l.kind !== 'recall').map((l) => <li key={l.event} className="border-b border-line py-1.5">{l.title}</li>)}</ul>
              {layers.some((l) => l.kind === 'recall') && <p className="text-sm text-muted mt-1.5">{layers.filter((l) => l.kind === 'recall').length} recalled</p>}</> : <p className="text-muted">Nothing recorded.</p>}</section>
          {learned.length > 0 && <section><h2 className="mb-2">What you noted</h2>{learned.map((r) => <p key={r.date} className="text-sm mb-2"><span className="text-muted">{shortDay(r.date)}: </span>{r.learned}</p>)}</section>}
          {past.length > 0 && <section><h2 className="mb-2">Past entries</h2><ul className="text-sm">{past.sort().reverse().slice(0, 14).map((d) => <li key={d}><Link className="underline underline-offset-2 leading-7" href={link(d)}>{weekly ? `Week of ${fullDay(d)}` : fullDay(d)}</Link></li>)}</ul></section>}
        </aside>
      </div>
    </Page>
  );
}
