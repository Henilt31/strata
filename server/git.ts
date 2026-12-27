import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

export function dataDir(): string {
  return path.resolve(/* turbopackIgnore: true */ process.env.STRATA_DATA || path.join(process.cwd(), 'ledger'));
}

export function git(args: string[], timeout = 20_000): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile('git', ['-C', dataDir(), ...args], {
      timeout, windowsHide: true, maxBuffer: 8e6,
      // Never block the app on a hidden credential prompt.
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
    }, (err, stdout, stderr) => (err ? reject(new Error((stderr || err.message).trim())) : resolve(stdout.trim())));
  });
}

export async function ensureRepo() {
  await mkdir(path.join(dataDir(), 'events'), { recursive: true });
  // Checked by path: asking git would find a parent repository and commit into that instead.
  if (!existsSync(path.join(dataDir(), '.git'))) await git(['init', '-b', 'main']);
}

/** Returns the short hash, or an error message. A failed commit never loses the event: it is already on disk. */
export async function commit(message: string): Promise<{ hash: string | null; error: string | null }> {
  try {
    await git(['add', '--', 'events']);
    await git(['-c', 'commit.gpgsign=false', 'commit', '-q', '-m', message.replace(/\s+/g, ' ').slice(0, 200), '--', 'events']);
    return { hash: await git(['rev-parse', '--short', 'HEAD']), error: null };
  } catch (e) {
    return { hash: null, error: (e as Error).message };
  }
}

export interface GitStatus { ready: boolean; head: string | null; commits: number; branch: string; remote: string | null; ahead: number | null; autopush: boolean; author: string | null; dirty: boolean; pushError: string | null }
const shared = globalThis as unknown as { __strataPush?: { error: string | null; running: Promise<void> | null } };
const pushState = (shared.__strataPush ??= { error: null, running: null });

export async function status(): Promise<GitStatus> {
  const q = (args: string[]) => git(args).catch(() => null);
  if (!existsSync(path.join(dataDir(), '.git'))) return { ready: false, head: null, commits: 0, branch: 'main', remote: null, ahead: null, autopush: false, author: null, dirty: false, pushError: null };
  const [head, count, branch, remote, ahead, auto, author, dirty] = await Promise.all([
    q(['rev-parse', '--short', 'HEAD']), q(['rev-list', '--count', 'HEAD']), q(['symbolic-ref', '--short', 'HEAD']), q(['remote', 'get-url', 'origin']),
    q(['rev-list', '--count', '@{u}..HEAD']), q(['config', '--local', 'strata.autopush']), q(['config', 'user.email']), q(['status', '--porcelain']),
  ]);
  return { ready: true, head, commits: Number(count ?? 0), branch: branch ?? 'main', remote, ahead: ahead === null ? null : Number(ahead), autopush: auto === 'true', author, dirty: !!dirty, pushError: pushState.error };
}

/** One push at a time. Never forces, so a diverged remote is reported instead of overwritten. */
export async function push(): Promise<void> {
  if (pushState.running) await pushState.running;
  pushState.running = git(['push', '-u', 'origin', 'HEAD'], 60_000)
    .then(() => { pushState.error = null; }, (e: Error) => { pushState.error = e.message; })
    .finally(() => { pushState.running = null; });
  await pushState.running;
  if (pushState.error) throw new Error(pushState.error);
}
export async function autopush() {
  if ((await git(['config', '--local', 'strata.autopush']).catch(() => '')) === 'true') void push().catch(() => {});
}

const REMOTE = /^(https:\/\/[\w.-]+\/[\w./-]+|git@[\w.-]+:[\w./-]+)$/;
export async function setRemote(url: string | null) {
  await ensureRepo();
  if (url === null) { await git(['remote', 'remove', 'origin']); return; }
  if (!REMOTE.test(url)) throw new Error('Use an address like https://github.com/you/learning.git, without a token in it.');
  const has = await git(['remote', 'get-url', 'origin']).catch(() => null);
  await git(['remote', has ? 'set-url' : 'add', 'origin', url]);
}
export const setAutopush = (on: boolean) => git(['config', '--local', 'strata.autopush', String(on)]);

/** Short hash of the commit that introduced each event, read from history. */
export async function commitsByEvent(): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const log = await git(['log', '--format=@%h', '-p', '--unified=0', '--no-color', '--', 'events']).catch(() => '');
  let h = '';
  for (const line of log.split('\n')) {
    if (line.startsWith('@') && !line.startsWith('@@')) h = line.slice(1);
    else if (line.startsWith('+{')) { const id = /^\+\{"id":"([^"]+)"/.exec(line)?.[1]; if (id) out.set(id, h); }
  }
  return out;
}
