import { slot } from '@/engine/stats';

/** Each track gets a colour and the drawn symbol geologists use for a rock type, so colour is never the only cue. */
const MARKS: React.ReactNode[] = [
  <g key="sand"><circle cx="3" cy="4" r="1" /><circle cx="11" cy="9" r="1" /><circle cx="6" cy="13" r="1" /><circle cx="14" cy="2" r="1" /></g>,
  <path key="shale" d="M1 4h7M10 12h6" />,
  <path key="limestone" d="M0 8h16M0 0h16M4 0v8M12 8v8" />,
  <path key="slate" d="M-2 10L10 -2M2 18L18 2" />,
  <path key="granite" d="M4 2v6M1 5h6M12 9v6M9 12h6" />,
  <path key="tuff" d="M1 3l3 5 3-5M9 9l3 5 3-5" />,
  <g key="gravel" fill="none"><ellipse cx="5" cy="5" rx="3.4" ry="2.2" /><ellipse cx="12" cy="12" rx="2.6" ry="1.8" /></g>,
  <path key="silt" d="M0 5q4-4 8 0t8 0M0 13q4-4 8 0t8 0" fill="none" />,
  <path key="other" d="M0 8h5M8 0h5M8 16h5" />,
  <path key="practice" d="M2 2l5 5M7 2L2 7M10 10l5 5M15 10l-5 5" />,
  <path key="general" d="" />,
];

export function Patterns() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden>
      <defs>
        {MARKS.map((m, i) => (
          <pattern key={i} id={`rock${i}`} width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="16" fill={`var(--t${i})`} />
            <g stroke="#fff" strokeOpacity=".55" fill={i === 0 ? '#fff' : 'none'} fillOpacity=".7" strokeWidth={i === 0 ? 0 : 1.1}>{m}</g>
          </pattern>
        ))}
      </defs>
    </svg>
  );
}
export function Rock({ i, className = '' }: { i: number; className?: string }) {
  return <svg className={className} width="100%" height="100%" aria-hidden><rect width="100%" height="100%" fill={`url(#rock${i})`} /></svg>;
}
export function TrackTag({ tracks, track }: { tracks: string[]; track: string }) {
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><span className="w-3.5 h-3.5 rounded-[2px] overflow-hidden shrink-0"><Rock i={slot(tracks, track)} className="block" /></span>{track}</span>;
}
