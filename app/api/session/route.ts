import { NextResponse } from 'next/server';
import { checkPassphrase, COOKIE, issue, noteFailure, passphrase, sameOrigin, throttled } from '@/server/auth';
import { fail } from '../guard';

const options = { httpOnly: true, sameSite: 'strict', path: '/', secure: process.env.STRATA_INSECURE_COOKIE !== '1' && process.env.NODE_ENV === 'production' } as const;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail('Requests must come from Strata itself.', 403);
  if (!passphrase()) return fail('No passphrase is configured.', 409);
  if (throttled()) return fail('Too many attempts. Wait 15 minutes.', 429);
  const body = (await req.json().catch(() => null)) as { passphrase?: unknown } | null;
  if (typeof body?.passphrase !== 'string' || !checkPassphrase(body.passphrase)) { noteFailure(); return fail('That passphrase is not right.', 401); }
  const { value, maxAge } = issue();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, value, { ...options, maxAge });
  return res;
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return fail('Requests must come from Strata itself.', 403);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, '', { ...options, maxAge: 0 });
  return res;
}
