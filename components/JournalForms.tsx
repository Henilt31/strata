'use client';
import { useState } from 'react';
import { useStrata } from './Provider';

interface DayEntry { learned: string; blocked: string; mood: number; energy: number; focus: number; sleep: number }
const SCALES = [['mood', 'Mood', 'Low', 'High'], ['energy', 'Energy', 'Drained', 'Fresh'], ['focus', 'Focus', 'Scattered', 'Sharp']] as const;

export function DayForm({ date, saved }: { date: string; saved: DayEntry | null }) {
  const { record } = useStrata();
  const [v, set] = useState<DayEntry>({ learned: '', blocked: '', mood: 3, energy: 3, focus: 3, sleep: 7, ...(saved && { learned: saved.learned, blocked: saved.blocked, mood: saved.mood, energy: saved.energy, focus: saved.focus, sleep: saved.sleep }) });
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await record({ type: 'day.reviewed', date, ...v }, 'Day saved'); setBusy(false); }}>
      <label className="block"><span className="lbl">What did you learn?</span><textarea className="field" rows={5} maxLength={4000} value={v.learned} onChange={(e) => set({ ...v, learned: e.target.value })} /></label>
      <label className="block"><span className="lbl">What got in the way?</span><textarea className="field" rows={3} maxLength={2000} value={v.blocked} onChange={(e) => set({ ...v, blocked: e.target.value })} /></label>
      <div className="flex flex-wrap gap-x-7 gap-y-4">
        {SCALES.map(([k, label, lo, hi]) => (
          <fieldset key={k}><legend className="lbl">{label}</legend><div className="pick">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-pressed={v[k] === n} aria-label={`${n} of 5`} onClick={() => set({ ...v, [k]: n })}>{n}</button>)}</div><p className="flex justify-between text-xs text-muted mt-1"><span>{lo}</span><span>{hi}</span></p></fieldset>
        ))}
        <label className="w-28"><span className="lbl">Hours slept</span><input type="number" className="field" min={0} max={24} step={0.5} required value={v.sleep} onChange={(e) => set({ ...v, sleep: Number(e.target.value) })} /></label>
      </div>
      <button className="btn btn-main" disabled={busy}>{saved ? 'Save changes' : 'Save day'}</button>
    </form>
  );
}

const ASK = [['wins', 'What went well?'], ['struggles', 'What was harder than it should have been?'], ['lesson', 'What would you tell yourself last Monday?'], ['next', 'What matters most next week?']] as const;
type WeekEntry = Record<(typeof ASK)[number][0], string>;
export function WeekForm({ week, saved }: { week: string; saved: WeekEntry | null }) {
  const { record } = useStrata();
  const [v, set] = useState<WeekEntry>({ wins: saved?.wins ?? '', struggles: saved?.struggles ?? '', lesson: saved?.lesson ?? '', next: saved?.next ?? '' });
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await record({ type: 'week.reviewed', week, ...v }, 'Week saved'); setBusy(false); }}>
      {ASK.map(([k, q]) => <label key={k} className="block"><span className="lbl">{q}</span><textarea className="field" rows={3} maxLength={3000} value={v[k]} onChange={(e) => set({ ...v, [k]: e.target.value })} /></label>)}
      <button className="btn btn-main" disabled={busy || !Object.values(v).some((x) => x.trim())}>{saved ? 'Save changes' : 'Save week'}</button>
    </form>
  );
}
