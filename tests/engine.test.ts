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
