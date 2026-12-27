/** A fossil shell drawn from a logarithmic spiral. The seed sets its coil, whorls and ribs, so each find is its own species. */
export function Ammonite({ seed, color }: { seed: number; color: string | null }) {
  const turns = 2.6 + ((seed * 7) % 5) * 0.3, tight = 0.5 + ((seed * 3) % 4) * 0.055, ribs = 13 + ((seed * 5) % 7) * 3, bend = 0.1 + ((seed * 11) % 4) * 0.09;
  const end = turns * 2 * Math.PI, k = Math.log(1 / tight) / (2 * Math.PI), R = 46;
  const at = (a: number, scale = 1) => { const r = R * Math.exp(k * (a - end)) * scale; return [r * Math.cos(a), r * Math.sin(a)] as const; };
  const f = ([x, y]: readonly [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
  const steps = Math.round(turns * 48);
  const outer = Array.from({ length: steps + 1 }, (_, i) => at((i / steps) * end));
  const mouth = Array.from({ length: 49 }, (_, i) => at(end - (i / 48) * 2 * Math.PI));
  const inner = tight * 1.0;
  const lines = Array.from({ length: Math.round(ribs * turns) }, (_, i) => {
    const a = end - 0.12 - (i * 2 * Math.PI) / ribs;
    if (a < 1.2) return null;
    return `M${f(at(a, inner + 0.03))}Q${f(at(a + bend, (inner + 1) / 2))} ${f(at(a - 0.02, 0.985))}`;
  }).filter(Boolean).join('');
  return (
    <svg viewBox="-52 -52 104 104" className="h-full" aria-hidden>
      {color && <path d={`M${mouth.map(f).join('L')}Z`} fill={color} opacity={0.9} />}
      <path d={lines} fill="none" stroke={color ? 'var(--ground)' : 'currentColor'} strokeWidth={color ? 1.5 : 0.7} strokeLinecap="round" />
      <path d={`M${outer.map(f).join('L')}L${f(at(end, inner))}`} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}
