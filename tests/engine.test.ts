import { describe as group, expect, it } from 'vitest';
import { allTasks, diffRoadmaps, parseRoadmap } from '@/engine/roadmap';
import { reduce } from '@/engine/reduce';
import { planDay, plannedFinish } from '@/engine/schedule';
import { depth, finds, rhythm, coreBands } from '@/engine/stats';
import { dueOn, grade, strength, type Memory } from '@/engine/memory';
import { addDays, isDay, localDay, weekStart } from '@/engine/dates';
import type { LedgerEvent } from '@/engine/events';

let n = 0;
const ev = (day: string, body: object) => ({ id: `e${++n}`, at: `${day}T10:00:00.000Z`, day, ...body }) as LedgerEvent;
const MD = `# Rust
> Learn it.

## Basics #lang
### Week 1
- **Day 1:** Read about ownership ~30m !light ^own
  - and borrowing
- [ ] Write a linked list ~2h !deep after:own [guide](https://example.com/a)
1. Parse \`#include ~5m\` lines #parsing
`;
const save = (day: string, source = MD, remap = {}) => ev(day, { type: 'roadmap.saved', roadmap: 'rust', source, title: 'Rust', remap });
const ids = (src = MD) => allTasks(parseRoadmap(src, 'rust')).map((t) => t.id);
const done = (day: string, task: string, more = {}) => ev(day, { type: 'task.done', task, roadmap: 'rust', title: 'T', track: 'Lang', effort: 'steady', minutes: 40, confidence: 3, note: '', ...more });
const budget = (b: number[]) => ev('2026-01-01', { type: 'settings.changed', patch: { budget: b } });

group('roadmap compiler', () => {
  it('reads marks, links, notes and tracks from plain Markdown', () => {
    const r = parseRoadmap(MD, 'rust');
    const [a, b, c] = allTasks(r);
    expect(r).toMatchObject({ title: 'Rust', summary: 'Learn it.', warnings: [] });
    expect(a).toMatchObject({ title: 'Read about ownership', minutes: 30, effort: 'light', track: 'Lang', notes: ['and borrowing'] });
    expect(b).toMatchObject({ minutes: 120, effort: 'deep', after: [a!.id], links: [{ label: 'guide', url: 'https://example.com/a' }] });
    expect(c).toMatchObject({ title: 'Parse #include ~5m lines', track: 'Parsing', minutes: 40 });
  });
  it('keeps identity when tasks move and pairs reworded ones', () => {
    const moved = '# Rust\n## Later\n- Write a linked list\n- Read about ownership rules ^own2\n';
    const d = diffRoadmaps(parseRoadmap('# Rust\n- Read about ownership\n- Write a linked list\n- Ship it', 'k'), parseRoadmap(moved, 'k'));
    expect(d.kept).toBe(1);
    expect(d.renamed.map((r) => r.to.title)).toEqual(['Read about ownership rules']);
    expect(d.dropped.map((t) => t.title)).toEqual(['Ship it']);
  });
  it('keeps a trailing link out of the title but not one that is the title', () => {
    const t = allTasks(parseRoadmap('- Read it ~5m [Docs](https://a.co)\n- [The book](https://b.co) ~1h\n- Use [git](https://c.co) daily', 'k'));
    expect(t.map((x) => x.title)).toEqual(['Read it', 'The book', 'Use git daily']);
    expect(t.every((x) => x.links.length === 1)).toBe(true);
  });
  it('gives repeated titles separate ids', () => {
    const x = allTasks(parseRoadmap('- Review\n- Review', 'k'));
    expect(new Set(x.map((t) => t.id)).size).toBe(2);
  });
  it('breaks dependency loops instead of locking tasks forever', () => {
    const r = parseRoadmap('- A ^a after:b\n- B ^b after:a', 'k');
    expect(allTasks(r).flatMap((t) => t.after)).toHaveLength(1);
    expect(r.warnings[0]).toMatch(/loop/);
  });
  it('ignores code fences and reports bad front matter', () => {
    const r = parseRoadmap('---\nstart: soon\nminutes: 25\n---\n# T\n```\n- not a task\n```\n- real', 'k');
    expect(allTasks(r).map((t) => [t.title, t.minutes])).toEqual([['real', 25]]);
    expect(r.warnings).toHaveLength(1);
  });
});

group('ledger reduction', () => {
  it('counts a task once however often it is submitted', () => {
    const [a] = ids();
    expect(reduce([save('2026-01-05'), done('2026-01-05', a!), done('2026-01-06', a!)]).metres).toBe(8);
  });
  it('undo removes everything the entry caused, and undoing the undo restores it', () => {
    const [a] = ids();
    const d = done('2026-01-05', a!), v = ev('2026-01-05', { type: 'void', target: d.id, title: '' });
    expect(reduce([save('2026-01-05'), d, v])).toMatchObject({ metres: 0 });
    expect(reduce([save('2026-01-05'), d, v]).memories.size).toBe(0);
    expect(reduce([save('2026-01-05'), d, v, ev('2026-01-05', { type: 'void', target: v.id, title: '' })]).metres).toBe(8);
  });
  it('revalues history when the scale changes', () => {
    const [a] = ids();
    const s = reduce([save('2026-01-05'), done('2026-01-05', a!), ev('2026-01-09', { type: 'settings.changed', patch: { metres: { light: 1, steady: 20, deep: 30 } } })]);
    expect(s.metres).toBe(20);
  });
  it('does not count timed minutes twice', () => {
    const [a] = ids();
    const s = reduce([save('2026-01-05'), ev('2026-01-05', { type: 'session.logged', task: a, minutes: 25, title: 'T', track: 'Lang', note: '' }), done('2026-01-05', a!)]);
    expect(s.layers.reduce((x, l) => x + l.minutes, 0)).toBe(40);
  });
  it('carries progress through a rename, and swaps safely', () => {
    const [a, b] = ids();
    const s = reduce([save('2026-01-05'), done('2026-01-05', a!, { title: 'first' }), done('2026-01-05', b!, { title: 'second' }), save('2026-01-06', MD, { [a!]: b!, [b!]: a! })]);
    expect([s.done.get(b!)!.title, s.done.get(a!)!.title]).toEqual(['first', 'second']);
  });
  it('keeps points for work whose task was later deleted', () => {
    const [a] = ids();
    expect(reduce([save('2026-01-05'), done('2026-01-05', a!), save('2026-01-06', '# Rust\n- Other')]).metres).toBe(8);
  });
});

group('scheduling', () => {
  it('fits the budget, hides locked tasks and never stacks up overdue work', () => {
    const src = '# R\n' + Array.from({ length: 30 }, (_, i) => `- Task ${i} ~30m`).join('\n') + '\n- Locked after:x\n';
    const at = (day: string) => planDay(reduce([save('2026-01-05', src), budget([60, 60, 60, 60, 60, 60, 60])]), day);
    expect(at('2026-01-05').tasks).toHaveLength(2);
    expect(at('2026-01-25').tasks).toHaveLength(2);
    expect(planDay(reduce([save('2026-01-05')]), '2026-01-05').tasks.every((t) => !t.waitingOn.length)).toBe(true);
  });
  it('offers nothing on a rest day', () => {
    const p = planDay(reduce([save('2026-01-04'), budget([0, 60, 60, 60, 60, 60, 60])]), '2026-01-04');
    expect([p.rest, p.tasks.length]).toEqual([true, 0]);
  });
  it('always offers one task even when it is bigger than the day', () => {
    expect(planDay(reduce([save('2026-01-05', '- Huge ~8h')]), '2026-01-05').tasks).toHaveLength(1);
  });
  it('projects the finish from the weekly budget', () => {
    const s = reduce([save('2026-01-05', '- A ~60m\n- B ~60m'), budget([0, 60, 0, 60, 0, 0, 0])]);
    expect(plannedFinish(s, '2026-01-05').get('rust')).toBe('2026-01-07');
  });
});

group('memory', () => {
  const m: Memory = { key: 'k', title: '', track: '', prompt: '', stability: 10, last: '2026-01-01', reviews: 0, lapses: 0 };
  it('falls to 90% after one stability', () => expect(strength(m, '2026-01-11')).toBeCloseTo(0.9));
  it('schedules sooner after forgetting than after good recall', () => {
    const d = '2026-01-11';
    expect(dueOn(grade(m, 'forgot', d), 0.9) < dueOn(grade(m, 'hard', d), 0.9)).toBe(true);
    expect(dueOn(grade(m, 'hard', d), 0.9) < dueOn(grade(m, 'good', d), 0.9)).toBe(true);
  });
  it('cannot be inflated by repeating on the same day', () => expect(grade({ ...m, last: '2026-01-11' }, 'easy', '2026-01-11').stability).toBe(10));
});

group('rhythm and depth', () => {
  const study = (d: string) => ev(d, { type: 'session.logged', minutes: 30, title: 'x', track: 'General', note: '' });
  it('steps over rest days, breaks on missed ones, and waits for today', () => {
    // 2026-01-02 is a Friday; Sunday the 4th is set as a rest day.
    const s = reduce([budget([0, 60, 60, 60, 60, 60, 60]), ...['2026-01-02', '2026-01-03', '2026-01-05'].map(study)]);
    expect(rhythm(s, '2026-01-06')).toMatchObject({ current: 3, longest: 3 });
    expect(rhythm(s, '2026-01-07').current).toBe(0);
    expect(finds(s).find((f) => f.id === 'run5')).toMatchObject({ have: 3, found: null });
  });
  it('records gaps between layers', () => expect(coreBands(reduce([study('2026-01-02'), study('2026-01-06')]), '2026-01-06').map((b) => b.gapBefore)).toEqual([0, 3]));
  it('never runs past the deepest epoch', () => expect(depth(1e6)).toMatchObject({ epoch: 'Tonian', next: null, fraction: 1 }));
});

group('dates', () => {
  it('uses the learner’s own midnight, plus the rollover', () => {
    const t = new Date('2026-01-05T20:00:00Z'); // 01:30 on the 6th in India
    expect(localDay(t, 'Asia/Kolkata', 0)).toBe('2026-01-06');
    expect(localDay(t, 'Asia/Kolkata', 4)).toBe('2026-01-05');
  });
  it('handles leap days and week starts', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(isDay('2026-02-30')).toBe(false);
    expect(weekStart('2026-01-04')).toBe('2025-12-29');
  });
});
