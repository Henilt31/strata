import { NextResponse } from 'next/server';
import { allowed, COOKIE, sameOrigin } from '@/server/auth';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Returns a refusal, or null when the owner is asking from our own pages. */
export function guard(req: Request, write = true) {
  const token = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(req.headers.get('cookie') ?? '')?.[1];
  if (!allowed(req.headers.get('host'), token)) return fail('Sign in first.', 401);
  if (write && !sameOrigin(req)) return fail('Requests must come from Strata itself.', 403);
  return null;
}
export { fail };
