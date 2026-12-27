'use client';
import { useRef, useState } from 'react';
import { OUTCOMES, type Outcome } from '@/engine/events';
import { useStrata } from './Provider';

const LABEL: Record<Outcome, string> = { solo: 'Alone', hint: 'With a hint', 'looked-up': 'Looked it up' };
const COMMON = ['Two pointers', 'Sliding window', 'Binary search', 'Hashing', 'Stack', 'Heap', 'Linked list', 'Tree traversal', 'Graph search', 'Backtracking', 'Dynamic programming', 'Greedy', 'Intervals', 'SQL', 'Debugging'];

export function PracticeForm({ patterns }: { patterns: string[] }) {
  const { record } = useStrata();
  const form = useRef<HTMLFormElement>(null);
  const [outcome, setOutcome] = useState<Outcome>('solo');
  const [busy, setBusy] = useState(false);
  return (
    <form ref={form} className="sheet p-5 grid sm:grid-cols-6 gap-4" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '').trim();
      setBusy(true);
      const ok = await record({ type: 'practice.logged', title: v('title'), url: v('url') || undefined, pattern: v('pattern'), level: v('level') as 'easy', outcome, minutes: Number(v('minutes')), takeaway: v('takeaway') }, 'Problem logged');
      setBusy(false);
      if (ok) form.current?.reset();
    }}>
      <label className="sm:col-span-3"><span className="lbl">Problem</span><input name="title" className="field" required maxLength={200} /></label>
      <label className="sm:col-span-3"><span className="lbl">Link (optional)</span><input name="url" type="url" className="field" placeholder="https://" /></label>
      <label className="sm:col-span-3"><span className="lbl">Pattern</span><input name="pattern" className="field" list="patterns" required maxLength={60} /><datalist id="patterns">{[...new Set([...patterns, ...COMMON])].map((p) => <option key={p} value={p} />)}</datalist></label>
      <label className="sm:col-span-2"><span className="lbl">Difficulty</span><select name="level" className="field" defaultValue="medium"><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label><span className="lbl">Minutes</span><input name="minutes" type="number" min={1} max={960} defaultValue={30} required className="field" /></label>
      <fieldset className="sm:col-span-6"><legend className="lbl">How did you solve it?</legend><div className="pick">{OUTCOMES.map((o) => <button type="button" key={o} aria-pressed={o === outcome} onClick={() => setOutcome(o)}>{LABEL[o]}</button>)}</div></fieldset>
      <label className="sm:col-span-6"><span className="lbl">The idea that cracked it</span><textarea name="takeaway" className="field" rows={2} maxLength={1000} /></label>
      <div className="sm:col-span-6"><button className="btn btn-main" disabled={busy}>Log problem</button></div>
    </form>
  );
}
