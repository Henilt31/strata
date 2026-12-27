'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Command } from '@/engine/events';
import { useStrata } from './Provider';

/** A button that writes one entry. */
export function RecordButton({ command, said, className = 'btn', goto, confirm, children, label }: { command: Command; said: string; className?: string; goto?: string; confirm?: string; children: React.ReactNode; label?: string }) {
  const { record } = useStrata();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return <button className={className} aria-label={label} disabled={busy} onClick={async () => {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    const ok = await record(command, said);
    setBusy(false);
    if (ok && goto) router.push(goto);
  }}>{children}</button>;
}
