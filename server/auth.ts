import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Two modes, both closed by default:
 *  - no STRATA_PASSPHRASE: only answers requests addressed to this computer
 *  - STRATA_PASSPHRASE set: every private page and API needs a signed session
 */
export const COOKIE = 'strata_session';
const DAYS = 30;

export const passphrase = (): string | null => process.env.STRATA_PASSPHRASE || null;

let derived: { from: string; key: Buffer } | null = null;
function key(): Buffer {
  const p = passphrase()!;
  if (p.length < 12) throw new Error('STRATA_PASSPHRASE must be at least 12 characters.');
  if (derived?.from !== p) derived = { from: p, key: scryptSync(p, 'strata/session/v1', 32) };
  return derived.key;
}
const mac = (s: string) => createHmac('sha256', key()).update(s).digest();

export function checkPassphrase(attempt: string): boolean {
  return timingSafeEqual(mac(`p:${attempt}`), mac(`p:${passphrase()!}`));
}
export function issue(now = Date.now()) {
  const exp = String(now + DAYS * 86_400_000);
  return { value: `${exp}.${mac(`s:${exp}`).toString('base64url')}`, maxAge: DAYS * 86_400 };
}
export function verify(token: string | undefined, now = Date.now()): boolean {
  const [exp, sig] = (token ?? '').split('.');
  if (!exp || !sig || !(Number(exp) > now)) return false;
  const given = Buffer.from(sig, 'base64url'), want = mac(`s:${exp}`);
  return given.length === want.length && timingSafeEqual(given, want);
}
/** Checking the Host header also stops DNS-rebinding pages from reaching a localhost app. */
export function isLocalHost(host: string | null): boolean {
  return /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host ?? '');
}
export function allowed(host: string | null, token: string | undefined): boolean {
  return passphrase() ? verify(token) : isLocalHost(host);
}
/** Writes must come from our own pages. */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  try { return !!origin && new URL(origin).host === req.headers.get('host'); } catch { return false; }
}

const failures: number[] = [];
export function throttled(now = Date.now()): boolean {
  while (failures.length && failures[0]! < now - 15 * 60_000) failures.shift();
  return failures.length >= 8;
}
export const noteFailure = () => { failures.push(Date.now()); };
