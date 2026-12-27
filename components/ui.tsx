export function Page({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="px-4 sm:px-8 py-7 max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6"><h1>{title}</h1>{aside}</div>
      {children}
    </div>
  );
}
export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="border border-dashed border-line rounded-md px-5 py-6 text-muted">{children}</div>;
}
export function Meter({ value, label, color = 'var(--ink)' }: { value: number; label: string; color?: string }) {
  const p = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return <div role="meter" aria-label={label} aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className="h-1.5 rounded-full bg-wash overflow-hidden"><div className="h-full rounded-full" style={{ width: `${p}%`, background: color }} /></div>;
}
