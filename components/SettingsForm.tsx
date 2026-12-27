'use client';
import { useState } from 'react';
import { BADGES, EFFORTS, type BadgeKind, type Settings } from '@/engine/events';
import { duration } from '@/engine/dates';
import type { GitStatus } from '@/server/git';
import { useStrata } from './Provider';

const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']] as const;
const BADGE: Record<BadgeKind, string> = { core: 'Core sample', rhythm: 'Study days in a row', depth: 'Depth', progress: 'Tasks finished' };

export function SettingsForm({ initial, zones }: { initial: Settings; zones: string[] }) {
  const { record, say } = useStrata();
  const [v, set] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const patch = Object.fromEntries((Object.keys(v) as (keyof Settings)[]).filter((k) => JSON.stringify(v[k]) !== JSON.stringify(saved[k])).map((k) => [k, v[k]])) as Partial<Settings>;
  const changed = Object.keys(patch).length > 0;
  return (
    <form className="space-y-11" onSubmit={async (e) => { e.preventDefault(); setBusy(true); if (await record({ type: 'settings.changed', patch }, 'Settings saved')) setSaved(v); setBusy(false); }}>
      <section><h2>Time you have</h2><p className="text-muted mt-1 mb-3">Minutes for each day. Zero makes it a rest day, which never breaks a run.</p>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">{DAYS.map(([i, d]) => <label key={d}><span className="lbl">{d}</span><input type="number" min={0} max={960} step={5} required className="field" value={v.budget[i]} onChange={(e) => set({ ...v, budget: v.budget.map((b, n) => (n === i ? Number(e.target.value) : b)) })} /></label>)}</div>
        <p className="text-sm text-muted mt-2">{duration(v.budget.reduce((a, b) => a + b, 0))} a week</p></section>
      <section><h2 className="mb-3">Your day</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <label><span className="lbl">Time zone</span><select className="field" value={v.timezone} onChange={(e) => set({ ...v, timezone: e.target.value })}>{[...new Set([v.timezone, ...zones])].map((z) => <option key={z}>{z}</option>)}</select></label>
          <label><span className="lbl">A new day starts at</span><select className="field" value={v.rolloverHour} onChange={(e) => set({ ...v, rolloverHour: Number(e.target.value) })}>{[0, 1, 2, 3, 4, 5, 6, 7, 8].map((h) => <option key={h} value={h}>{h === 0 ? 'Midnight' : `${h} am`}</option>)}</select></label>
        </div></section>
      <section><h2>Depth and recall</h2><p className="text-muted mt-1 mb-3">Changing metres re-values everything you have already finished.</p>
        <div className="grid grid-cols-3 gap-4 max-w-md">{EFFORTS.map((e) => <label key={e}><span className="lbl capitalize">{e} task</span><input type="number" min={1} max={100} required className="field" value={v.metres[e]} onChange={(x) => set({ ...v, metres: { ...v.metres, [e]: Number(x.target.value) } })} /></label>)}</div>
        <label className="block mt-4 max-w-md"><span className="lbl">Bring things back when memory drops to {Math.round(v.retention * 100)}%</span><input type="range" className="w-full accent-[var(--flag)]" min={0.7} max={0.97} step={0.01} value={v.retention} onChange={(e) => set({ ...v, retention: Number(e.target.value) })} /><span className="text-sm text-muted">Higher means more frequent recall.</span></label></section>
      <section><h2>Public badges</h2><p className="text-muted mt-1 mb-3">Images you can embed elsewhere. They show totals only, never titles or journal text. All are off until you turn them on.</p>
        <ul className="sheet">{BADGES.map((b) => <li key={b} className="px-4 py-3 border-b border-line last:border-0"><div className="flex items-center gap-3"><label className="flex-1 flex items-center gap-2.5"><input type="checkbox" className="w-4 h-4 accent-[var(--ink)]" checked={v.badges[b]} onChange={(e) => set({ ...v, badges: { ...v.badges, [b]: e.target.checked } })} />{BADGE[b]}</label>
          {saved.badges[b] && <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(`![${BADGE[b]}](${location.origin}/badge/${b}.svg)`).then(() => say('Markdown copied'), () => say('Could not reach the clipboard.', true))}>Copy Markdown</button>}</div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {saved.badges[b] && <img className="mt-3 max-w-full" src={`/badge/${b}.svg`} alt={`${BADGE[b]} badge`} width={420} height={110} />}</li>)}</ul></section>
      {changed && <div className="sticky bottom-3 flex gap-2"><button className="btn btn-main" disabled={busy}>Save settings</button><button type="button" className="btn" onClick={() => set(saved)}>Discard changes</button></div>}
    </form>
  );
}
