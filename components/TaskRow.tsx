'use client';
import { useState } from 'react';
import { Check, ExternalLink, Lock, Timer, Undo2 } from 'lucide-react';
import type { PlannedTask } from '@/engine/schedule';
import { duration } from '@/engine/dates';
import { useStrata } from './Provider';
import { TrackTag } from './Patterns';

const SURE = ['Barely', 'Roughly', 'Well', 'By heart'];

export function TaskRow({ task, tracks, metres, showRoadmap = false }: { task: PlannedTask; tracks: string[]; metres: number; showRoadmap?: boolean }) {
  const { record, startTimer, timer } = useStrata();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(2);
  const [minutes, setMinutes] = useState('');
  const [note, setNote] = useState('');
  const locked = task.waitingOn.length > 0;
  return (
    <li className="border-b border-line last:border-0">
      <div className="flex items-start gap-3 px-4 py-3">
        <button disabled={locked} aria-expanded={open} aria-label={locked ? `Locked: ${task.title}` : `Finish: ${task.title}`} onClick={() => setOpen(!open)}
          className="mt-0.5 w-6 h-6 shrink-0 grid place-items-center rounded-sm border-[1.5px] border-muted text-transparent hover:not-disabled:text-ink hover:not-disabled:border-ink">
          {locked ? <Lock size={13} className="text-muted" /> : <Check size={16} strokeWidth={2.6} />}
        </button>
        <div className="flex-1 min-w-0">
          <p className={`font-medium ${locked ? 'text-muted' : ''}`}>{task.title}</p>
          <p className="text-sm text-muted flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
            <TrackTag tracks={tracks} track={task.track} /><span>{duration(task.minutes)}</span><span>{metres} m</span>
            {showRoadmap && <span>{task.unit}</span>}
            {task.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink underline underline-offset-2">{l.label}<ExternalLink size={12} aria-hidden /></a>)}
          </p>
          {task.notes.length > 0 && <ul className="text-sm text-muted list-disc pl-4 mt-1">{task.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
          {locked && <p className="text-sm text-muted mt-0.5">Waiting on: {task.waitingOn.join('; ')}</p>}
        </div>
        {!locked && !timer && <button className="btn btn-quiet px-2" data-tip="Start timer" data-tip-side="right" aria-label={`Start timer for ${task.title}`} onClick={() => startTimer(task.title, task.id)}><Timer size={17} /></button>}
      </div>
      {open && (
        <form className="px-4 pb-4 pl-[3.25rem] space-y-3" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true);
          const ok = await record({ type: 'task.done', task: task.id, confidence: sure + 1, minutes: minutes ? Number(minutes) : undefined, note }, `Laid down ${metres} m`);
          setBusy(false); if (ok) setOpen(false);
        }}>
          <fieldset><legend className="lbl">Could you explain this tomorrow?</legend>
            <div className="pick">{SURE.map((s, i) => <button key={s} type="button" aria-pressed={sure === i} onClick={() => setSure(i)}>{s}</button>)}</div>
          </fieldset>
          <div className="grid sm:grid-cols-[7rem_1fr] gap-3">
            <label><span className="lbl">Minutes</span><input className="field" type="number" min={0} max={960} value={minutes} placeholder={String(task.minutes)} onChange={(e) => setMinutes(e.target.value)} /></label>
            <label><span className="lbl">Question to ask yourself later</span><input className="field" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why does this work?" /></label>
          </div>
          <div className="flex gap-2"><button className="btn btn-main" disabled={busy}>Finish task</button><button type="button" className="btn btn-quiet" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      )}
    </li>
  );
}

export function DoneRow({ title, event, detail }: { title: string; event: string; detail?: string }) {
  const { record } = useStrata();
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 border-b border-line last:border-0 text-muted">
      <span className="w-6 h-6 shrink-0 grid place-items-center rounded-sm bg-ink text-surface"><Check size={16} strokeWidth={2.6} aria-label="Finished" /></span>
      <span className="flex-1 min-w-0">{title}{detail && <span className="text-sm block">{detail}</span>}</span>
      <button className="btn btn-quiet px-2" aria-label={`Undo ${title}`} data-tip="Undo" data-tip-side="right" onClick={() => record({ type: 'void', target: event }, 'Undone')}><Undo2 size={16} /></button>
    </li>
  );
}
