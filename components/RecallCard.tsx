'use client';
import { useCallback, useEffect, useState } from 'react';
import { dueOn, grade, type Memory } from '@/engine/memory';
import { GRADES, type Grade } from '@/engine/events';
import { daysBetween, fullDay } from '@/engine/dates';
import { useStrata } from './Provider';

const LABEL: Record<Grade, string> = { forgot: 'Forgot', hard: 'Struggled', good: 'Got it', easy: 'Instant' };

export function RecallCard({ memory: m, left, today, retention }: { memory: Memory; left: number; today: string; retention: number }) {
  const { record } = useStrata();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const practice = m.key.startsWith('practice:');
  const answer = useCallback(async (g: Grade) => {
    if (busy) return;
    setBusy(true);
    if (!(await record({ type: 'recall.graded', memory: m.key, grade: g }, LABEL[g]))) setBusy(false);
  }, [busy, m.key, record]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input,textarea,select,button,a,summary')) return;
      if (e.key === ' ' && !shown) { e.preventDefault(); setShown(true); }
      const g = GRADES[Number(e.key) - 1];
      if (shown && g) void answer(g);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [shown, answer]);
  const inDays = (g: Grade) => { const n = daysBetween(today, dueOn(grade(m, g, today), retention)); return n === 1 ? '1 day' : `${n} days`; };
  return (
    <section className="sheet px-6 py-8 max-w-2xl">
      <p className="text-sm text-muted">{left} due. Learned or last recalled {fullDay(m.last)}</p>
      <p className="text-2xl font-semibold mt-3 [font-stretch:88%] text-balance">{!practice && m.prompt ? m.prompt : m.title}</p>
      {!practice && m.prompt && <p className="text-muted mt-1">{m.title}</p>}
      {!shown ? (
        <><p className="mt-5 text-muted">{practice ? 'Say the approach and its cost aloud before you continue.' : 'Explain it aloud or on paper before you continue.'}</p><button className="btn btn-main mt-4" onClick={() => setShown(true)}>I have tried</button></>
      ) : (
        <>
          {practice && m.prompt && <p className="mt-5 border-l-2 border-line pl-4">{m.prompt}</p>}
          <p className="mt-5 mb-2 font-semibold">How did it go?</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {GRADES.map((g) => <button key={g} disabled={busy} className="btn flex-col gap-0! py-2" onClick={() => answer(g)}><span>{LABEL[g]}</span><span className="text-xs text-muted font-normal">{inDays(g)}</span></button>)}
          </div>
        </>
      )}
    </section>
  );
}
