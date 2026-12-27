'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import type { Command } from '@/engine/events';

interface Toast { id: number; text: string; hash?: string | null; undo?: string; bad?: boolean }
interface Timer { task?: string; title: string; banked: number; since: number | null }
interface Ctx {
  /** Resolves to the saved entry, or null if it was refused (the reason is shown). */
  record: (c: Command, said: string) => Promise<{ id: string; roadmap?: string } | null>;
  say: (text: string, bad?: boolean) => void;
  timer: Timer | null;
  startTimer: (title: string, task?: string) => void;
  toggleTimer: () => void;
  stopTimer: (save: boolean) => Promise<void>;
}
const Context = createContext<Ctx | null>(null);
export const useStrata = () => useContext(Context)!;
export const elapsed = (t: Timer) => t.banked + (t.since ? Date.now() - t.since : 0);
const KEY = 'strata.timer';

export function Provider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [timer, setTimerState] = useState<Timer | null>(null);
  const n = useRef(0);

  useEffect(() => {
    const read = () => { try { setTimerState(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { setTimerState(null); } };
    read();
    addEventListener('storage', read); // keeps other tabs on the same timer
    return () => removeEventListener('storage', read);
  }, []);
  const setTimer = useCallback((t: Timer | null) => { t ? localStorage.setItem(KEY, JSON.stringify(t)) : localStorage.removeItem(KEY); setTimerState(t); }, []);

  const drop = (id: number) => setToasts((ts) => ts.filter((t) => t.id !== id));
  const show = useCallback((t: Omit<Toast, 'id'>) => {
    const id = ++n.current;
    setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
    setTimeout(() => drop(id), t.bad ? 9000 : 6500);
  }, []);
  const say = useCallback((text: string, bad = false) => show({ text, bad }), [show]);

  const record = useCallback<Ctx['record']>(async (c, said) => {
    try {
      const res = await fetch('/api/events', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(c) });
      const body = await res.json();
      if (!res.ok) { show({ text: body.error, bad: true }); return null; }
      if (body.gitError) show({ text: `${said}. Saved to disk, but git could not commit it: ${body.gitError}`, bad: true });
      else show({ text: said, hash: body.hash, undo: c.type === 'void' ? undefined : body.id });
      router.refresh();
      return body;
    } catch { show({ text: 'Strata is not responding, so nothing was saved. Check that the server is running.', bad: true }); return null; }
  }, [router, show]);

  const value: Ctx = {
    record, say, timer,
    startTimer: (title, task) => { if (timer) say('Stop the running timer first.', true); else setTimer({ title, task, banked: 0, since: Date.now() }); },
    toggleTimer: () => { if (timer) setTimer(timer.since ? { ...timer, banked: elapsed(timer), since: null } : { ...timer, since: Date.now() }); },
    stopTimer: async (save) => {
      if (!timer) return;
      const minutes = Math.min(960, Math.round(elapsed(timer) / 60_000));
      if (!save) return setTimer(null);
      if (minutes < 1) { say('Less than a minute so far. Keep going, or discard it.', true); return; }
      if (await record({ type: 'session.logged', minutes, task: timer.task, note: timer.task ? '' : timer.title }, `Recorded ${minutes} min`)) setTimer(null);
    },
  };
  return (
    <Context value={value}>
      {children}
      <div className="fixed z-50 bottom-4 left-1/2 -translate-x-1/2 w-[min(94vw,30rem)] space-y-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.bad ? 'alert' : 'status'} className={`flex items-center gap-3 rounded-md px-4 py-2.5 bg-ink text-surface shadow-lg ${t.bad ? 'border-l-4 border-flag' : ''}`}>
            <span className="flex-1">{t.text}</span>
            {t.hash && <code className="font-mono text-xs opacity-75" title="git commit">{t.hash}</code>}
            {t.undo && <button className="font-semibold underline underline-offset-2" onClick={() => { drop(t.id); void record({ type: 'void', target: t.undo! }, 'Undone'); }}>Undo</button>}
            <button aria-label="Dismiss" onClick={() => drop(t.id)}><X size={16} /></button>
          </div>
        ))}
      </div>
    </Context>
  );
}
