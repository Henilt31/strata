'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { BookOpen, ChartNoAxesColumn, GitCommitHorizontal, LogOut, Map, Menu, NotebookPen, Pause, Pickaxe, Play, Repeat, Settings, Shell as Fossil, Square, Sun, Target, Trash2 } from 'lucide-react';
import { elapsed, useStrata } from './Provider';

const NAV = [
  ['/', 'Today', Pickaxe], ['/roadmaps', 'Roadmaps', Map], ['/recall', 'Recall', Repeat], ['/practice', 'Practice', Target], ['/journal', 'Journal', NotebookPen],
  ['/insights', 'Insights', ChartNoAxesColumn], ['/finds', 'Finds', Fossil], ['/library', 'Library', BookOpen], ['/ledger', 'Ledger', GitCommitHorizontal], ['/settings', 'Settings', Settings],
] as const;

export function Shell({ children, due, locked }: { children: React.ReactNode; due: number; locked: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[13rem_1fr]">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:p-3 focus:bg-ink focus:text-surface">Skip to content</a>
      <header className="lg:sticky lg:top-0 lg:h-dvh flex flex-col border-b lg:border-b-0 lg:border-r border-line lg:overflow-y-auto">
        <div className="flex items-center justify-between px-4 lg:px-5 py-3 lg:pt-6 lg:pb-5">
          <Link href="/" className="text-[1.65rem] leading-none font-extrabold [font-stretch:70%]">Strata</Link>
          <button className="btn btn-quiet lg:hidden" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}><Menu size={18} /> Menu</button>
        </div>
        <nav id="nav" className={`${open ? 'grid' : 'hidden'} grid-cols-2 lg:flex lg:flex-col gap-px px-2 pb-3`}>
          {NAV.map(([href, label, Icon]) => {
            const on = href === '/' ? path === '/' : path.startsWith(href);
            return (
              <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={`flex items-center gap-2.5 rounded-sm px-3 py-2 ${on ? 'bg-ink text-surface font-semibold' : 'text-muted hover:text-ink hover:bg-wash'}`}>
                <Icon size={17} strokeWidth={1.8} aria-hidden /> <span className="flex-1">{label}</span>
                {href === '/recall' && due > 0 && <span className="text-sm" aria-label={`${due} due`}>{due}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="lg:mt-auto px-3 pb-3 space-y-2">
          <TimerBox />
          <div className="hidden lg:flex"><ThemeButton />{locked && <SignOut />}</div>
        </div>
      </header>
      <main id="main" className="min-w-0">{children}</main>
    </div>
  );
}

function TimerBox() {
  const { timer, startTimer, toggleTimer, stopTimer } = useStrata();
  const [, tick] = useState(0);
  const running = !!timer?.since;
  useEffect(() => { if (!running) return; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [running]);
  if (!timer) return <button className="btn w-full" onClick={() => startTimer('Open study')}><Play size={15} /> Start timer</button>;
  const s = Math.floor(elapsed(timer) / 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    <div className="sheet p-3">
      <p className="text-sm text-muted line-clamp-2">{timer.title}</p>
      <p className="text-2xl font-semibold" role="timer">{Math.floor(s / 3600) > 0 && `${Math.floor(s / 3600)}:`}{pad(Math.floor(s / 60) % 60)}:{pad(s % 60)}</p>
      <div className="flex gap-1 mt-1">
        <button className="btn px-2" onClick={toggleTimer} aria-label={running ? 'Pause' : 'Resume'}>{running ? <Pause size={15} /> : <Play size={15} />}</button>
        <button className="btn flex-1" onClick={() => stopTimer(true)}><Square size={13} /> Record</button>
        <button className="btn btn-quiet px-2" onClick={() => stopTimer(false)} aria-label="Discard timer"><Trash2 size={15} /></button>
      </div>
    </div>
  );
}

function ThemeButton() {
  const router = useRouter();
  const flip = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    document.cookie = `strata_theme=${root.dataset.theme}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  return <button className="btn btn-quiet px-3 flex-1 justify-start!" onClick={flip}><Sun size={16} /> Switch theme</button>;
}
function SignOut() {
  return <button className="btn btn-quiet px-2" aria-label="Sign out" onClick={async () => { await fetch('/api/session', { method: 'DELETE' }); location.href = '/login'; }}><LogOut size={16} /></button>;
}
