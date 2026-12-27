'use client';
import { useState } from 'react';
import { slot, type CoreBand } from '@/engine/stats';
import { duration, fullDay } from '@/engine/dates';
import { Rock } from './Patterns';

export interface Ghost { title: string; track: string; minutes: number }

/** Repeatable uneven edge: the same day always has the same outline. */
function edge(seed: string): string {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pts = Array.from({ length: 9 }, (_, i) => { h = (h * 1103515245 + 12345) >>> 0; return `${(i * 12.5).toFixed(1)}% ${((h >>> 16) % 7)}px`; });
  return `polygon(${pts.join(',')}, 100% 100%, 0 100%)`;
}
const thick = (min: number) => Math.round(Math.min(96, 16 + min * 0.42));

/** The drill core: newest day on top, planned work outlined above the surface. */
export function Core({ bands, ghosts, tracks }: { bands: CoreBand[]; ghosts: Ghost[]; tracks: string[] }) {
  const [at, setAt] = useState<number | null>(null);
  const list = [...bands].reverse();
  const b = at === null ? null : list[at];
  return (
    <section aria-label="Core sample" className="flex flex-col h-full">
      <div className="h-[6.5rem] shrink-0 text-sm overflow-hidden" aria-live="polite">
        {b ? (
          <>
            <p className="font-semibold">{fullDay(b.day)}, {duration(b.minutes)}</p>
            <p className="text-muted">{b.track}{b.strength < 0.995 && `, ${Math.round(b.strength * 100)}% still remembered`}</p>
            <p className="line-clamp-2 mt-0.5">{b.items.join(', ')}</p>
          </>
        ) : (
          <><h2>Core sample</h2><p className="text-muted mt-1">{list.length ? 'Each layer is a day of study. Thickness is time, and layers fade as you forget.' : 'Finish a task and its layer settles below the surface line.'}</p></>
        )}
      </div>
      <div className="relative">
        {[...ghosts].reverse().map((g, i) => (
          <div key={i} className="border border-dashed border-muted/60 border-b-0 text-xs text-muted pl-3 pr-20 flex items-center" style={{ height: Math.max(24, thick(g.minutes) * 0.75) }}><span className="truncate">{g.title}</span></div>
        ))}
        <div className="relative h-0.5 bg-flag -mx-3" role="separator"><span className="absolute right-0 -top-6 text-xs font-semibold text-flag bg-ground px-1">Surface</span></div>
        <ol onMouseLeave={() => setAt(null)}>
          {list.map((band, i) => {
            const gap = i > 0 ? list[i - 1]!.gapBefore : 0;
            return (
              <li key={`${band.day}${band.track}`} className="relative" style={{ zIndex: i + 1, marginTop: i === 0 || gap ? 0 : -6 }}>
                {gap > 0 && <div className="h-3 text-[10px] leading-3 text-center text-muted">{gap > 1 ? `${gap} days missing` : ''}</div>}
                <button className={`block w-full relative ${i < 3 ? 'settle' : ''} ${at === i ? 'brightness-110' : ''}`} style={{ height: thick(band.minutes) + 6 }}
                  onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)}
                  aria-label={`${fullDay(band.day)}, ${band.track}, ${duration(band.minutes)}: ${band.items.join(', ')}`}>
                  <span className="absolute inset-0 bg-ground" style={{ clipPath: edge(band.day + band.track) }}>
                    <span className="absolute inset-0" style={{ opacity: Math.max(0.3, (band.strength - 0.4) / 0.6) }}><Rock i={slot(tracks, band.track)} className="block" /></span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="h-16 border-x border-line bg-[repeating-linear-gradient(135deg,transparent_0_7px,var(--line)_7px_8px)]"><span className="sr-only">Undisturbed ground</span></div>
      </div>
    </section>
  );
}
