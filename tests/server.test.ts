import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { appendFileSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { record, readLedger } from '@/server/ledger';
import { commitsByEvent, git, setRemote, status } from '@/server/git';
import { allowed, checkPassphrase, issue, sameOrigin, verify } from '@/server/auth';
import { reduce } from '@/engine/reduce';
import { allTasks } from '@/engine/roadmap';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'strata-'));
  vi.stubEnv('STRATA_DATA', dir);
  for (const k of ['AUTHOR', 'COMMITTER']) { vi.stubEnv(`GIT_${k}_NAME`, 'Test'); vi.stubEnv(`GIT_${k}_EMAIL`, 'test@example.invalid'); }
});
afterEach(() => { vi.unstubAllEnvs(); rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); });

it('makes one real commit per entry, even when many arrive at once', async () => {
  await record({ type: 'roadmap.saved', source: '# R\n' + Array.from({ length: 6 }, (_, i) => `- Task number ${i}`).join('\n') });
  const tasks = allTasks(reduce((await readLedger()).events).roadmaps[0]!.doc);
  const results = await Promise.all(tasks.map((t) => record({ type: 'task.done', task: t.id, confidence: 3, note: '' })));
  const { events } = await readLedger();
  expect(reduce(events).done.size).toBe(6);
  expect(new Set(results.map((r) => r.hash)).size).toBe(6);
  expect((await status()).commits).toBe(7);
  const map = await commitsByEvent();
  for (const r of results) expect(map.get(r.event.id)).toBe(r.hash);
});

it('refuses double completion and locked tasks', async () => {
  await record({ type: 'roadmap.saved', source: '- First ^a\n- Second after:a' });
  const [a, b] = allTasks(reduce((await readLedger()).events).roadmaps[0]!.doc);
  await expect(record({ type: 'task.done', task: b!.id, confidence: 3, note: '' })).rejects.toThrow(/depends/);
  await record({ type: 'task.done', task: a!.id, confidence: 3, note: '' });
  await expect(record({ type: 'task.done', task: a!.id, confidence: 3, note: '' })).rejects.toThrow(/already/);
});

it('survives a half-written line without losing the next entry', async () => {
  await record({ type: 'session.logged', minutes: 10, note: 'one' });
  const file = path.join(dir, 'events', readdirSync(path.join(dir, 'events'))[0]!);
  appendFileSync(file, '{"id":"torn"');
  await record({ type: 'session.logged', minutes: 20, note: 'two' });
  const l = await readLedger();
  expect([l.events.length, l.damaged.length]).toEqual([2, 1]);
});

it('accepts only plain remotes', async () => {
  await expect(setRemote('--upload-pack=evil')).rejects.toThrow();
  await expect(setRemote('https://user:token@github.com/a/b.git')).rejects.toThrow();
  await setRemote('https://github.com/a/b.git');
  expect(await git(['remote', 'get-url', 'origin'])).toBe('https://github.com/a/b.git');
});

it('is closed unless local or signed in', () => {
  vi.stubEnv('STRATA_PASSPHRASE', '');
  expect(allowed('localhost:4242', undefined)).toBe(true);
  expect(allowed('evil.example', undefined)).toBe(false);
  vi.stubEnv('STRATA_PASSPHRASE', 'correct horse battery');
  const { value } = issue();
  expect(allowed('localhost:4242', undefined)).toBe(false);
  expect(allowed('evil.example', value)).toBe(true);
  expect(verify(value.replace(/^\d/, '9'))).toBe(false);
  expect(verify(issue(0).value)).toBe(false);
  expect([checkPassphrase('correct horse battery'), checkPassphrase('nope')]).toEqual([true, false]);
  vi.stubEnv('STRATA_PASSPHRASE', 'a different passphrase');
  expect(verify(value)).toBe(false);
});

it('rejects cross-site writes', () => {
  const r = (o?: string) => new Request('http://localhost:4242/api/events', { headers: { host: 'localhost:4242', ...(o && { origin: o }) } });
  expect([sameOrigin(r('http://localhost:4242')), sameOrigin(r('https://evil.example')), sameOrigin(r())]).toEqual([true, false, false]);
});
