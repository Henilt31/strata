import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { depth, EPOCHS, epochFloor, finds } from '@/engine/stats';
import { fullDay } from '@/engine/dates';
import { Ammonite } from '@/components/Ammonite';
import { Meter, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Finds' };
export default async function Finds() {
  const { state: s } = await loadState();
  const all = finds(s), d = depth(s.metres);
  return (
    <Page title="Finds" aside={<p className="text-muted">{all.filter((f) => f.found).length} of {all.length} unearthed</p>}>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-7 gap-y-8">
        {all.map((f, i) => (
          <li key={f.id}><div className={`h-32 ${f.found ? '' : 'opacity-35'}`}><Ammonite seed={i} color={f.found ? `var(--t${i % 8})` : null} /></div>
            <p className="font-semibold mt-2">{f.name}</p><p className="text-sm text-muted">{f.how}</p>
            {f.found ? <p className="text-sm mt-1">Found {fullDay(f.found)}</p> : <div className="mt-2 flex items-center gap-2"><div className="flex-1"><Meter value={f.have / f.need} label={`${f.name} progress`} /></div><span className="text-xs text-muted">{f.have}/{f.need}</span></div>}</li>
        ))}
      </ul>
      <section className="mt-12"><h2 className="mb-1">Depth</h2><p className="text-muted mb-4">{s.metres} m. {d.next ? `The ${d.next} begins at ${d.to} m.` : 'You have reached the oldest layer.'}</p>
        <ol className="max-w-md">{EPOCHS.map((e, i) => <li key={e} aria-current={i === d.index ? 'step' : undefined} className={`flex justify-between border-b border-line py-1 ${i === d.index ? 'font-semibold border-l-4 border-l-flag pl-3' : i > d.index ? 'text-muted' : ''}`}><span>{e}</span><span>{epochFloor(i)} m</span></li>)}</ol></section>
    </Page>
  );
}
