import { NextResponse, type NextRequest } from 'next/server';
import { allowed, COOKIE, passphrase } from '@/server/auth';

/** First gate. Private layouts and APIs check again themselves. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/badge/')) return NextResponse.next(); // each badge checks its own opt-in
  if (passphrase() && (pathname === '/login' || pathname === '/api/session')) return NextResponse.next();
  if (allowed(req.headers.get('host'), req.cookies.get(COOKIE)?.value)) return NextResponse.next();
  if (passphrase() && !pathname.startsWith('/api/')) return NextResponse.redirect(new URL('/login', req.url));
  return NextResponse.json({ error: passphrase() ? 'Sign in first.' : 'Strata only answers on localhost until STRATA_PASSPHRASE is set.' }, { status: 401 });
}
export const config = { matcher: ['/((?!_next/static|_next/image|icon.svg).*)'] };
