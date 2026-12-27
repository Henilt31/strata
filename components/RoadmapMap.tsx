import type { Roadmap } from '@/engine/roadmap';
import type { State } from '@/engine/reduce';
import { slot } from '@/engine/stats';
import { Rock } from './Patterns';

const W = 216, GAP = 64, H = 68, ROW = 82, TOP = 52;

/** Units run left to right; curves show which task unlocks which. */
export function RoadmapMap({ roadmap, state }: { roadmap: Roadmap; state: State }) {
  const at = new Map<string, { x: number; y: number }>();
  roadmap.units.forEach((u, c) => u.tasks.forEach((t, r) => at.set(t.id, { x: c * (W + GAP), y: TOP + r * ROW })));
  const width = roadmap.units.length * (W + GAP) - GAP + 24, height = TOP + Math.max(...roadmap.units.map((u) => u.tasks.length)) * ROW;
  return (
    <div className="overflow-x-auto sheet p-5" tabIndex={0} role="region" aria-label="Roadmap map">
      <div className="relative" style={{ width, height }}>
        <svg className="absolute inset-0 pointer-events-none" width={width} height={height} aria-hidden>
          {roadmap.units.flatMap((u) => u.tasks).flatMap((t) => t.after.map((d) => {
            const a = at.get(d)!, b = at.get(t.id)!, met = state.done.has(d);
            const same = a.x === b.x;
            const x1 = a.x + W, y1 = a.y + H / 2, x2 = same ? b.x + W : b.x, y2 = b.y + H / 2;
            const path = same ? `M${x1} ${y1}C${x1 + 26} ${y1} ${x2 + 26} ${y2} ${x2} ${y2}` : `M${x1} ${y1}C${x1 + GAP * 0.7} ${y1} ${x2 - GAP * 0.7} ${y2} ${x2} ${y2}`;
            return <g key={d + t.id} fill="none" stroke={met ? 'var(--ink)' : 'var(--muted)'} strokeWidth={1.5} opacity={met ? 1 : 0.55}><path d={path} /><circle cx={x2} cy={y2} r={3} fill={met ? 'var(--ink)' : 'var(--muted)'} /></g>;
          }))}
        </svg>
        {roadmap.units.map((u, c) => (
          <section key={c}>
            <h3 className="absolute font-semibold leading-tight line-clamp-2" style={{ left: c * (W + GAP), top: 0, width: W }}>{u.title}</h3>
            {u.tasks.map((t) => {
              const p = at.get(t.id)!, done = state.done.has(t.id), locked = !done && t.after.some((d) => !state.done.has(d));
              return (
                <div key={t.id} title={t.title} className={`absolute flex rounded-sm overflow-hidden border bg-surface ${done ? 'border-ink' : locked ? 'border-dashed border-line text-muted' : 'border-muted'}`} style={{ left: p.x, top: p.y, width: W, height: H }}>
                  <span className="shrink-0 transition-all" style={{ width: done ? 26 : 7 }}><Rock i={slot(state.tracks, t.track)} className="block" /></span>
                  <span className="px-2.5 py-1.5 text-[13px] leading-snug"><span className="line-clamp-2">{t.title}</span><span className="text-xs text-muted">{done ? 'Finished' : locked ? 'Locked' : 'Open'}</span></span>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
