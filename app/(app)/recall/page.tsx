import type { Metadata } from 'next';
import { loadState } from '@/server/ledger';
import { dueMemories } from '@/engine/schedule';
import { dueOn, strength } from '@/engine/memory';
import { fullDay } from '@/engine/dates';
import { RecallCard } from '@/components/RecallCard';
import { TrackTag } from '@/components/Patterns';
import { Empty, Meter, Page } from '@/components/ui';

export const metadata: Metadata = { title: 'Recall' };
export default async function Recall() {
  const { state: s, today } = await loadState();
  const due = dueMemories(s, today);
  const all = [...s.memories.values()].map((m) => ({ m, r: strength(m, today), due: dueOn(m, s.settings.retention) })).sort((a, b) => a.due.localeCompare(b.due) || a.r - b.r);
  return (
    <Page title="Recall">
      {due[0] ? <RecallCard key={due[0].key + due[0].reviews} memory={due[0]} left={due.length} today={today} retention={s.settings.retention} />
        : <Empty>{all.length ? <>Nothing is fading today. The next recall is due {fullDay(all[0]!.due)}.</> : 'Finished tasks and practice problems come back here just before you would forget them.'}</Empty>}
      {all.length > 0 && (
        <section className="mt-10"><h2 className="mb-2">Everything you hold</h2>
          <div className="overflow-x-auto sheet"><table className="w-full text-left">
            <thead className="text-sm text-muted"><tr className="[&_th]:font-medium [&_th]:px-4 [&_th]:py-2 border-b border-line"><th>Memory</th><th>Track</th><th className="w-40">Strength</th><th>Due</th></tr></thead>
            <tbody>{all.map(({ m, r, due }) => (
              <tr key={m.key} className="border-b border-line last:border-0 [&_td]:px-4 [&_td]:py-2 align-middle"><td className="min-w-48">{m.title}</td><td className="text-sm"><TrackTag tracks={s.tracks} track={m.track} /></td>
                <td><div className="flex items-center gap-2"><div className="flex-1"><Meter value={r} label={`Strength of ${m.title}`} /></div><span className="text-sm w-9">{Math.round(r * 100)}%</span></div></td><td className="text-sm whitespace-nowrap">{due <= today ? 'Now' : fullDay(due)}</td></tr>
            ))}</tbody>
          </table></div>
        </section>
      )}
    </Page>
  );
}
